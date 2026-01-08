-- =====================================================
-- Add product_ids array support to vendor_banners
-- =====================================================
-- This migration adds support for multiple products per banner
-- while maintaining backward compatibility with product_id
-- =====================================================

-- Add product_ids column as UUID array
ALTER TABLE public.vendor_banners
ADD COLUMN IF NOT EXISTS product_ids UUID[] DEFAULT NULL;

-- Migrate existing product_id values to product_ids array
UPDATE public.vendor_banners
SET product_ids = ARRAY[product_id]
WHERE product_id IS NOT NULL AND (product_ids IS NULL OR array_length(product_ids, 1) IS NULL);

-- Create index for array operations
CREATE INDEX IF NOT EXISTS idx_vendor_banners_product_ids ON public.vendor_banners USING GIN (product_ids);

-- Add comment
COMMENT ON COLUMN public.vendor_banners.product_ids IS 'Array of product IDs that this banner links to. Used when link_type is "product".';

