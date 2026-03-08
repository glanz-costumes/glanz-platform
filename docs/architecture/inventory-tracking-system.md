# Inventory Tracking System

> A comprehensive guide to the inventory tracking feature in the Glanz Platform, including database schema, frontend implementation, and integration points across all modules.

---

## Table of Contents

1. [Overview](#overview)
2. [Database Schema](#database-schema)
3. [Vendor Panel Implementation](#vendor-panel-implementation)
4. [Customer Frontend Implementation](#customer-frontend-implementation)
5. [Order Flow & Stock Deduction](#order-flow--stock-deduction)
6. [API Endpoints](#api-endpoints)
7. [Type Definitions](#type-definitions)
8. [Implementation Checklist](#implementation-checklist)

---

## Overview

The **Inventory Tracking System** allows vendors to choose between two inventory modes:

| Mode | `track_inventory` | Behavior |
|------|-------------------|----------|
| **Track Quantity** | `true` | System tracks stock levels. Products with 0 stock are marked "Out of Stock" and cannot be ordered |
| **Always Available** | `false` | No stock tracking. Customers can always order regardless of quantity |

### Architecture Flow

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                          INVENTORY TRACKING SYSTEM                          │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
           ┌──────────────────────────┼──────────────────────────┐
           │                          │                          │
           ▼                          ▼                          ▼
   ┌───────────────┐         ┌───────────────┐          ┌───────────────┐
   │  WEB-VENDOR   │         │ WEB-CUSTOMER  │          │   DATABASE    │
   │    (Admin)    │         │   (Frontend)  │          │  (Supabase)   │
   └───────────────┘         └───────────────┘          └───────────────┘
         │                          │                          │
         │ Create/Edit Product      │ View Product             │ Triggers
         │ Set track_inventory      │ Check stock              │ Auto-deduct
         │ Manage stock             │ Add to cart              │ on order
         │                          │ Place order              │
         └──────────────────────────┴──────────────────────────┘
```

---

## Database Schema

### Products Table

```sql
CREATE TABLE public.products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    vendor_id UUID NOT NULL REFERENCES vendors(id),
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    description TEXT,
    base_price DECIMAL(10, 2) NOT NULL,
    compare_at_price DECIMAL(10, 2),
    
    -- Inventory Fields
    total_stock INTEGER DEFAULT 0,              -- Aggregated from variants
    track_inventory BOOLEAN DEFAULT true,       -- ⭐ KEY TOGGLE
    low_stock_threshold INTEGER DEFAULT 5,      -- Alert threshold
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    is_deleted BOOLEAN DEFAULT false,
    
    -- Metadata
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for faster inventory queries
CREATE INDEX idx_products_inventory ON products(vendor_id, track_inventory, total_stock);
```

### Product Variants Table

```sql
CREATE TABLE public.product_variants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    sku TEXT,
    name TEXT,
    size TEXT,
    color TEXT,
    material TEXT,
    style TEXT,
    price DECIMAL(10, 2) NOT NULL,
    compare_at_price DECIMAL(10, 2),
    
    -- Variant-level inventory
    stock_quantity INTEGER DEFAULT 0,
    is_available BOOLEAN DEFAULT true,          -- Auto-updated based on stock
    
    image_url TEXT,
    is_deleted BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Constraints
    CONSTRAINT check_variant_stock_positive CHECK (stock_quantity >= 0)
);

-- Index for stock lookups
CREATE INDEX idx_variants_stock ON product_variants(product_id, stock_quantity, is_available);
```

### Database Trigger: Auto Stock Deduction

This trigger automatically fires when an order item is created, deducting stock from both the variant and product.

```sql
-- Function to update stock when order items are created
CREATE OR REPLACE FUNCTION update_product_stock_on_order()
RETURNS TRIGGER AS $$
DECLARE
    current_stock INTEGER;
    new_stock INTEGER;
BEGIN
    -- Update variant stock if variant exists
    IF NEW.variant_id IS NOT NULL THEN
        -- Get current stock
        SELECT stock_quantity INTO current_stock
        FROM public.product_variants
        WHERE id = NEW.variant_id;
        
        -- Calculate new stock (ensure it doesn't go negative)
        new_stock := GREATEST(0, COALESCE(current_stock, 0) - NEW.quantity);
        
        -- Update variant stock and availability
        UPDATE public.product_variants
        SET stock_quantity = new_stock,
            is_available = CASE WHEN new_stock > 0 THEN true ELSE false END
        WHERE id = NEW.variant_id;
    END IF;
    
    -- Update product total stock
    SELECT total_stock INTO current_stock
    FROM public.products
    WHERE id = NEW.product_id;
    
    new_stock := GREATEST(0, COALESCE(current_stock, 0) - NEW.quantity);
    
    UPDATE public.products
    SET total_stock = new_stock
    WHERE id = NEW.product_id;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger on order_items insert
CREATE TRIGGER trigger_update_stock_on_order
    AFTER INSERT ON public.order_items
    FOR EACH ROW
    EXECUTE FUNCTION update_product_stock_on_order();
```

---

## Vendor Panel Implementation

### State Variables

```tsx
// In product create/edit form
const [trackInventory, setTrackInventory] = React.useState(false);
const [lowStockThreshold, setLowStockThreshold] = React.useState("5");
```

### UI Component: Inventory Section

```tsx
{/* Inventory Section */}
<div className="border rounded-lg bg-white">
    <div className="px-5 py-4 border-b">
        <h2 className="text-sm font-semibold">Inventory</h2>
    </div>
    <div className="p-5 space-y-4">
        {/* Track Quantity Toggle */}
        <label className="flex items-center gap-2 cursor-pointer">
            <input
                type="checkbox"
                checked={trackInventory}
                onChange={(e) => setTrackInventory(e.target.checked)}
                className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            <span className="text-sm font-medium">Track quantity</span>
        </label>
        
        {/* Low Stock Threshold - Only show when tracking is enabled */}
        {trackInventory && (
            <div>
                <label className="block text-xs font-medium mb-1.5 uppercase tracking-wide">
                    Low stock alert threshold
                </label>
                <input
                    type="number"
                    value={lowStockThreshold}
                    onChange={(e) => setLowStockThreshold(e.target.value)}
                    min="0"
                    className="w-full px-3 py-2 text-sm rounded border outline-none"
                />
            </div>
        )}
    </div>
</div>
```

### Saving Product Data

```tsx
const handleSubmit = async () => {
    const productData = {
        name,
        description,
        base_price: parseFloat(basePrice),
        compare_at_price: compareAtPrice ? parseFloat(compareAtPrice) : null,
        category_id: categoryId,
        
        // Inventory fields
        track_inventory: trackInventory,
        low_stock_threshold: trackInventory ? parseInt(lowStockThreshold) : null,
        total_stock: calculateTotalStock(), // Sum of variant stocks
        
        // ... other fields
    };
    
    await createProduct(productData);
};
```

### Product Listing: Display Stock Status

```tsx
// In products table/list
const renderStockColumn = (product: Product) => {
    if (product.track_inventory !== true) {
        return (
            <span className="px-2 py-1 text-xs rounded-full bg-blue-50 text-blue-600">
                Always available
            </span>
        );
    }
    
    const isOutOfStock = product.total_stock === 0;
    const isLowStock = product.low_stock_threshold && 
                       product.total_stock > 0 && 
                       product.total_stock <= product.low_stock_threshold;
    
    if (isOutOfStock) {
        return (
            <span className="px-2 py-1 text-xs rounded-full bg-red-50 text-red-600">
                Out of stock
            </span>
        );
    }
    
    if (isLowStock) {
        return (
            <span className="px-2 py-1 text-xs rounded-full bg-amber-50 text-amber-600">
                Low stock ({product.total_stock})
            </span>
        );
    }
    
    return (
        <span className="text-sm text-gray-600">
            {product.total_stock} in stock
        </span>
    );
};
```

### Stock Management Modal

```tsx
interface StockManagementModalProps {
    product: Product;
    stockValue: string;
    onStockValueChange: (value: string) => void;
    onClose: () => void;
    onSave?: () => void;
    updating?: boolean;
}

export function StockManagementModal({
    product,
    stockValue,
    onStockValueChange,
    onClose,
    onSave,
    updating,
}: StockManagementModalProps) {
    
    // If tracking is disabled, show info message
    if (!product.track_inventory) {
        return (
            <div className="modal">
                <h3>Inventory Tracking Disabled</h3>
                <p>
                    This product is set to "Always Available" because 
                    inventory tracking is disabled.
                </p>
                <p className="text-sm text-gray-500">
                    To manage stock, please enable "Track Inventory" 
                    in the product's edit page.
                </p>
                <button onClick={onClose}>Close</button>
            </div>
        );
    }
    
    // Normal stock management UI
    const currentStock = parseInt(stockValue) || 0;
    const showLowStock = product.low_stock_threshold && 
                         currentStock > 0 && 
                         currentStock <= product.low_stock_threshold;
    const isOutOfStock = currentStock === 0;
    
    return (
        <div className="modal">
            <h3>Manage Stock</h3>
            <p className="text-sm text-gray-500">{product.name}</p>
            
            {/* Stock Input with +/- buttons */}
            <div className="flex items-center gap-2">
                <button onClick={() => onStockValueChange(String(Math.max(0, currentStock - 1)))}>
                    -
                </button>
                <input
                    type="number"
                    value={stockValue}
                    onChange={(e) => onStockValueChange(e.target.value)}
                    min="0"
                    className="text-center text-2xl font-bold"
                />
                <button onClick={() => onStockValueChange(String(currentStock + 1))}>
                    +
                </button>
            </div>
            
            {/* Status Indicator */}
            {isOutOfStock && (
                <div className="bg-red-50 text-red-600 px-3 py-2 rounded-lg">
                    Out of Stock
                </div>
            )}
            {showLowStock && (
                <div className="bg-amber-50 text-amber-600 px-3 py-2 rounded-lg">
                    Low Stock Alert (Threshold: {product.low_stock_threshold})
                </div>
            )}
            {!isOutOfStock && !showLowStock && (
                <div className="bg-green-50 text-green-600 px-3 py-2 rounded-lg">
                    In Stock
                </div>
            )}
            
            <div className="flex gap-3">
                <button onClick={onClose}>Cancel</button>
                <button onClick={onSave} disabled={updating}>Save</button>
            </div>
        </div>
    );
}
```

---

## Customer Frontend Implementation

### Product Details: Check Stock Status

```tsx
// In product details page
interface Variant {
    id: string;
    size: string;
    color: string;
    price: number;
    stock: number;
}

export function ProductDetailsContent({ product, variants }: Props) {
    const [selectedVariant, setSelectedVariant] = useState<Variant | null>(variants[0] || null);
    const [quantity, setQuantity] = useState(1);
    
    // Check if out of stock
    const hasAnyStock = variants.some((v) => v.stock > 0);
    const isOutOfStock = variants.length === 0 || 
                         !hasAnyStock || 
                         (selectedVariant && selectedVariant.stock === 0);
    
    const handleAddToCart = async () => {
        if (isOutOfStock) {
            toast.error("Product is out of stock");
            return;
        }
        
        if (selectedVariant && quantity > selectedVariant.stock) {
            toast.error(`Only ${selectedVariant.stock} items available in stock`);
            return;
        }
        
        // Add to cart logic...
    };
    
    return (
        <div>
            {/* Quantity Selector */}
            <div className="flex items-center">
                <button onClick={() => setQuantity(Math.max(1, quantity - 1))}>-</button>
                <span>{quantity}</span>
                <button onClick={() => {
                    if (selectedVariant && quantity < selectedVariant.stock) {
                        setQuantity(quantity + 1);
                    } else {
                        toast.error(`Only ${selectedVariant?.stock} items available`);
                    }
                }}>+</button>
            </div>
            
            {/* Add to Cart Button */}
            <button
                onClick={handleAddToCart}
                disabled={isOutOfStock}
                className={isOutOfStock ? "bg-gray-100 text-gray-400 cursor-not-allowed" : "bg-primary text-white"}
            >
                {isOutOfStock ? "Out of Stock" : "Add to Cart"}
            </button>
        </div>
    );
}
```

### Product Card: Show Stock Status

```tsx
export function ProductCard({ product }: { product: Product }) {
    const isOutOfStock = product.total_stock === 0;
    
    return (
        <div className="product-card">
            {isOutOfStock && (
                <div className="absolute top-2 left-2 bg-red-500 text-white text-xs px-2 py-1 rounded">
                    Out of Stock
                </div>
            )}
            
            {/* ... rest of card */}
            
            <button disabled={isOutOfStock}>
                {isOutOfStock ? "Out of Stock" : "Add to Cart"}
            </button>
        </div>
    );
}
```

### Search/Listing: Filter Out-of-Stock Products

```tsx
// API route for product search
export async function GET(request: NextRequest) {
    const { searchParams } = new URL(request.url);
    const includeOutOfStock = searchParams.get("include_out_of_stock") === "true";
    
    let query = supabase
        .from("products")
        .select("*")
        .eq("is_active", true)
        .eq("is_deleted", false);
    
    // By default, filter out products with no stock
    if (!includeOutOfStock) {
        query = query.gt("total_stock", 0);
    }
    
    const { data, error } = await query;
    return NextResponse.json({ products: data });
}
```

### Filter Sidebar Component

```tsx
export function FilterSidebar({ filters, onFilterChange }: Props) {
    return (
        <div className="filter-sidebar">
            {/* Other filters... */}
            
            {/* Include Out of Stock Toggle */}
            <label className="flex items-center gap-2">
                <input
                    type="checkbox"
                    checked={filters.includeOutOfStock}
                    onChange={(e) => onFilterChange({ 
                        ...filters, 
                        includeOutOfStock: e.target.checked 
                    })}
                />
                <span>Include out of stock</span>
            </label>
        </div>
    );
}
```

---

## Order Flow & Stock Deduction

### Stock Validation Flow

```
┌─────────────────┐
│ Customer clicks │
│  "Place Order"  │
└────────┬────────┘
         │
         ▼
┌─────────────────────────┐
│   API: POST /orders     │
│   Validate stock for    │
│   each item in cart     │
└────────┬────────────────┘
         │
    ┌────┴────┐
    │         │
    ▼         ▼
┌────────┐  ┌────────────────┐
│ Has    │  │ No variant     │
│ variant│  │ (simple prod)  │
└───┬────┘  └───────┬────────┘
    │               │
    ▼               ▼
┌─────────────┐  ┌─────────────────┐
│ Check       │  │ Check           │
│ variant.    │  │ product.        │
│ stock_qty   │  │ total_stock     │
└─────────────┘  └─────────────────┘
    │               │
    └───────┬───────┘
            │
      ┌─────┴─────┐
      │           │
      ▼           ▼
┌──────────┐  ┌──────────────┐
│ Enough   │  │ Insufficient │
│ stock    │  │ stock        │
└────┬─────┘  └──────┬───────┘
     │               │
     ▼               ▼
┌──────────┐  ┌──────────────┐
│ Create   │  │ Return error │
│ order    │  │ 400          │
└────┬─────┘  └──────────────┘
     │
     ▼
┌──────────────────────┐
│ Insert order_items   │
└────────┬─────────────┘
         │
         ▼
┌──────────────────────────────┐
│ DATABASE TRIGGER FIRES       │
│ - Deduct from variant stock  │
│ - Deduct from product total  │
│ - Update is_available        │
└──────────────────────────────┘
```

### Order API: Stock Validation

```tsx
// apps/web-customer/src/app/api/orders/route.ts

export async function POST(request: NextRequest) {
    const { items } = await request.json();
    
    for (const item of items) {
        const { data: product } = await supabase
            .from("products")
            .select("id, name, total_stock")
            .eq("id", item.product_id)
            .single();
        
        if (item.variant_id) {
            // Validate variant stock
            const { data: variant } = await supabase
                .from("product_variants")
                .select("id, stock_quantity")
                .eq("id", item.variant_id)
                .single();
            
            if (item.quantity > (variant?.stock_quantity || 0)) {
                return NextResponse.json({
                    error: `Insufficient stock for ${product.name}. Available: ${variant?.stock_quantity || 0}, Requested: ${item.quantity}`
                }, { status: 400 });
            }
        } else {
            // Validate product total stock
            if (item.quantity > (product?.total_stock || 0)) {
                return NextResponse.json({
                    error: `Insufficient stock for ${product.name}. Available: ${product?.total_stock || 0}, Requested: ${item.quantity}`
                }, { status: 400 });
            }
        }
    }
    
    // Create order and items...
    // Stock will be auto-deducted by database trigger
}
```

---

## API Endpoints

### Create Product

```
POST /api/products
```

**Request Body:**
```json
{
    "name": "Product Name",
    "base_price": 999,
    "track_inventory": true,
    "low_stock_threshold": 5,
    "variants": [
        {
            "size": "M",
            "color": "Blue",
            "price": 999,
            "stock_quantity": 50
        }
    ]
}
```

### Update Product

```
PUT /api/products/:id
```

**Request Body:**
```json
{
    "track_inventory": false
}
```

### Update Stock

```
PUT /api/products/:id
```

**Request Body:**
```json
{
    "total_stock": 100
}
```

### Update Variant Stock

```
PUT /api/products/:id/variants/:variantId
```

**Request Body:**
```json
{
    "stock_quantity": 50
}
```

---

## Type Definitions

### Product Type

```typescript
// packages/contracts/src/database.ts

interface Product {
    id: string;
    vendor_id: string;
    name: string;
    slug: string;
    description?: string;
    base_price: number;
    compare_at_price?: number;
    
    // Inventory
    total_stock: number;
    track_inventory: boolean;
    low_stock_threshold?: number;
    
    // Status
    is_active: boolean;
    is_deleted: boolean;
    
    // Relations
    variants?: ProductVariant[];
    
    created_at: string;
    updated_at: string;
}
```

### Product Variant Type

```typescript
interface ProductVariant {
    id: string;
    product_id: string;
    sku?: string;
    name?: string;
    size?: string;
    color?: string;
    material?: string;
    style?: string;
    price: number;
    compare_at_price?: number;
    
    // Inventory
    stock_quantity: number;
    is_available: boolean;
    
    image_url?: string;
    is_deleted: boolean;
    
    created_at: string;
    updated_at: string;
}
```

### API Request Types

```typescript
// packages/contracts/src/api.ts

interface CreateProductRequest {
    name: string;
    base_price: number;
    track_inventory?: boolean;  // Defaults to true
    low_stock_threshold?: number;
    // ... other fields
}

interface UpdateProductRequest {
    track_inventory?: boolean;
    total_stock?: number;
    low_stock_threshold?: number;
    // ... other fields
}
```

---

## Implementation Checklist

Use this checklist when implementing the inventory tracking system in a new project:

### Database

- [ ] Add `track_inventory` column to products table (BOOLEAN DEFAULT true)
- [ ] Add `total_stock` column to products table (INTEGER DEFAULT 0)
- [ ] Add `low_stock_threshold` column to products table (INTEGER)
- [ ] Add `stock_quantity` column to product_variants table (INTEGER DEFAULT 0)
- [ ] Add `is_available` column to product_variants table (BOOLEAN DEFAULT true)
- [ ] Add CHECK constraint for non-negative stock values
- [ ] Create trigger to auto-deduct stock on order_items insert
- [ ] Create indexes for efficient stock queries

### Vendor Panel

- [ ] Add "Track quantity" checkbox in product form
- [ ] Add "Low stock threshold" input (conditional on tracking enabled)
- [ ] Display stock status in product listing (In Stock / Low Stock / Out of Stock / Always Available)
- [ ] Create stock management modal for quick updates
- [ ] Add low stock count to dashboard analytics

### Customer Frontend

- [ ] Check stock before allowing add-to-cart
- [ ] Show "Out of Stock" badge on product cards
- [ ] Disable purchase buttons when out of stock
- [ ] Limit quantity selector to available stock
- [ ] Add "Include out of stock" filter option
- [ ] Filter out-of-stock products from search by default

### Order Flow

- [ ] Validate stock in order creation API
- [ ] Return clear error messages for insufficient stock
- [ ] Ensure database trigger deducts stock correctly
- [ ] Handle edge cases (negative stock prevention)

### SEO

- [ ] Set product availability in structured data (InStock/OutOfStock)

---

## References

- **Product Edit Page**: `apps/web-vendor/src/app/(dashboard)/dashboard/products/[id]/page.tsx`
- **Stock Modal**: `apps/web-vendor/src/app/(dashboard)/dashboard/products/_components/stock-management-modal.tsx`
- **Product Details**: `apps/web-customer/src/app/(main)/products/[slug]/product-details-content.tsx`
- **Order API**: `apps/web-customer/src/app/api/orders/route.ts`
- **Stock Trigger**: `supabase/migrations/20260119000001_fix_stock_trigger_for_vendor_orders.sql`
- **Initial Schema**: `supabase/migrations/20250101000000_initial_schema.sql`
