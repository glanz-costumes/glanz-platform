-- Phase 15: Database Query Optimization - Add indexes for common query patterns
-- These indexes target the most frequently queried columns to speed up product listing,
-- variant lookups, category filtering, and order retrieval.

-- =============================================
-- Products table indexes
-- =============================================

-- Primary listing query: active non-deleted products sorted by creation date
CREATE INDEX IF NOT EXISTS idx_products_active_listing
ON products (is_active, is_deleted, created_at DESC)
WHERE is_active = true AND is_deleted = false;

-- Product lookup by slug (used on product detail page)
CREATE INDEX IF NOT EXISTS idx_products_slug_active
ON products (slug)
WHERE is_active = true AND is_deleted = false;

-- Category-based product filtering
CREATE INDEX IF NOT EXISTS idx_products_category_active
ON products (category_id, is_active, is_deleted, created_at DESC)
WHERE is_active = true AND is_deleted = false;

-- Vendor product listing
CREATE INDEX IF NOT EXISTS idx_products_vendor_active
ON products (vendor_id, is_active, is_deleted, created_at DESC)
WHERE is_active = true AND is_deleted = false;

-- Price-based sorting and filtering
CREATE INDEX IF NOT EXISTS idx_products_price
ON products (base_price)
WHERE is_active = true AND is_deleted = false;

-- =============================================
-- Product Variants table indexes
-- =============================================

-- Variant lookup by product (used on product detail page)
CREATE INDEX IF NOT EXISTS idx_variants_product
ON product_variants (product_id, price ASC)
WHERE is_deleted IS NOT TRUE;

-- =============================================
-- Categories table indexes
-- =============================================

-- Active categories listing
CREATE INDEX IF NOT EXISTS idx_categories_active
ON categories (is_active, name ASC)
WHERE is_active = true;

-- Category slug lookup
CREATE INDEX IF NOT EXISTS idx_categories_slug
ON categories (slug)
WHERE is_active = true;

-- =============================================
-- Orders table indexes
-- =============================================

-- Customer order listing (order history page)
CREATE INDEX IF NOT EXISTS idx_orders_customer
ON orders (customer_id, created_at DESC);

-- Order status filtering
CREATE INDEX IF NOT EXISTS idx_orders_status
ON orders (status, created_at DESC);

-- =============================================
-- Order Items table indexes
-- =============================================

-- Order items lookup
CREATE INDEX IF NOT EXISTS idx_order_items_order
ON order_items (order_id);

