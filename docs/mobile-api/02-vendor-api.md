# 🏪 Vendor Panel — API Reference

> **Base URL:** `https://vendor.glanzcostumes.com` (Production)
> **Auth:** All endpoints require `Authorization: Bearer <access_token>` header
> **Vendor Resolution:** The vendor is identified from the authenticated user via the `vendor_members` table

---

## Table of Contents

- [Authentication](#authentication)
- [Products](#products)
- [Product Variants](#product-variants)
- [Orders](#orders)
- [Order Stats](#order-stats)
- [Analytics](#analytics)
- [Team Members](#team-members)
- [Customers](#customers)
- [Storage Initialization](#storage-initialization)
- [Enums & Constants](#enums--constants)

---

## Authentication

### POST `/auth/callback`

Handle OAuth callback (Google Sign-In).

### POST `/api/auth/forgot-password`

Request password reset email.

**Request Body:**
```json
{ "email": "vendor@example.com" }
```

### POST `/api/auth/reset-password`

Reset password with token.

**Request Body:**
```json
{
  "token": "reset-token",
  "password": "new-password"
}
```

### POST `/api/auth/verify-otp`

Verify OTP for phone authentication.

**Request Body:**
```json
{
  "phone": "+919876543210",
  "otp": "123456"
}
```

> [!IMPORTANT]
> After successful authentication, store the `access_token` and use it in all subsequent API calls as `Authorization: Bearer <token>`.

---

## Products

### GET `/api/products`

List vendor's products with filters and pagination.

**Query Parameters:**
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `search` | string | — | Search by product name |
| `category_id` | string | — | Filter by category |
| `is_active` | boolean | — | Filter by active/inactive |
| `page` | number | `1` | Page number |
| `limit` | number | `20` | Items per page |
| `sort_by` | string | `created_at` | Sort field: `created_at`, `name`, `price`, `stock` |
| `sort_order` | string | `desc` | Sort direction: `asc`, `desc` |

**Response (200):**
```json
{
  "products": [
    {
      "id": "uuid",
      "vendor_id": "uuid",
      "category_id": "uuid",
      "name": "Wedding Costume Set",
      "slug": "wedding-costume-set",
      "description": "Beautiful wedding outfit...",
      "short_description": "Premium wedding costume",
      "base_price": 2500.00,
      "compare_at_price": 3500.00,
      "primary_image_url": "https://storage.supabase.co/...",
      "image_urls": ["https://...", "https://..."],
      "gender": ["female"],
      "age_group": ["adult"],
      "theme": ["wedding"],
      "tags": ["wedding", "premium"],
      "track_inventory": true,
      "total_stock": 15,
      "low_stock_threshold": 5,
      "is_active": true,
      "is_featured": false,
      "view_count": 250,
      "order_count": 12,
      "rating_average": 4.2,
      "rating_count": 8,
      "created_at": "2025-01-10T00:00:00Z",
      "categories": { "name": "Wedding" },
      "product_variants": [
        {
          "id": "uuid",
          "sku": "WCS-S-RED",
          "name": "Small - Red",
          "size": "S",
          "color": "Red",
          "style": null,
          "material": "Silk",
          "price": 2500.00,
          "compare_at_price": 3500.00,
          "stock_quantity": 5,
          "is_available": true,
          "image_url": "https://..."
        }
      ]
    }
  ],
  "pagination": { "page": 1, "limit": 20, "total": 25, "total_pages": 2 }
}
```

### POST `/api/products`

Create a new product.

**Request Body:**
```json
{
  "name": "Traditional Dance Costume",
  "description": "Handcrafted traditional dance costume...",
  "short_description": "Dance costume for Bharatanatyam",
  "category_id": "uuid",
  "base_price": 3500.00,
  "compare_at_price": 4500.00,
  "primary_image_url": "https://...",
  "image_urls": ["https://...", "https://..."],
  "gender": ["female"],
  "age_group": ["teen", "adult"],
  "theme": ["dance", "traditional"],
  "tags": ["bharatanatyam", "classical", "silk"],
  "track_inventory": true,
  "total_stock": 20,
  "low_stock_threshold": 3,
  "variants": [
    {
      "sku": "TDC-S-GOLD",
      "name": "Small - Gold",
      "size": "S",
      "color": "Gold",
      "material": "Silk",
      "price": 3500.00,
      "compare_at_price": 4500.00,
      "stock_quantity": 10,
      "image_url": "https://..."
    },
    {
      "sku": "TDC-M-GOLD",
      "name": "Medium - Gold",
      "size": "M",
      "color": "Gold",
      "material": "Silk",
      "price": 3800.00,
      "stock_quantity": 10
    }
  ]
}
```

**Response (201):** Returns the created product with all variants.

### GET `/api/products/{id}`

Get a specific product with all its variants.

### PUT `/api/products/{id}`

Update product details.

**Request Body:** Same as create (partial update supported — send only the fields to update).

### DELETE `/api/products/{id}`

Soft-delete a product (sets `is_deleted = true`).

---

## Product Variants

### GET `/api/products/{id}/variants`

List all variants for a product.

**Response (200):**
```json
{
  "variants": [
    {
      "id": "uuid",
      "product_id": "uuid",
      "sku": "TDC-S-GOLD",
      "name": "Small - Gold",
      "size": "S",
      "color": "Gold",
      "style": null,
      "material": "Silk",
      "price": 3500.00,
      "compare_at_price": 4500.00,
      "stock_quantity": 10,
      "is_available": true,
      "image_url": "https://..."
    }
  ]
}
```

### POST `/api/products/{id}/variants`

Add a new variant to a product.

**Request Body:**
```json
{
  "sku": "TDC-L-GOLD",
  "name": "Large - Gold",
  "size": "L",
  "color": "Gold",
  "material": "Silk",
  "price": 4000.00,
  "stock_quantity": 5
}
```

### PUT `/api/products/{id}/variants/{variantId}`

Update a specific variant.

### DELETE `/api/products/{id}/variants/{variantId}`

Delete a variant.

---

## Orders

### GET `/api/orders`

List vendor's orders with filters and pagination.

**Query Parameters:**
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `status` | string | — | Filter: `pending`, `confirmed`, `processing`, `shipped`, `delivered`, `cancelled`, `returned`, `refunded` |
| `search` | string | — | Search by order number |
| `start_date` | string | — | From date (ISO format) |
| `end_date` | string | — | To date (ISO format) |
| `page` | number | `1` | Page number |
| `limit` | number | `20` | Items per page |

**Response (200):**
```json
{
  "orders": [
    {
      "id": "uuid",
      "order_number": "GLZ-20250115-000001",
      "customer_id": "uuid",
      "vendor_id": "uuid",
      "status": "confirmed",
      "total_amount": 5250.00,
      "subtotal": 5000.00,
      "tax_amount": 250.00,
      "shipping_amount": 0,
      "discount_amount": 0,
      "commission_amount": 500.00,
      "vendor_payable": 4750.00,
      "shipping_address": {
        "full_name": "Customer Name",
        "phone": "+919876543210",
        "address_line1": "123 Main St",
        "city": "Kochi",
        "state": "Kerala",
        "pincode": "682001"
      },
      "tracking_number": null,
      "customer_notes": "Please pack carefully",
      "created_at": "2025-01-15T10:00:00Z",
      "customer": {
        "full_name": "Customer Name",
        "email": "customer@example.com",
        "phone": "+919876543210"
      },
      "order_items": [
        {
          "id": "uuid",
          "product_name": "Wedding Costume",
          "variant_name": "Medium - Red",
          "product_image_url": "https://...",
          "unit_price": 2500.00,
          "quantity": 2,
          "total_price": 5000.00,
          "is_returned": false
        }
      ]
    }
  ],
  "pagination": { "page": 1, "limit": 20, "total": 100, "total_pages": 5 }
}
```

### GET `/api/orders/{id}`

Get a specific order with full details.

### PATCH `/api/orders/{id}`

Update order status (primary action for vendors).

**Request Body:**
```json
{
  "status": "shipped",
  "tracking_number": "TRACK123456",
  "tracking_url": "https://courier.com/track/TRACK123456",
  "vendor_notes": "Shipped via courier",
  "courier_name": "Delhivery",
  "courier_tracking_id": "DEL123456"
}
```

> [!IMPORTANT]
> **Vendor can only update to these statuses:**
> - `confirmed` → Accept order
> - `processing` → Begin preparing
> - `shipped` → Mark dispatched (tracking info required)
> - `cancelled` → Cancel order (reason required)

### POST `/api/orders`

Create a new order (vendor-initiated, e.g., walk-in customer).

**Request Body:**
```json
{
  "customer_name": "Walk-in Customer",
  "customer_phone": "+919876543210",
  "items": [
    {
      "product_id": "uuid",
      "variant_id": "uuid",
      "quantity": 1
    }
  ],
  "payment_method": "cash_on_delivery"
}
```

---

## Order Stats

### GET `/api/orders/stats`

Get order statistics for the vendor dashboard.

**Response (200):**
```json
{
  "total_orders": 250,
  "pending_orders": 5,
  "processing_orders": 3,
  "shipped_orders": 10,
  "delivered_orders": 220,
  "cancelled_orders": 8,
  "returned_orders": 4
}
```

---

## Analytics

### GET `/api/analytics`

Get comprehensive analytics dashboard data.

**Query Parameters:**
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `period` | string | `month` | `today`, `week`, `month`, `year`, `all`, `custom` |
| `start_date` | string | — | Required if period = `custom` (YYYY-MM-DD) |
| `end_date` | string | — | Required if period = `custom` (YYYY-MM-DD) |

**Response (200):**
```json
{
  "salesSummary": {
    "totalOrders": 250,
    "totalRevenue": 625000.00,
    "averageOrderValue": 2500.00,
    "ordersThisPeriod": 30,
    "revenueThisPeriod": 75000.00,
    "ordersGrowth": 15.5,
    "revenueGrowth": 22.3
  },
  "revenueTrends": [
    { "date": "2025-01-01", "revenue": 2500.00, "orders": 3 },
    { "date": "2025-01-02", "revenue": 5000.00, "orders": 5 }
  ],
  "productPerformance": [
    {
      "product_id": "uuid",
      "product_name": "Wedding Costume Set",
      "totalOrders": 50,
      "totalRevenue": 125000.00,
      "totalQuantity": 60
    }
  ],
  "statusBreakdown": [
    { "status": "delivered", "count": 200, "revenue": 500000.00 },
    { "status": "pending", "count": 5, "revenue": 12500.00 }
  ],
  "period": {
    "start": "2025-01-01T00:00:00.000Z",
    "end": "2025-01-31T23:59:59.999Z"
  }
}
```

---

## Team Members

### GET `/api/members`

List vendor team members.

**Response (200):**
```json
{
  "members": [
    {
      "id": "uuid",
      "vendor_id": "uuid",
      "user_id": "uuid",
      "role": "owner",
      "permissions": {},
      "user": {
        "full_name": "Owner Name",
        "email": "owner@example.com",
        "phone": "+919876543210"
      }
    }
  ]
}
```

### POST `/api/members`

Add a new team member.

**Request Body:**
```json
{
  "email": "member@example.com",
  "role": "member",
  "permissions": {}
}
```

### PUT `/api/members/{id}`

Update member role or permissions.

### DELETE `/api/members/{id}`

Remove a team member.

---

## Customers

### GET `/api/customers`

List customers who have ordered from this vendor.

---

## Storage Initialization

### POST `/api/init-storage`

Initialize Supabase storage buckets for the vendor (product images, etc.).

> [!NOTE]
> Call this once after vendor registration to set up image upload capabilities.

---

## Image Upload

Images are uploaded directly to **Supabase Storage**, not through these API routes.

**Storage Buckets:**
- `products` — Product images
- `categories` — Category images
- `vendors` — Vendor logos and banners

**Upload Flow:**
1. Get Supabase client with auth token
2. Upload image to storage bucket
3. Get public URL
4. Use the URL in product/vendor API calls

```
// Example path structure:
products/{vendor_id}/{product_id}/{filename}
vendors/{vendor_id}/logo.jpg
vendors/{vendor_id}/banner.jpg
```

---

## Enums & Constants

### Order Status (Vendor Actions)
| Current Status | Allowed Transitions | Description |
|----------------|---------------------|-------------|
| `placed` / `pending` | `confirmed`, `cancelled` | Accept or reject |
| `confirmed` | `processing`, `cancelled` | Begin preparation |
| `processing` | `shipped` | Ship the order |
| `shipped` | `delivered` | Mark delivered |
| `delivered` | — | Final state |
| `cancelled` | — | Final state |

### Vendor Member Roles
| Role | Description |
|------|-------------|
| `owner` | Full access, cannot be removed |
| `admin` | Full access, can be removed by owner |
| `member` | Limited access based on permissions |

### Product Attributes
| Attribute | Values |
|-----------|--------|
| `gender` | `male`, `female`, `unisex` |
| `age_group` | `child`, `teen`, `adult` |
| `event_type` | `school`, `wedding`, `dance`, `theatre`, `festival`, `film`, `other` |

---

## Error Response Format

```json
{
  "error": "Human-readable error message"
}
```

| Code | Meaning |
|------|---------|
| `200` | Success |
| `201` | Created |
| `400` | Bad request / validation error |
| `401` | Unauthorized (missing/invalid token) |
| `403` | Forbidden (not a vendor member) |
| `404` | Resource not found |
| `500` | Internal server error |
