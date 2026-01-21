# Web Vendor - Architecture Documentation

## Overview

The web-vendor project has been refactored to follow a **clean architecture** pattern with clear separation of concerns:

- **Business Logic** → Services Layer (`src/modules/*/service.ts`)
- **State Management** → Zustand Stores (`src/stores/*.ts`)
- **UI Components** → React Components (`src/components/*.tsx`)
- **API Routes** → Next.js API Routes (`src/app/api/*/route.ts`)

## Module Structure

Each feature module follows a consistent structure:

```
src/modules/
├── products/
│   ├── types.ts      # TypeScript type definitions
│   ├── service.ts    # Business logic service
│   ├── utils.ts      # Module-specific utilities
│   └── index.ts      # Public API exports
├── orders/
├── vendor/
├── analytics/
├── banners/
├── members/
└── dashboard/
```

## Architecture Layers

### 1. Services Layer (`src/modules/*/service.ts`)

**Purpose**: Contains all business logic, data transformations, and API interactions.

**Responsibilities**:
- Data fetching and manipulation
- Business rule enforcement
- Error handling
- Data validation
- API communication

**Example**:
```typescript
// src/modules/products/service.ts
export class ProductsService {
    static async fetchProducts(filters: ProductFilters): Promise<ProductListResponse> {
        // Business logic here
    }
}
```

### 2. Stores Layer (`src/stores/*.ts`)

**Purpose**: Thin state management layer that delegates to services.

**Responsibilities**:
- State management (Zustand)
- UI state (loading, errors, filters)
- Calling services
- Toast notifications
- Optimistic updates

**Example**:
```typescript
// src/stores/use-products-store.ts
export const useProductsStore = create<ProductsState>((set, get) => ({
    fetchProducts: async () => {
        set({ loading: true });
        try {
            const response = await ProductsService.fetchProducts(filters);
            set({ products: response.products });
        } catch (error) {
            toast.error("Failed to load products");
        } finally {
            set({ loading: false });
        }
    },
}));
```

### 3. Components Layer (`src/components/*.tsx`)

**Purpose**: Pure UI components focused on presentation.

**Responsibilities**:
- Rendering UI
- User interactions
- Using stores for data
- No business logic

**Example**:
```typescript
// src/components/products/product-list.tsx
export function ProductList() {
    const { products, loading, fetchProducts } = useProductsStore();
    
    useEffect(() => {
        fetchProducts();
    }, []);
    
    return <div>{/* UI rendering */}</div>;
}
```

### 4. API Routes Layer (`src/app/api/*/route.ts`)

**Purpose**: Server-side API endpoints.

**Responsibilities**:
- Authentication
- Authorization
- Request validation
- Database operations
- Response formatting

**Example**:
```typescript
// src/app/api/products/route.ts
export async function GET(request: NextRequest) {
    const { user, supabase } = await getAuthenticatedUser(request);
    const vendorId = await getVendorId(supabase, user.id);
    // Database operations...
}
```

## Shared Utilities

### API Client (`src/lib/api/client.ts`)

Handles authenticated API requests from the client:
- Token management
- Request/response handling
- Error formatting

### API Auth (`src/lib/api/auth.ts`)

Server-side authentication utilities:
- User authentication
- Vendor ID resolution
- Admin client creation

## Module Details

### Products Module

**Service**: `ProductsService`
- `fetchProducts()` - List products with filters
- `getProduct()` - Get single product
- `createProduct()` - Create new product
- `updateProduct()` - Update product
- `deleteProduct()` - Soft delete product
- `addVariant()` - Add product variant
- `updateVariant()` - Update variant
- `deleteVariant()` - Delete variant

**Store**: `useProductsStore`
- Manages product list state
- Handles filters and pagination
- Delegates to `ProductsService`

### Orders Module

**Service**: `OrdersService`
- `fetchOrders()` - List orders with filters
- `getOrder()` - Get single order
- `updateOrder()` - Update order status

**Store**: `useOrdersStore`
- Manages order list state
- Handles filters and pagination
- Delegates to `OrdersService`

### Vendor/Store Module

**Service**: `VendorService`
- `fetchVendorProfile()` - Get vendor profile
- `updateVendorProfile()` - Update vendor profile
- `uploadLogo()` - Upload store logo
- `uploadBanner()` - Upload store banner

**Store**: `useVendorStore`
- Manages vendor profile state
- Delegates to `VendorService`

### Analytics Module

**Service**: `AnalyticsService`
- `fetchAnalytics()` - Get analytics data

**Store**: `useAnalyticsStore`
- Manages analytics state
- Handles period selection
- Delegates to `AnalyticsService`

### Banners Module

**Service**: `BannersService`
- `fetchBanners()` - List banners
- `getBanner()` - Get single banner
- `createBanner()` - Create banner
- `updateBanner()` - Update banner
- `deleteBanner()` - Delete banner
- `toggleActive()` - Toggle banner status
- `uploadBannerImage()` - Upload banner image

**Store**: Not yet created (can be added if needed)

### Members Module

**Service**: `MembersService`
- `fetchMembers()` - List team members
- `addMember()` - Add team member
- `updateMember()` - Update member
- `removeMember()` - Remove member

**Store**: `useMembersStore`
- Manages team members state
- Delegates to `MembersService`

### Dashboard Module

**Service**: `DashboardService`
- `fetchDashboardStats()` - Get dashboard statistics

**Store**: Not yet created (can be added if needed)

## Benefits of This Architecture

1. **Separation of Concerns**: Business logic is isolated from UI
2. **Testability**: Services can be tested independently
3. **Reusability**: Services can be used from multiple places
4. **Maintainability**: Changes to business logic don't affect UI
5. **Scalability**: Easy to add new features following the same pattern
6. **Type Safety**: Strong TypeScript typing throughout

## Migration Guide

### Using Services Directly

```typescript
import { ProductsService } from "@/modules/products";

// In a component or utility
const products = await ProductsService.fetchProducts({ page: 1, limit: 20 });
```

### Using Stores (Recommended for Components)

```typescript
import { useProductsStore } from "@/stores/use-products-store";

function MyComponent() {
    const { products, loading, fetchProducts } = useProductsStore();
    // Use in component
}
```

## Next Steps

1. ✅ Module structure created
2. ✅ Services implemented
3. ✅ Stores refactored
4. ⏳ Update components to use new structure
5. ⏳ Add unit tests for services
6. ⏳ Add integration tests
7. ⏳ Update API routes to use shared utilities

## File Organization

```
src/
├── modules/              # Business logic modules
│   ├── products/
│   ├── orders/
│   ├── vendor/
│   ├── analytics/
│   ├── banners/
│   ├── members/
│   └── dashboard/
├── stores/               # State management (thin layer)
│   ├── use-products-store.ts
│   ├── use-orders-store.ts
│   ├── use-vendor-store.ts
│   ├── use-analytics-store.ts
│   └── use-members-store.ts
├── components/           # UI components
├── lib/                  # Shared utilities
│   └── api/
│       ├── auth.ts
│       └── client.ts
└── app/                  # Next.js app router
    └── api/              # API routes
```
