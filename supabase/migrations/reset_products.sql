-- =====================================================
-- GLANZ – PRODUCT RESET SCRIPT
-- WARNING: This will delete ALL products and variants!
-- =====================================================

BEGIN;

-- 1. Delete products (Cascade will handle variants, colors, sizes, and images if FKs are correct)
-- We use a explicit order just to be safe and clear everything
DELETE FROM public.inventory_logs;
DELETE FROM public.product_color_images;
DELETE FROM public.product_variants;
DELETE FROM public.product_colors;
DELETE FROM public.product_sizes;
DELETE FROM public.products;

-- 2. Optional: Reset product-related metrics in vendors (if applicable)
UPDATE public.vendors
SET total_products = 0;

COMMIT;

-- Verification
SELECT count(*) as product_count FROM public.products;
SELECT count(*) as variant_count FROM public.product_variants;
