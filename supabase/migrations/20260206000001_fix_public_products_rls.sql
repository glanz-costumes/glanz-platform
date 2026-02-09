-- Fix Public RLS Policies for Products and Variants
-- Date: 2026-02-06
-- Ensure public can only see non-deleted active products

-- 1. Fix Products Public Policy
DROP POLICY IF EXISTS "Public can view active products" ON public.products;

CREATE POLICY "Public can view active products"
ON public.products FOR SELECT
USING (
    is_active = true 
    AND is_deleted = false
);

-- 2. Fix Product Variants Public Policy
DROP POLICY IF EXISTS "Public can view active product variants" ON public.product_variants;

CREATE POLICY "Public can view active product variants"
ON public.product_variants FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.products
        WHERE products.id = product_variants.product_id
        AND products.is_active = true
        AND products.is_deleted = false
    )
    AND (product_variants.is_deleted = false OR product_variants.is_deleted IS NULL)
);
