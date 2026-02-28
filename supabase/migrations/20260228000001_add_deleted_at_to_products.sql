-- =====================================================
-- Add deleted_at column and fix RLS for soft delete
-- =====================================================
-- Adds deleted_at TIMESTAMPTZ column to products table
-- Updates RLS policies to allow vendors to manage their deleted items
-- =====================================================

-- Add deleted_at column if it does not exist
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

-- Update Products RLS to allow vendors to see their own deleted products 
-- (They need this to perform the update and see/manage the trash)
DROP POLICY IF EXISTS "Vendors can view own products" ON public.products;
CREATE POLICY "Vendors can view own products"
ON public.products FOR SELECT
USING (
    public.user_has_vendor_access(auth.uid(), vendor_id)
);

DROP POLICY IF EXISTS "Vendors can manage own products" ON public.products;
CREATE POLICY "Vendors can manage own products"
ON public.products FOR ALL
USING (
    public.user_has_vendor_access(auth.uid(), vendor_id)
)
WITH CHECK (
    public.user_has_vendor_access(auth.uid(), vendor_id)
);

-- Update Product Variants RLS to allow vendors to manage variants of deleted products
DROP POLICY IF EXISTS "Vendors can manage own product variants" ON public.product_variants;
CREATE POLICY "Vendors can manage own product variants"
ON public.product_variants FOR ALL
USING (
    EXISTS (
        SELECT 1 FROM public.products
        WHERE products.id = product_variants.product_id
        AND public.user_has_vendor_access(auth.uid(), products.vendor_id)
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.products
        WHERE products.id = product_variants.product_id
        AND public.user_has_vendor_access(auth.uid(), products.vendor_id)
    )
);
