-- Enable pg_trgm extension for fuzzy search if not already enabled
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- 1. Composite Partial Indexes for Active Products (Most common filter)
-- Optimizes "New Arrivals" and default listing
CREATE INDEX IF NOT EXISTS idx_products_active_created_at 
ON products (created_at DESC) 
WHERE is_active = true AND is_deleted = false;

-- Optimizes "Best Sellers" / Popularity
CREATE INDEX IF NOT EXISTS idx_products_active_order_count 
ON products (order_count DESC) 
WHERE is_active = true AND is_deleted = false;

-- Optimizes Category filtering
CREATE INDEX IF NOT EXISTS idx_products_active_category 
ON products (category_id) 
WHERE is_active = true AND is_deleted = false;

-- Optimizes Vendor filtering
CREATE INDEX IF NOT EXISTS idx_products_active_vendor 
ON products (vendor_id) 
WHERE is_active = true AND is_deleted = false;

-- Optimizes Price Sorting/Range
CREATE INDEX IF NOT EXISTS idx_products_active_price 
ON products (base_price) 
WHERE is_active = true AND is_deleted = false;

-- Optimizes "Most Viewed"
CREATE INDEX IF NOT EXISTS idx_products_active_view_count 
ON products (view_count DESC) 
WHERE is_active = true AND is_deleted = false;


-- 2. GIN Indexes for Search and Arrays
-- Fuzzy search on name
CREATE INDEX IF NOT EXISTS idx_products_name_trgm 
ON products USING gin (name gin_trgm_ops);

-- Array Overlaps for Gender
CREATE INDEX IF NOT EXISTS idx_products_gender 
ON products USING gin (gender);

-- Array Overlaps for Age Group
CREATE INDEX IF NOT EXISTS idx_products_age_group 
ON products USING gin (age_group);


-- 3. Slug Index (Likely exists, but ensure it)
CREATE INDEX IF NOT EXISTS idx_products_slug 
ON products (slug);

-- 4. Foreign Key Indexes (if not covered above, but usually covered by partials for active items)
-- Adding standard FK indexes for completeness in case of admin queries (non-active items)
CREATE INDEX IF NOT EXISTS idx_products_category_id ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_vendor_id ON products(vendor_id);
