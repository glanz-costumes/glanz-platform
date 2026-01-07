-- =====================================================
-- Add soft delete support for products and variants
-- =====================================================
-- Adds is_deleted column for soft deleting products and variants
-- When a product is soft deleted, all its variants are also soft deleted
-- =====================================================

-- Add is_deleted column to products table
ALTER TABLE public.products
ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN DEFAULT false;

-- Add is_deleted column to product_variants table
ALTER TABLE public.product_variants
ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN DEFAULT false;

-- Create index for efficient filtering of non-deleted products
CREATE INDEX IF NOT EXISTS idx_products_is_deleted ON public.products(is_deleted);

-- Create index for efficient filtering of non-deleted variants
CREATE INDEX IF NOT EXISTS idx_product_variants_is_deleted ON public.product_variants(is_deleted);

-- Update the vendor metrics function to exclude deleted products
CREATE OR REPLACE FUNCTION update_vendor_metrics()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        -- Update product count
        UPDATE public.vendors
        SET total_products = (
            SELECT COUNT(*) FROM public.products 
            WHERE vendor_id = NEW.vendor_id AND is_active = true AND is_deleted = false
        )
        WHERE id = NEW.vendor_id;
    ELSIF TG_OP = 'UPDATE' THEN
        -- Update product count if active status or deleted status changed
        IF OLD.is_active IS DISTINCT FROM NEW.is_active OR OLD.is_deleted IS DISTINCT FROM NEW.is_deleted THEN
            UPDATE public.vendors
            SET total_products = (
                SELECT COUNT(*) FROM public.products 
                WHERE vendor_id = NEW.vendor_id AND is_active = true AND is_deleted = false
            )
            WHERE id = NEW.vendor_id;
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to cascade soft delete to variants when product is soft deleted
CREATE OR REPLACE FUNCTION cascade_product_soft_delete()
RETURNS TRIGGER AS $$
BEGIN
    -- When product is soft deleted, soft delete all its variants
    IF NEW.is_deleted = true AND OLD.is_deleted = false THEN
        UPDATE public.product_variants
        SET is_deleted = true
        WHERE product_id = NEW.id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop existing trigger if exists, then create
DROP TRIGGER IF EXISTS cascade_product_soft_delete_trigger ON public.products;

-- Trigger to cascade soft delete to variants
CREATE TRIGGER cascade_product_soft_delete_trigger
AFTER UPDATE ON public.products
FOR EACH ROW
WHEN (NEW.is_deleted = true AND OLD.is_deleted = false)
EXECUTE FUNCTION cascade_product_soft_delete();
