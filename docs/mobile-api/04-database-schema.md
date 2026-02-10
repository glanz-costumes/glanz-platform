# 🗄️ Database Schema Reference

> Quick reference for the Glanz Platform database (PostgreSQL via Supabase)

---

## Core Tables

### `users`
Extends Supabase `auth.users`.

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| `id` | UUID (PK) | ✗ | References `auth.users(id)` |
| `email` | TEXT | ✗ | Unique email |
| `phone` | TEXT | ✓ | Phone number |
| `full_name` | TEXT | ✓ | Display name |
| `avatar_url` | TEXT | ✓ | Profile photo URL |
| `role` | ENUM | ✗ | `customer`, `vendor`, `admin` |
| `is_email_verified` | BOOLEAN | ✗ | Default: `false` |
| `is_phone_verified` | BOOLEAN | ✗ | Default: `false` |
| `created_at` | TIMESTAMPTZ | ✗ | |
| `updated_at` | TIMESTAMPTZ | ✗ | |

---

### `vendors`
Vendor store information.

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| `id` | UUID (PK) | ✗ | |
| `user_id` | UUID (FK→users) | ✗ | Owner's user ID |
| `store_name` | TEXT | ✗ | Public store name |
| `store_slug` | TEXT | ✗ | URL slug (unique) |
| `description` | TEXT | ✓ | Store description |
| `logo_url` | TEXT | ✓ | |
| `banner_url` | TEXT | ✓ | |
| `status` | ENUM | ✗ | `pending`, `active`, `suspended`, `rejected`, `inactive` |
| `subscription_plan` | ENUM | ✗ | `basic`, `pro`, `enterprise` |
| `business_name` | TEXT | ✓ | Registered business name |
| `gst_number` | TEXT | ✓ | GST registration number |
| `pan_number` | TEXT | ✓ | PAN number |
| `email` | TEXT | ✓ | Business email |
| `phone` | TEXT | ✓ | Business phone |
| `owner_name` | TEXT | ✓ | Owner's full name |
| `address_line1` | TEXT | ✓ | |
| `city` | TEXT | ✓ | |
| `state` | TEXT | ✓ | |
| `pincode` | TEXT | ✓ | |
| `bank_account_number` | TEXT | ✓ | For payouts |
| `bank_ifsc_code` | TEXT | ✓ | |
| `bank_name` | TEXT | ✓ | |
| `bank_upi_id` | TEXT | ✓ | UPI ID for payouts |
| `total_products` | INTEGER | ✗ | Auto-updated by trigger |
| `total_orders` | INTEGER | ✗ | |
| `total_revenue` | DECIMAL | ✗ | |
| `rating_average` | DECIMAL | ✗ | |
| `created_at` | TIMESTAMPTZ | ✗ | |

---

### `vendor_members`
Team members who can manage a vendor account.

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| `id` | UUID (PK) | ✗ | |
| `vendor_id` | UUID (FK→vendors) | ✗ | |
| `user_id` | UUID (FK→users) | ✗ | |
| `role` | TEXT | ✗ | `owner`, `admin`, `member` |
| `permissions` | JSONB | ✗ | Default: `{}` |

---

### `categories`
Product categories.

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| `id` | UUID (PK) | ✗ | |
| `name` | TEXT | ✗ | |
| `slug` | TEXT | ✗ | Unique |
| `description` | TEXT | ✓ | |
| `image_url` | TEXT | ✓ | |
| `parent_id` | UUID (FK→categories) | ✓ | For hierarchy |
| `event_type` | ENUM | ✓ | `school`, `wedding`, `dance`, etc. |
| `sort_order` | INTEGER | ✗ | Default: 0 |
| `is_active` | BOOLEAN | ✗ | Default: `true` |
| `is_deleted` | BOOLEAN | ✗ | Soft delete |

---

### `products`
| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| `id` | UUID (PK) | ✗ | |
| `vendor_id` | UUID (FK→vendors) | ✗ | |
| `category_id` | UUID (FK→categories) | ✓ | |
| `name` | TEXT | ✗ | |
| `slug` | TEXT | ✗ | Unique per vendor |
| `description` | TEXT | ✓ | Full description |
| `short_description` | TEXT | ✓ | Brief summary |
| `base_price` | DECIMAL(10,2) | ✗ | |
| `compare_at_price` | DECIMAL(10,2) | ✓ | Original/MRP price |
| `primary_image_url` | TEXT | ✓ | Main image |
| `image_urls` | TEXT[] | ✗ | All images array |
| `gender` | TEXT[] | ✗ | `['male','female','unisex']` |
| `age_group` | TEXT[] | ✗ | `['child','teen','adult']` |
| `theme` | TEXT[] | ✗ | |
| `tags` | TEXT[] | ✗ | Search tags |
| `track_inventory` | BOOLEAN | ✗ | Default: `true` |
| `total_stock` | INTEGER | ✗ | Sum of variant stocks |
| `low_stock_threshold` | INTEGER | ✗ | Default: 5 |
| `is_active` | BOOLEAN | ✗ | |
| `is_featured` | BOOLEAN | ✗ | |
| `is_deleted` | BOOLEAN | ✗ | Soft delete |
| `view_count` | INTEGER | ✗ | |
| `order_count` | INTEGER | ✗ | |
| `rating_average` | DECIMAL(3,2) | ✗ | Auto-updated by trigger |
| `rating_count` | INTEGER | ✗ | |

---

### `product_variants`
| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| `id` | UUID (PK) | ✗ | |
| `product_id` | UUID (FK→products) | ✗ | |
| `sku` | TEXT | ✓ | Unique stock-keeping unit |
| `name` | TEXT | ✓ | e.g., "Small - Red" |
| `size` | TEXT | ✓ | |
| `color` | TEXT | ✓ | |
| `style` | TEXT | ✓ | |
| `material` | TEXT | ✓ | |
| `price` | DECIMAL(10,2) | ✗ | Variant-specific price |
| `compare_at_price` | DECIMAL(10,2) | ✓ | |
| `stock_quantity` | INTEGER | ✗ | Default: 0 |
| `is_available` | BOOLEAN | ✗ | Auto-updated by trigger |
| `image_url` | TEXT | ✓ | |

---

### `orders`
| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| `id` | UUID (PK) | ✗ | |
| `order_number` | TEXT | ✗ | Auto-generated: `GLZ-YYYYMMDD-NNNNNN` |
| `customer_id` | UUID (FK→users) | ✗ | |
| `vendor_id` | UUID (FK→vendors) | ✗ | |
| `status` | ENUM | ✗ | See order status lifecycle |
| `total_amount` | DECIMAL(10,2) | ✗ | Final amount |
| `subtotal` | DECIMAL(10,2) | ✗ | Items total |
| `tax_amount` | DECIMAL(10,2) | ✗ | GST |
| `shipping_amount` | DECIMAL(10,2) | ✗ | |
| `discount_amount` | DECIMAL(10,2) | ✗ | |
| `commission_amount` | DECIMAL(10,2) | ✗ | Platform fee |
| `vendor_payable` | DECIMAL(10,2) | ✓ | Amount payable to vendor |
| `shipping_address` | JSONB | ✓ | Snapshot at order time |
| `tracking_number` | TEXT | ✓ | |
| `tracking_url` | TEXT | ✓ | |
| `courier_name` | TEXT | ✓ | |
| `customer_notes` | TEXT | ✓ | |
| `vendor_notes` | TEXT | ✓ | |
| `admin_notes` | TEXT | ✓ | |
| `payment_method_at_order_time` | TEXT | ✓ | |
| `settlement_id` | UUID | ✓ | Linked settlement |
| `settlement_status` | TEXT | ✓ | `unsettled`, `settled` |
| `created_at` | TIMESTAMPTZ | ✗ | |

---

### `order_items`
| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| `id` | UUID (PK) | ✗ | |
| `order_id` | UUID (FK→orders) | ✗ | |
| `product_id` | UUID (FK→products) | ✗ | |
| `variant_id` | UUID (FK→product_variants) | ✓ | |
| `product_name` | TEXT | ✗ | Snapshot |
| `variant_name` | TEXT | ✓ | Snapshot |
| `product_image_url` | TEXT | ✓ | Snapshot |
| `unit_price` | DECIMAL(10,2) | ✗ | |
| `original_price` | DECIMAL(10,2) | ✓ | MRP at time of order |
| `quantity` | INTEGER | ✗ | |
| `total_price` | DECIMAL(10,2) | ✗ | unit_price × quantity |
| `is_returned` | BOOLEAN | ✗ | Default: `false` |
| `return_reason` | TEXT | ✓ | |

---

### `payments`
| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| `id` | UUID (PK) | ✗ | |
| `order_id` | UUID (FK→orders) | ✗ | |
| `amount` | DECIMAL(10,2) | ✗ | |
| `status` | ENUM | ✗ | `pending`, `processing`, `completed`, `failed`, `refunded` |
| `gateway` | ENUM | ✗ | `razorpay`, `stripe`, `cash_on_delivery` |
| `gateway_payment_id` | TEXT | ✓ | |
| `gateway_order_id` | TEXT | ✓ | |
| `gateway_signature` | TEXT | ✓ | |
| `transaction_id` | TEXT | ✓ | |
| `paid_at` | TIMESTAMPTZ | ✓ | |

---

### `reviews`
| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| `id` | UUID (PK) | ✗ | |
| `product_id` | UUID (FK→products) | ✗ | |
| `order_id` | UUID (FK→orders) | ✓ | |
| `customer_id` | UUID (FK→users) | ✗ | |
| `rating` | INTEGER | ✗ | 1–5 |
| `title` | TEXT | ✓ | |
| `comment` | TEXT | ✓ | |
| `images` | TEXT[] | ✗ | |
| `vendor_response` | TEXT | ✓ | |
| `is_approved` | BOOLEAN | ✗ | Default: `true` |
| `is_verified_purchase` | BOOLEAN | ✗ | |

---

### `addresses`
| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| `id` | UUID (PK) | ✗ | |
| `user_id` | UUID (FK→users) | ✗ | |
| `type` | ENUM | ✗ | `home`, `work`, `other` |
| `full_name` | TEXT | ✗ | |
| `phone` | TEXT | ✗ | |
| `address_line1` | TEXT | ✗ | |
| `address_line2` | TEXT | ✓ | |
| `landmark` | TEXT | ✓ | |
| `city` | TEXT | ✗ | |
| `state` | TEXT | ✗ | |
| `pincode` | TEXT | ✗ | |
| `is_default` | BOOLEAN | ✗ | |

---

### `wishlists`
| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| `id` | UUID (PK) | ✗ | |
| `user_id` | UUID (FK→users) | ✗ | |
| `product_id` | UUID (FK→products) | ✗ | |
| `created_at` | TIMESTAMPTZ | ✗ | |

---

### `cart_items`
| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| `id` | UUID (PK) | ✗ | |
| `user_id` | UUID (FK→users) | ✗ | |
| `product_id` | UUID (FK→products) | ✗ | |
| `variant_id` | UUID (FK→product_variants) | ✓ | |
| `quantity` | INTEGER | ✗ | |
| `created_at` | TIMESTAMPTZ | ✗ | |

---

### `settlements`
| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| `id` | UUID (PK) | ✗ | |
| `vendor_id` | UUID (FK→vendors) | ✗ | |
| `settlement_period_start` | DATE | ✗ | |
| `settlement_period_end` | DATE | ✗ | |
| `total_orders` | INTEGER | ✗ | |
| `total_order_amount` | DECIMAL | ✗ | |
| `total_commission` | DECIMAL | ✗ | |
| `net_settlement_amount` | DECIMAL | ✗ | |
| `settlement_status` | TEXT | ✗ | `pending`, `completed` |
| `payment_method` | TEXT | ✓ | `bank_transfer`, `upi`, `neft`, etc. |
| `processed_by` | UUID (FK→users) | ✓ | Admin who processed |

---

### `audit_logs`
| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| `id` | UUID (PK) | ✗ | |
| `user_id` | UUID (FK→users) | ✓ | |
| `action` | TEXT | ✗ | `create`, `update`, `delete`, etc. |
| `resource_type` | TEXT | ✗ | `vendor`, `product`, `order`, etc. |
| `resource_id` | UUID | ✓ | |
| `changes` | JSONB | ✓ | `{ "field": { "from": old, "to": new } }` |
| `metadata` | JSONB | ✗ | |
| `created_at` | TIMESTAMPTZ | ✗ | |

---

## Entity Relationship Diagram

```mermaid
erDiagram
    users ||--o{ vendors : "owns"
    vendors ||--o{ vendor_members : "has"
    users ||--o{ vendor_members : "belongs to"
    vendors ||--o{ products : "sells"
    categories ||--o{ products : "categorizes"
    products ||--o{ product_variants : "has"
    users ||--o{ orders : "places"
    vendors ||--o{ orders : "fulfills"
    orders ||--o{ order_items : "contains"
    products ||--o{ order_items : "referenced in"
    orders ||--o{ payments : "paid via"
    users ||--o{ addresses : "has"
    users ||--o{ wishlists : "saves"
    products ||--o{ wishlists : "saved in"
    users ||--o{ reviews : "writes"
    products ||--o{ reviews : "reviewed"
    vendors ||--o{ settlements : "settled"
```

---

## Database Triggers

| Trigger | Table | Description |
|---------|-------|-------------|
| `update_*_updated_at` | All | Auto-updates `updated_at` on row update |
| `set_order_number_trigger` | `orders` | Auto-generates `order_number` (GLZ-YYYYMMDD-NNNNNN) |
| `update_stock_on_order_item` | `order_items` | Decrements stock when order item is created |
| `update_vendor_product_count` | `products` | Updates `vendors.total_products` |
| `update_product_rating_on_review` | `reviews` | Updates `products.rating_average` and `rating_count` |

## Row Level Security (RLS)

- **Vendors** can only see/modify their own products and orders
- **Customers** can only see/modify their own orders, addresses, and wishlists
- **Public data** (active products, categories) is readable by all
- **Admin** has full access via service role key
