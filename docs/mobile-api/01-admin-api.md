# 🔐 Admin Panel — API Reference

> **Base URL:** `https://admin.glanzcostumes.com` (Production)
> **Auth:** All endpoints require `Authorization: Bearer <access_token>` header
> **Role Check:** User must have `role = "admin"` in the `users` table

---

## Table of Contents

- [Authentication](#authentication)
- [Vendors](#vendors)
- [Products](#products)
- [Categories](#categories)
- [Orders](#orders)
- [Payments](#payments)
- [Settlements](#settlements)
- [Customers](#customers)
- [Reward System](#reward-system)
- [Platform Settings](#platform-settings)
- [Audit Logs](#audit-logs)
- [Enums & Constants](#enums--constants)

---

## Authentication

### POST `/api/auth/login`

Admin login with email/password.

**Request Body:**
```json
{
  "email": "admin@glanzcostumes.com",
  "password": "your-password"
}
```

**Response (200):**
```json
{
  "user": {
    "id": "uuid",
    "email": "admin@glanzcostumes.com",
    "full_name": "Admin Name",
    "role": "admin"
  },
  "access_token": "eyJhbGciOiJ...",
  "refresh_token": "..."
}
```

**Error (401):**
```json
{ "error": "Invalid credentials" }
```

### POST `/api/auth/clear-lockout`

Clear login lockout for a user (after too many failed attempts).

**Request Body:**
```json
{ "email": "user@example.com" }
```

---

## Vendors

### GET `/api/vendors`

List all vendors with filters and pagination.

**Query Parameters:**
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `status` | string | — | Filter by vendor status: `pending`, `active`, `suspended`, `rejected`, `inactive` |
| `search` | string | — | Search by store name or business name |
| `page` | number | `1` | Current page number |
| `limit` | number | `20` | Items per page |

**Response (200):**
```json
{
  "vendors": [
    {
      "id": "uuid",
      "user_id": "uuid",
      "store_name": "Royal Costumes",
      "store_slug": "royal-costumes",
      "description": "Premium costume shop",
      "logo_url": "https://...",
      "banner_url": "https://...",
      "status": "active",
      "subscription_plan": "basic",
      "business_name": "Royal Costumes Pvt Ltd",
      "gst_number": "GSTIN123456",
      "pan_number": "ABCDE1234F",
      "email": "vendor@example.com",
      "phone": "+919876543210",
      "address_line1": "123 Main Street",
      "city": "Kochi",
      "state": "Kerala",
      "pincode": "682001",
      "owner_name": "John Doe",
      "bank_account_number": "***4567",
      "bank_ifsc_code": "HDFC0001234",
      "bank_name": "HDFC Bank",
      "total_products": 25,
      "total_orders": 100,
      "total_revenue": 50000.00,
      "rating_average": 4.5,
      "rating_count": 30,
      "created_at": "2025-01-01T00:00:00Z",
      "updated_at": "2025-01-15T10:30:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 50,
    "total_pages": 3
  }
}
```

### GET `/api/vendors/{id}`

Get a specific vendor's full details.

**Response (200):** Same vendor object as above.

### POST `/api/vendors`

Create a new vendor (admin onboarding).

**Request Body:**
```json
{
  "email": "newvendor@example.com",
  "password": "temp-password",
  "store_name": "New Store",
  "owner_name": "Owner Name",
  "phone": "+919876543210",
  "business_name": "Business Pvt Ltd",
  "gst_number": "GSTIN...",
  "pan_number": "ABCDE1234F",
  "address_line1": "Shop Address",
  "city": "City",
  "state": "Kerala",
  "pincode": "682001"
}
```

### PATCH `/api/vendors/{id}`

Update vendor details or change vendor status (approve/reject/suspend).

**Request Body:**
```json
{
  "status": "active",
  "subscription_plan": "pro",
  "notes": "Approved after KYC verification"
}
```

---

### GET `/api/vendors/{id}/orders`

List orders belonging to a specific vendor.

**Query Parameters:**
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `status` | string | — | Filter by order status |
| `page` | number | `1` | Page number |
| `limit` | number | `20` | Items per page |

### GET `/api/vendors/{id}/pending-orders`

Get count and list of pending orders for a vendor.

### GET `/api/vendors/{id}/financial`

Get financial summary for a vendor (revenue, commission, payable amounts).

**Response (200):**
```json
{
  "total_revenue": 150000.00,
  "total_commission": 15000.00,
  "total_payable": 135000.00,
  "total_settled": 100000.00,
  "pending_settlement": 35000.00,
  "orders_count": 200
}
```

### POST `/api/vendors/{id}/collect-settlement`

Record a settlement collection from a vendor.

**Request Body:**
```json
{
  "amount": 5000.00,
  "payment_method": "upi",
  "reference_id": "UPI-TXN-12345",
  "notes": "Monthly settlement"
}
```

### GET `/api/vendors/{id}/collection-history`

Get settlement collection history for a vendor.

---

## Products

### GET `/api/products`

List all products across all vendors.

**Query Parameters:**
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `vendor_id` | string | — | Filter by vendor |
| `category_id` | string | — | Filter by category |
| `search` | string | — | Search by name |
| `is_active` | boolean | — | Filter by active/inactive |
| `is_featured` | boolean | — | Filter by featured status |
| `page` | number | `1` | Page number |
| `limit` | number | `20` | Items per page |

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
      "primary_image_url": "https://...",
      "image_urls": ["https://...", "https://..."],
      "gender": ["female"],
      "age_group": ["adult"],
      "theme": ["wedding"],
      "tags": ["wedding", "premium", "silk"],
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
      "vendors": {
        "store_name": "Royal Costumes"
      },
      "categories": {
        "name": "Wedding"
      },
      "product_variants": [
        {
          "id": "uuid",
          "sku": "WCS-S-RED",
          "name": "Small - Red",
          "size": "S",
          "color": "Red",
          "price": 2500.00,
          "stock_quantity": 5,
          "is_available": true
        }
      ]
    }
  ],
  "pagination": { "page": 1, "limit": 20, "total": 100, "total_pages": 5 }
}
```

### GET `/api/products/{id}`

Get a specific product with all variants.

### PATCH `/api/products/{id}`

Update product details (admin can toggle `is_featured`, `is_active`).

---

## Categories

### GET `/api/categories`

List all categories.

**Response (200):**
```json
{
  "categories": [
    {
      "id": "uuid",
      "name": "Wedding",
      "slug": "wedding",
      "description": "Wedding costumes",
      "image_url": "https://...",
      "parent_id": null,
      "event_type": "wedding",
      "sort_order": 1,
      "is_active": true,
      "created_at": "2025-01-01T00:00:00Z"
    }
  ]
}
```

### POST `/api/categories`

Create a new category.

**Request Body:**
```json
{
  "name": "School Events",
  "description": "Costumes for school functions",
  "image_url": "https://...",
  "parent_id": null,
  "event_type": "school"
}
```

### PATCH `/api/categories/{id}`

Update a category.

### DELETE `/api/categories/{id}`

Soft-delete a category (sets `is_deleted = true`).

---

## Orders

### GET `/api/orders`

List all orders with filters and keyset pagination.

**Query Parameters:**
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `status` | string | — | Filter by status: `placed`, `pending`, `confirmed`, `processing`, `shipped`, `delivered`, `cancelled`, `returned`, `refunded` |
| `vendor_id` | string | — | Filter by vendor |
| `customer_id` | string | — | Filter by customer |
| `search` | string | — | Search by order number |
| `start_date` | string | — | Filter from date (ISO) |
| `end_date` | string | — | Filter to date (ISO) |
| `page` | number | `1` | Page number |
| `limit` | number | `20` | Items per page |
| `cursor` | string | — | Keyset cursor (for infinite scroll) |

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
      "shipping_address": {
        "full_name": "John Doe",
        "phone": "+919876543210",
        "address_line1": "123 Main St",
        "city": "Kochi",
        "state": "Kerala",
        "pincode": "682001"
      },
      "tracking_number": "SHIP123456",
      "tracking_url": "https://...",
      "customer_notes": "Deliver before 5pm",
      "created_at": "2025-01-15T10:00:00Z",
      "customer": {
        "full_name": "John Doe",
        "email": "john@example.com",
        "phone": "+919876543210"
      },
      "vendor": {
        "store_name": "Royal Costumes"
      },
      "order_items": [
        {
          "id": "uuid",
          "product_id": "uuid",
          "variant_id": "uuid",
          "product_name": "Wedding Costume",
          "variant_name": "Medium - Red",
          "product_image_url": "https://...",
          "unit_price": 2500.00,
          "quantity": 2,
          "total_price": 5000.00,
          "is_returned": false
        }
      ],
      "payments": [
        {
          "id": "uuid",
          "amount": 5250.00,
          "status": "completed",
          "gateway": "razorpay",
          "paid_at": "2025-01-15T10:05:00Z"
        }
      ]
    }
  ],
  "pagination": { "page": 1, "limit": 20, "total": 500, "total_pages": 25 },
  "next_cursor": "2025-01-14T23:59:59Z"
}
```

### GET `/api/orders/{id}`

Get a specific order with full details.

### PATCH `/api/orders/{id}`

Update order status or add admin notes.

**Request Body:**
```json
{
  "status": "confirmed",
  "admin_notes": "Verified payment manually"
}
```

### POST `/api/orders`

Create a new order (admin-initiated order).

**Request Body:**
```json
{
  "vendor_id": "uuid",
  "customer_id": "uuid",
  "items": [
    {
      "product_id": "uuid",
      "variant_id": "uuid",
      "quantity": 2
    }
  ],
  "shipping_address_id": "uuid",
  "payment_method": "cash_on_delivery"
}
```

### GET `/api/orders/{id}/invoice`

Generate and return an invoice PDF for the order.

---

## Payments

### POST `/api/payments/{id}/mark-paid`

Manually mark a payment as completed (for COD/bank transfer).

**Request Body:**
```json
{
  "payment_method": "bank_transfer",
  "transaction_id": "TXN-REF-123"
}
```

### POST `/api/payments/razorpay/verify`

Verify a Razorpay payment callback.

**Request Body:**
```json
{
  "razorpay_order_id": "order_xxx",
  "razorpay_payment_id": "pay_xxx",
  "razorpay_signature": "sig_xxx"
}
```

---

## Settlements

### GET `/api/settlements`

List vendor settlements with filters.

**Query Parameters:**
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `vendor_id` | string | — | Filter by vendor |
| `status` | string | — | Filter by status: `pending`, `completed` |
| `start_date` | string | — | Period start (YYYY-MM-DD) |
| `end_date` | string | — | Period end (YYYY-MM-DD) |
| `page` | number | `1` | Page |
| `limit` | number | `20` | Limit |

**Response (200):**
```json
{
  "settlements": [
    {
      "id": "uuid",
      "vendor_id": "uuid",
      "settlement_period_start": "2025-01-01",
      "settlement_period_end": "2025-01-31",
      "total_orders": 50,
      "total_order_amount": 100000.00,
      "total_commission": 10000.00,
      "net_settlement_amount": 90000.00,
      "settlement_status": "completed",
      "settlement_date": "2025-02-05",
      "payment_method": "bank_transfer",
      "payout_reference": "NEFT-REF-123",
      "notes": "January settlement",
      "processed_by": "uuid",
      "processed_at": "2025-02-05T10:00:00Z",
      "vendor": {
        "id": "uuid",
        "store_name": "Royal Costumes",
        "business_name": "Royal Pvt Ltd",
        "email": "vendor@example.com"
      }
    }
  ],
  "pagination": { "page": 1, "limit": 20, "total": 10, "total_pages": 1 }
}
```

### POST `/api/settlements`

Create a new settlement for a vendor.

**Request Body:**
```json
{
  "vendor_id": "uuid",
  "order_ids": ["uuid1", "uuid2", "uuid3"],
  "settlement_amount": 90000.00,
  "payment_method": "bank_transfer",
  "reference_id": "NEFT-REF-123",
  "notes": "January settlement"
}
```

**Valid `payment_method` values:** `bank_transfer`, `upi`, `neft`, `rtgs`, `imps`, `cash`, `cheque`, `other`

### GET `/api/settlements/{id}`

Get a specific settlement's details.

### PATCH `/api/settlements/{id}`

Update a settlement (status, reference, notes).

---

## Customers

### GET `/api/customers`

List all customers.

**Query Parameters:**
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `search` | string | — | Search by name, email, phone |
| `page` | number | `1` | Page |
| `limit` | number | `20` | Limit |

**Response (200):**
```json
{
  "customers": [
    {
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
  ],
  "pagination": { "page": 1, "limit": 20, "total": 200, "total_pages": 10 }
}
```

### GET `/api/customers/{id}`

Get a specific customer's details with order history.

---

## Reward System

### GET `/api/reward-rules`

List all reward point rules.

### POST `/api/reward-rules`

Create a new reward rule.

### GET `/api/reward-rules/{id}`

Get a specific reward rule.

### PATCH `/api/reward-rules/{id}`

Update a reward rule.

### GET `/api/reward-wallets`

List all user reward wallets.

### GET `/api/reward-wallets/{id}`

Get a specific user's reward wallet.

### POST `/api/reward-wallets/{id}/adjust`

Manually adjust a user's reward points.

**Request Body:**
```json
{
  "amount": 100,
  "type": "credit",
  "reason": "Compensation for delayed delivery"
}
```

---

## Platform Settings

### GET `/api/settings`

Get all platform settings.

**Response (200):**
```json
{
  "settings": [
    {
      "key": "commission_rate",
      "value": "10",
      "description": "Default commission percentage"
    },
    {
      "key": "tax_config",
      "value": "{\"gst_enabled\": true, \"default_gst_rate\": 5}",
      "description": "Tax configuration"
    }
  ]
}
```

### GET `/api/settings/{key}`

Get a specific setting by key.

### PUT `/api/settings/{key}`

Update a platform setting.

**Request Body:**
```json
{
  "value": "12",
  "description": "Updated commission rate"
}
```

---

## Audit Logs

### GET `/api/audit-logs`

Get the activity audit trail.

**Query Parameters:**
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `user_id` | string | — | Filter by user |
| `resource_type` | string | — | `vendor`, `product`, `order`, `settlement`, etc. |
| `action` | string | — | `create`, `update`, `delete`, `approve`, etc. |
| `page` | number | `1` | Page |
| `limit` | number | `50` | Limit |

**Response (200):**
```json
{
  "logs": [
    {
      "id": "uuid",
      "user_id": "uuid",
      "action": "settlement_created",
      "resource_type": "settlement",
      "resource_id": "uuid",
      "changes": { "status": { "from": null, "to": "completed" } },
      "ip_address": "192.168.1.1",
      "user_agent": "Mozilla/5.0...",
      "metadata": {},
      "created_at": "2025-01-15T10:00:00Z"
    }
  ],
  "pagination": { "page": 1, "limit": 50, "total": 500, "total_pages": 10 }
}
```

---

## Enums & Constants

### User Roles
| Value | Description |
|-------|-------------|
| `customer` | Regular customer |
| `vendor` | Vendor/seller |
| `admin` | Platform administrator |

### Vendor Status
| Value | Description |
|-------|-------------|
| `pending` | Awaiting approval |
| `active` | Approved and active |
| `suspended` | Temporarily suspended |
| `rejected` | Application rejected |
| `inactive` | Voluntarily deactivated |

### Order Status Lifecycle
```
placed → pending → confirmed → processing → shipped → delivered
                                    ↓
                                cancelled
                                    ↓
                              returned → refunded
```

| Value | Description |
|-------|-------------|
| `placed` | Order placed by customer |
| `pending` | Awaiting payment confirmation |
| `confirmed` | Payment confirmed |
| `processing` | Being prepared |
| `shipped` | Dispatched |
| `delivered` | Delivered to customer |
| `cancelled` | Cancelled |
| `returned` | Returned by customer |
| `refunded` | Refund processed |

### Payment Status
| Value | Description |
|-------|-------------|
| `pending` | Awaiting payment |
| `processing` | In progress |
| `completed` | Successfully paid |
| `failed` | Payment failed |
| `refunded` | Refund completed |

### Payment Gateway
| Value | Description |
|-------|-------------|
| `razorpay` | Razorpay (primary) |
| `stripe` | Stripe |
| `cash_on_delivery` | COD |

### Subscription Plans
| Value | Features |
|-------|----------|
| `basic` | Up to 50 products |
| `pro` | Unlimited products, analytics |
| `enterprise` | Custom features |

---

## Error Response Format

All errors follow this format:

```json
{
  "error": "Human-readable error message",
  "code": "OPTIONAL_ERROR_CODE",
  "details": {}
}
```

**Common HTTP Status Codes:**
| Code | Meaning |
|------|---------|
| `200` | Success |
| `201` | Created |
| `400` | Bad Request (validation error) |
| `401` | Unauthorized (missing/invalid token) |
| `403` | Forbidden (not an admin) |
| `404` | Resource not found |
| `500` | Internal server error |
