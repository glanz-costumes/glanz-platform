# 🛍️ Customer Panel — API Reference

> **Base URL:** `https://customer.glanzcostumes.com` (Production)
> **Auth:** Most endpoints require authentication via Supabase session cookies (web) or `Authorization: Bearer <access_token>` (mobile)
> **Public Endpoints:** Products, Categories, Banners, Search are publicly accessible (no auth required)

---

## Table of Contents

- [Authentication](#authentication)
- [Products (Public)](#products-public)
- [Product Details (Public)](#product-details-public)
- [Categories (Public)](#categories-public)
- [Search (Public)](#search-public)
- [Banners (Public)](#banners-public)
- [Orders (Auth Required)](#orders-auth-required)
- [Account Profile (Auth Required)](#account-profile-auth-required)
- [Addresses (Auth Required)](#addresses-auth-required)
- [Wishlist (Auth Required)](#wishlist-auth-required)
- [Order Items (Auth Required)](#order-items-auth-required)
- [Data Models](#data-models)
- [Enums & Constants](#enums--constants)

---

## Authentication

> [!IMPORTANT]
> **For Mobile Apps:** Use Supabase Auth SDK directly.
> Supabase handles sign-up, sign-in, token refresh, and session management.
> Pass the `access_token` from Supabase Auth in `Authorization: Bearer <token>` header for authenticated API calls.

### Supported Auth Methods

| Method | Description |
|--------|-------------|
| **Google OAuth** | Primary sign-in (via Supabase GoTrue) |
| **Email Magic Link** | Passwordless email login |
| **Email + Password** | Traditional sign-in |
| **Phone OTP** | SMS-based OTP verification |

### POST `/api/auth/forgot-password`

Request password reset email.

**Request Body:**
```json
{ "email": "customer@example.com" }
```

**Response (200):**
```json
{ "message": "Password reset email sent" }
```

### POST `/api/auth/reset-password`

Reset password with token.

**Request Body:**
```json
{
  "token": "reset-token-from-email",
  "password": "new-password"
}
```

### POST `/api/auth/verify-otp`

Verify phone OTP.

**Request Body:**
```json
{
  "phone": "+919876543210",
  "otp": "123456"
}
```

### GET `/(main)/auth/callback`

OAuth callback handler (redirected after Google Sign-In).

---

## Products (Public)

### GET `/api/products`

List products with filtering, sorting, and pagination.

**No authentication required.**

**Query Parameters:**
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `category` | string | — | Filter by category slug |
| `search` | string | — | Search by name, description |
| `gender` | string | — | `male`, `female`, `unisex` |
| `age_group` | string | — | `child`, `teen`, `adult` |
| `min_price` | number | — | Minimum price filter |
| `max_price` | number | — | Maximum price filter |
| `sort` | string | `newest` | `newest`, `price_low`, `price_high`, `popular`, `rating` |
| `page` | number | `1` | Page number |
| `limit` | number | `12` | Items per page |

**Response (200):**
```json
{
  "products": [
    {
      "id": "uuid",
      "name": "Wedding Costume Set",
      "slug": "wedding-costume-set",
      "base_price": 2500.00,
      "compare_at_price": 3500.00,
      "primary_image_url": "https://storage.supabase.co/...",
      "image_urls": ["https://...", "https://..."],
      "created_at": "2025-01-10T00:00:00Z",
      "categories": { "name": "Wedding" },
      "product_variants": [
        {
          "id": "uuid",
          "stock_quantity": 5,
          "is_available": true,
          "price": 2500.00,
          "compare_at_price": 3500.00,
          "color": "Red",
          "size": "S"
        },
        {
          "id": "uuid",
          "stock_quantity": 3,
          "is_available": true,
          "price": 2800.00,
          "compare_at_price": null,
          "color": "Gold",
          "size": "M"
        }
      ]
    }
  ],
  "pagination": { "page": 1, "limit": 12, "total": 100, "total_pages": 9 },
  "hasMore": true
}
```

> [!NOTE]
> Products with `is_active = false`, `is_deleted = true`, or `total_stock = 0` are automatically excluded.

---

## Product Details (Public)

### GET `/api/products/{slug}`

Get a single product by its slug (for product detail page).

**No authentication required.**

**Response (200):**
```json
{
  "product": {
    "id": "uuid",
    "vendor_id": "uuid",
    "name": "Wedding Costume Set",
    "slug": "wedding-costume-set",
    "description": "Handcrafted premium wedding outfit with detailed embroidery...",
    "short_description": "Premium wedding costume",
    "base_price": 2500.00,
    "compare_at_price": 3500.00,
    "primary_image_url": "https://...",
    "image_urls": ["https://...", "https://...", "https://..."],
    "gender": ["female"],
    "age_group": ["adult"],
    "theme": ["wedding"],
    "tags": ["wedding", "premium", "silk"],
    "total_stock": 15,
    "view_count": 250,
    "order_count": 12,
    "rating_average": 4.2,
    "rating_count": 8,
    "is_active": true,
    "created_at": "2025-01-10T00:00:00Z",
    "vendors": {
      "id": "uuid",
      "store_name": "Royal Costumes",
      "store_slug": "royal-costumes",
      "logo_url": "https://...",
      "rating_average": 4.5,
      "rating_count": 120
    },
    "categories": {
      "id": "uuid",
      "name": "Wedding",
      "slug": "wedding"
    },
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
    ],
    "reviews": [
      {
        "id": "uuid",
        "rating": 5,
        "title": "Amazing quality!",
        "comment": "Very beautiful costume...",
        "customer": { "full_name": "Happy Customer" },
        "created_at": "2025-01-12T10:00:00Z"
      }
    ]
  }
}
```

### POST `/api/products/{slug}/view`

Increment product view count (call when user opens product detail page).

**No authentication required. No request body needed.**

---

## Categories (Public)

### GET `/api/categories`

List all active categories.

**No authentication required.**

**Response (200):**
```json
{
  "categories": [
    {
      "id": "uuid",
      "name": "Wedding",
      "slug": "wedding",
      "description": "Wedding costumes and dresses",
      "image_url": "https://...",
      "parent_id": null,
      "event_type": "wedding",
      "sort_order": 1,
      "is_active": true
    },
    {
      "id": "uuid",
      "name": "School Events",
      "slug": "school-events",
      "description": "Costumes for school functions",
      "image_url": "https://...",
      "parent_id": null,
      "event_type": "school",
      "sort_order": 2,
      "is_active": true
    }
  ]
}
```

---

## Search (Public)

### GET `/api/search`

Quick search for products and categories.

**No authentication required.**

**Query Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `q` | string | ✅ | Search query (minimum 2 characters) |

**Response (200):**
```json
{
  "products": [
    {
      "id": "uuid",
      "name": "Wedding Costume Set",
      "slug": "wedding-costume-set",
      "image": "https://...",
      "price": 2500.00
    }
  ],
  "categories": [
    {
      "id": "uuid",
      "name": "Wedding",
      "slug": "wedding",
      "image": "https://..."
    }
  ]
}
```

> [!NOTE]
> Search returns max **3 products** and **2 categories** (designed for instant search suggestions). For full results, use the Products API with `search` parameter.

---

## Banners (Public)

### GET `/api/banners`

Get active promotional banners for the homepage.

**No authentication required.**

**Response (200):**
```json
{
  "banners": [
    {
      "id": "uuid",
      "title": "Summer Sale",
      "subtitle": "Up to 50% off",
      "image_url": "https://...",
      "link_url": "/category/summer-sale",
      "sort_order": 1,
      "is_active": true
    }
  ]
}
```

---

## Orders (Auth Required)

### GET `/api/orders`

List the authenticated customer's orders.

**Query Parameters:**
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `status` | string | — | Filter by status |
| `page` | number | `1` | Page number |
| `limit` | number | `10` | Items per page |

**Response (200):**
```json
{
  "orders": [
    {
      "id": "uuid",
      "order_number": "GLZ-20250115-000001",
      "status": "shipped",
      "total_amount": 5250.00,
      "subtotal": 5000.00,
      "tax_amount": 250.00,
      "shipping_amount": 0,
      "discount_amount": 0,
      "tracking_number": "TRACK123456",
      "tracking_url": "https://courier.com/track/TRACK123456",
      "customer_notes": "Please pack carefully",
      "created_at": "2025-01-15T10:00:00Z",
      "shipped_at": "2025-01-16T12:00:00Z",
      "delivered_at": null,
      "vendor": {
        "store_name": "Royal Costumes",
        "logo_url": "https://..."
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
          "is_returned": false,
          "product_id": "uuid",
          "variant_id": "uuid"
        }
      ],
      "payments": [
        {
          "amount": 5250.00,
          "status": "completed",
          "gateway": "razorpay",
          "paid_at": "2025-01-15T10:05:00Z"
        }
      ]
    }
  ],
  "total": 15
}
```

### POST `/api/orders`

Place a new order.

**Request Body:**
```json
{
  "vendor_id": "uuid",
  "items": [
    {
      "product_id": "uuid",
      "variant_id": "uuid",
      "quantity": 2
    }
  ],
  "shipping_address_id": "uuid",
  "payment_method": "razorpay",
  "customer_notes": "Please pack carefully"
}
```

**Response (201):**
```json
{
  "order": {
    "id": "uuid",
    "order_number": "GLZ-20250115-000002",
    "status": "placed",
    "total_amount": 5250.00,
    "subtotal": 5000.00,
    "tax_amount": 250.00,
    "commission_amount": 500.00,
    "payment_method_at_order_time": "razorpay"
  },
  "payment": {
    "id": "uuid",
    "amount": 5250.00,
    "gateway": "razorpay",
    "gateway_order_id": "order_RAZORPAY_ID",
    "status": "pending"
  },
  "razorpay": {
    "key": "rzp_live_xxxx",
    "order_id": "order_RAZORPAY_ID",
    "amount": 525000,
    "currency": "INR"
  }
}
```

> [!IMPORTANT]
> **Payment Flow for Razorpay:**
> 1. Call `POST /api/orders` → Get `razorpay.order_id`
> 2. Open Razorpay checkout SDK with the `order_id`
> 3. On payment success, the webhook automatically updates payment status
> 4. On payment failure, order remains in `pending` status

### GET `/api/orders/{id}`

Get a specific order's full details.

### POST `/api/orders/{id}/confirmation-email`

Resend order confirmation email.

### POST `/api/orders/{id}/increment-order-count`

Increment the order count for the products in this order (internal tracking).

---

## Account Profile (Auth Required)

### GET `/api/account/profile`

Get the authenticated user's profile.

**Response (200):**
```json
{
  "user": {
    "id": "uuid",
    "email": "customer@example.com",
    "phone": "+919876543210",
    "full_name": "Customer Name",
    "avatar_url": "https://...",
    "role": "customer",
    "is_email_verified": true,
    "is_phone_verified": false,
    "created_at": "2025-01-01T00:00:00Z"
  }
}
```

### PUT `/api/account/profile`

Update profile information.

**Request Body:**
```json
{
  "full_name": "Updated Name",
  "phone": "+919876543210",
  "avatar_url": "https://..."
}
```

### PUT `/api/account/password`

Change password.

**Request Body:**
```json
{
  "current_password": "old-password",
  "new_password": "new-password"
}
```

### GET `/api/account/settings`

Get user-level settings (notification preferences, etc.).

### PUT `/api/account/settings`

Update user settings.

**Request Body:**
```json
{
  "email_notifications": true,
  "push_notifications": true,
  "order_updates": true,
  "promotional_emails": false
}
```

---

## Addresses (Auth Required)

### GET `/api/account/addresses`

List user's saved addresses.

**Response (200):**
```json
{
  "addresses": [
    {
      "id": "uuid",
      "type": "home",
      "full_name": "Customer Name",
      "phone": "+919876543210",
      "address_line1": "123 Main Street",
      "address_line2": "Apt 4B",
      "landmark": "Near Central Mall",
      "city": "Kochi",
      "state": "Kerala",
      "pincode": "682001",
      "country": "India",
      "is_default": true,
      "is_active": true
    }
  ]
}
```

### POST `/api/account/addresses`

Add a new address.

**Request Body:**
```json
{
  "type": "home",
  "full_name": "Customer Name",
  "phone": "+919876543210",
  "address_line1": "123 Main Street",
  "address_line2": "Apt 4B",
  "landmark": "Near Central Mall",
  "city": "Kochi",
  "state": "Kerala",
  "pincode": "682001",
  "is_default": true
}
```

### PUT `/api/account/addresses/{id}`

Update an address.

### DELETE `/api/account/addresses/{id}`

Remove an address.

---

## Wishlist (Auth Required)

### GET `/api/wishlist/items`

Get user's wishlist items.

**Query Parameters:**
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `page` | number | `1` | Page number |
| `limit` | number | `8` | Items per page |

**Response (200):**
```json
{
  "items": [
    {
      "id": "uuid",
      "productId": "uuid",
      "name": "Wedding Costume Set",
      "price": 2500.00,
      "originalPrice": 3500.00,
      "image": "https://...",
      "slug": "wedding-costume-set",
      "inStock": true,
      "synced": true
    }
  ],
  "page": 1,
  "limit": 8,
  "hasMore": true
}
```

> [!NOTE]
> **Wishlist Management (Add/Remove):** Use the Supabase SDK directly to insert/delete from the `wishlists` table:
> ```
> wishlists table: { user_id, product_id, created_at }
> ```

---

## Order Items (Auth Required)

### PATCH `/api/order-items`

Update order item (e.g., mark as returned).

**Request Body:**
```json
{
  "id": "order-item-uuid",
  "is_returned": true,
  "return_reason": "Size does not fit"
}
```

---

## Data Models

### Product (List View)
| Field | Type | Description |
|-------|------|-------------|
| `id` | UUID | Product ID |
| `name` | string | Product name |
| `slug` | string | URL-friendly slug |
| `base_price` | number | Base price (₹) |
| `compare_at_price` | number? | Original/MRP price |
| `primary_image_url` | string? | Main image URL |
| `image_urls` | string[] | All images |
| `created_at` | ISO string | Creation timestamp |
| `categories.name` | string | Category name |
| `product_variants` | array | Available variants |

### Order
| Field | Type | Description |
|-------|------|-------------|
| `id` | UUID | Order ID |
| `order_number` | string | Display number (e.g., `GLZ-20250115-000001`) |
| `status` | enum | Current order status |
| `total_amount` | number | Total payable (₹) |
| `subtotal` | number | Items total before tax |
| `tax_amount` | number | GST/tax amount |
| `shipping_amount` | number | Shipping charges |
| `discount_amount` | number | Discount applied |
| `tracking_number` | string? | Courier tracking ID |
| `tracking_url` | string? | Tracking page URL |
| `shipping_address` | object | Delivery address snapshot |
| `order_items` | array | Items in the order |
| `payments` | array | Payment records |

### Address
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `type` | enum | ✅ | `home`, `work`, `other` |
| `full_name` | string | ✅ | Recipient name |
| `phone` | string | ✅ | Contact number |
| `address_line1` | string | ✅ | Street address |
| `address_line2` | string | — | Additional details |
| `landmark` | string | — | Nearby landmark |
| `city` | string | ✅ | City name |
| `state` | string | ✅ | State name |
| `pincode` | string | ✅ | PIN code |
| `is_default` | boolean | — | Default address flag |

---

## Enums & Constants

### Order Status (Customer View)
| Status | Display Label | Description |
|--------|---------------|-------------|
| `placed` | Order Placed | Waiting for store |
| `pending` | Payment Pending | Awaiting payment |
| `confirmed` | Confirmed | Payment verified, preparing |
| `processing` | Processing | Being prepared |
| `shipped` | Shipped | In transit |
| `delivered` | Delivered | Successfully delivered |
| `cancelled` | Cancelled | Order cancelled |
| `returned` | Returned | Return initiated |
| `refunded` | Refunded | Refund processed |

### Payment Methods
| Value | Label |
|-------|-------|
| `razorpay` | Online Payment (UPI, Card, NetBanking) |
| `cash_on_delivery` | Cash on Delivery |

### Address Types
| Value | Label |
|-------|-------|
| `home` | Home |
| `work` | Work |
| `other` | Other |

### Event Types (Categories)
| Value | Label |
|-------|-------|
| `school` | School Events |
| `wedding` | Wedding |
| `dance` | Dance |
| `theatre` | Theatre |
| `festival` | Festival |
| `film` | Film |
| `other` | Other |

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
| `401` | Unauthorized (login required) |
| `404` | Resource not found |
| `500` | Internal server error |

---

## Supabase Direct Queries

Some operations on the customer app use **Supabase SDK directly** instead of API routes:

| Operation | Table | Method |
|-----------|-------|--------|
| Add to wishlist | `wishlists` | `insert({ user_id, product_id })` |
| Remove from wishlist | `wishlists` | `delete().match({ user_id, product_id })` |
| Check wishlist status | `wishlists` | `select().match({ user_id, product_id })` |
| Get cart items | `cart_items` | `select().eq('user_id', userId)` |
| Add to cart | `cart_items` | `upsert({ user_id, product_id, variant_id, quantity })` |
| Update cart quantity | `cart_items` | `update({ quantity }).match({ id })` |
| Remove from cart | `cart_items` | `delete().match({ id })` |
| Submit review | `reviews` | `insert({ product_id, order_id, customer_id, rating, comment })` |
