-- =====================================================
-- Add soft delete support for product colors and images
-- =====================================================

-- 1. Add columns to product_colors
ALTER TABLE public.product_colors
ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

-- 2. Add columns to product_color_images
ALTER TABLE public.product_color_images
ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

-- 3. Create indexes
CREATE INDEX IF NOT EXISTS idx_product_colors_is_deleted ON public.product_colors(is_deleted);
CREATE INDEX IF NOT EXISTS idx_product_color_images_is_deleted ON public.product_color_images(is_deleted);

-- 4. Update the cascade function to include colors and images
CREATE OR REPLACE FUNCTION public.cascade_product_soft_delete()
RETURNS TRIGGER AS $$
BEGIN
    -- When product is soft deleted, soft delete all its children
    IF NEW.is_deleted = true AND OLD.is_deleted = false THEN
        -- Soft delete variants
        UPDATE public.product_variants
        SET is_deleted = true
        WHERE product_id = NEW.id;

        -- Soft delete colors
        UPDATE public.product_colors
        SET is_deleted = true,
            deleted_at = NOW()
        WHERE product_id = NEW.id;

        -- Soft delete images (via color_id)
        UPDATE public.product_color_images
        SET is_deleted = true,
            deleted_at = NOW()
        WHERE color_id IN (SELECT id FROM public.product_colors WHERE product_id = NEW.id);
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;
