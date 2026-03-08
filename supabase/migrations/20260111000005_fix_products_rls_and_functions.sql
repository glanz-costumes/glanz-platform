-- Fix Products RLS Policies and Helper Functions
-- Migration: 20260105000002_fix_products_rls_and_functions.sql
-- 
-- Issues Fixed:
-- 1. get_user_vendor_id function doesn't check vendor_members
-- 2. Products RLS policy doesn't exclude deleted products
-- 3. Better vendor access checking

-- =====================================================
-- FIX HELPER FUNCTIONS
-- =====================================================

-- Fix get_user_vendor_id to check both owner and members
CREATE OR REPLACE FUNCTION public.get_user_vendor_id(user_id UUID)
RETURNS UUID AS $$
DECLARE
    vendor_id_result UUID;
BEGIN
    -- First check if user is a vendor owner
    SELECT id INTO vendor_id_result
    FROM public.vendors
    WHERE vendors.user_id = get_user_vendor_id.user_id
    LIMIT 1;
    
    -- If not found, check vendor_members
    IF vendor_id_result IS NULL THEN
        SELECT vendor_id INTO vendor_id_result
        FROM public.vendor_members
        WHERE vendor_members.user_id = get_user_vendor_id.user_id
        LIMIT 1;
    END IF;
    
    RETURN vendor_id_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- FIX PRODUCTS RLS POLICIES
-- =====================================================

-- Drop existing policy
DROP POLICY IF EXISTS "Vendors can view own products" ON public.products;

-- Recreate with is_deleted filter
CREATE POLICY "Vendors can view own products"
ON public.products FOR SELECT
USING (
    public.user_has_vendor_access(auth.uid(), vendor_id)
    AND is_deleted = false
);

-- Drop and recreate manage policy to ensure it excludes deleted
DROP POLICY IF EXISTS "Vendors can manage own products" ON public.products;

CREATE POLICY "Vendors can manage own products"
ON public.products FOR ALL
USING (
    public.user_has_vendor_access(auth.uid(), vendor_id)
    AND is_deleted = false
)
WITH CHECK (
    public.user_has_vendor_access(auth.uid(), vendor_id)
);

-- =====================================================
-- FIX PRODUCT VARIANTS RLS POLICIES
-- =====================================================

-- Drop existing variant policies
DROP POLICY IF EXISTS "Vendors can manage own product variants" ON public.product_variants;

-- Recreate with is_deleted filter for products
CREATE POLICY "Vendors can manage own product variants"
ON public.product_variants FOR ALL
USING (
    EXISTS (
        SELECT 1 FROM public.products
        WHERE products.id = product_variants.product_id
        AND public.user_has_vendor_access(auth.uid(), products.vendor_id)
        AND products.is_deleted = false
    )
    AND (product_variants.is_deleted = false OR product_variants.is_deleted IS NULL)
)
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.products
        WHERE products.id = product_variants.product_id
        AND public.user_has_vendor_access(auth.uid(), products.vendor_id)
        AND products.is_deleted = false
    )
);

