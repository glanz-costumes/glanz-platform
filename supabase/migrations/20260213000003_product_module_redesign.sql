-- =====================================================
-- GLANZ – FINAL PRODUCT MODULE ARCHITECTURE MIGRATION
-- Fashion-Only | Color + Size Model | Split Listing | Inventory Control
-- =====================================================

-- 1. Create Custom Types
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'stock_action_type') THEN
        CREATE TYPE public.stock_action_type AS ENUM (
            'create', 
            'increase', 
            'decrease', 
            'manual_update', 
            'order_deduction', 
            'return_addition'
        );
    END IF;
END $$;

-- 2. Enhance Products Table
ALTER TABLE public.products 
ADD COLUMN IF NOT EXISTS listing_mode TEXT DEFAULT 'single' CHECK (listing_mode IN ('single', 'split_by_color')),
ADD COLUMN IF NOT EXISTS size_chart_columns JSONB,
ADD COLUMN IF NOT EXISTS size_chart_table JSONB,
ADD COLUMN IF NOT EXISTS size_chart_guidelines TEXT;

-- 3. Create ProductColors Table
CREATE TABLE IF NOT EXISTS public.product_colors (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
    color_name TEXT NOT NULL,
    color_slug TEXT NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(product_id, color_slug)
);

CREATE INDEX IF NOT EXISTS idx_product_colors_product_id ON public.product_colors(product_id);

-- 4. Create ProductColorImages Table (Visual Layer)
CREATE TABLE IF NOT EXISTS public.product_color_images (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    color_id UUID NOT NULL REFERENCES public.product_colors(id) ON DELETE CASCADE,
    image_url TEXT NOT NULL,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_product_color_images_color_id ON public.product_color_images(color_id);

-- 5. Create ProductSizes Table
CREATE TABLE IF NOT EXISTS public.product_sizes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
    size_name TEXT NOT NULL,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(product_id, size_name)
);

CREATE INDEX IF NOT EXISTS idx_product_sizes_product_id ON public.product_sizes(product_id);

-- 6. Enhance Product Variants Table
ALTER TABLE public.product_variants
ADD COLUMN IF NOT EXISTS color_id UUID REFERENCES public.product_colors(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS size_id UUID REFERENCES public.product_sizes(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS price_override DECIMAL(10, 2),
ADD COLUMN IF NOT EXISTS low_stock_threshold INTEGER;

CREATE INDEX IF NOT EXISTS idx_product_variants_color_id ON public.product_variants(color_id);
CREATE INDEX IF NOT EXISTS idx_product_variants_size_id ON public.product_variants(size_id);

-- 7. Create InventoryLog Table
CREATE TABLE IF NOT EXISTS public.inventory_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    variant_id UUID NOT NULL REFERENCES public.product_variants(id) ON DELETE CASCADE,
    action_type stock_action_type NOT NULL,
    previous_stock INTEGER NOT NULL,
    new_stock INTEGER NOT NULL,
    changed_by UUID REFERENCES public.users(id),
    reference_id TEXT, -- order_id or manual reason
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_inventory_logs_variant_id ON public.inventory_logs(variant_id);

-- 8. Data Migration (Initial Normalization)
-- Extract Existing Colors
INSERT INTO public.product_colors (product_id, color_name, color_slug)
SELECT DISTINCT product_id, color, LOWER(REGEXP_REPLACE(color, '[^a-zA-Z0-9]+', '-', 'g'))
FROM public.product_variants
WHERE color IS NOT NULL
ON CONFLICT (product_id, color_slug) DO NOTHING;

-- Extract Existing Sizes
INSERT INTO public.product_sizes (product_id, size_name)
SELECT DISTINCT product_id, size
FROM public.product_variants
WHERE size IS NOT NULL
ON CONFLICT (product_id, size_name) DO NOTHING;

-- Map Variants to new ID-based structure
UPDATE public.product_variants v
SET 
  color_id = c.id,
  size_id = s.id
FROM public.product_colors c, public.product_sizes s
WHERE v.product_id = c.product_id 
  AND v.color = c.color_name
  AND v.product_id = s.product_id
  AND v.size = s.size_name;

-- Migrate Existing Images to Color Layer
-- (Taking the first non-null variant image for the color)
INSERT INTO public.product_color_images (color_id, image_url, sort_order)
SELECT DISTINCT ON (color_id) color_id, image_url, 0
FROM public.product_variants
WHERE color_id IS NOT NULL AND image_url IS NOT NULL
ON CONFLICT DO NOTHING;

-- 9. Triggers for Automatic Vertical Stock Sync
CREATE OR REPLACE FUNCTION public.sync_product_total_stock()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE public.products
    SET total_stock = (
        SELECT COALESCE(SUM(stock_quantity), 0)
        FROM public.product_variants
        WHERE product_id = NEW.product_id
    )
    WHERE id = NEW.product_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_sync_product_total_stock
AFTER INSERT OR UPDATE OF stock_quantity OR DELETE
ON public.product_variants
FOR EACH ROW
EXECUTE FUNCTION public.sync_product_total_stock();

-- 10. Enable RLS for new tables
ALTER TABLE public.product_colors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_color_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_sizes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_logs ENABLE ROW LEVEL SECURITY;

-- Policies (Assuming similar pattern to products)
CREATE POLICY "Public Colors are viewable by everyone" ON public.product_colors
    FOR SELECT USING (true);

CREATE POLICY "Vendors can manage their own product colors" ON public.product_colors
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.products p
            WHERE p.id = product_id AND p.vendor_id IN (
                SELECT vendor_id FROM public.vendor_members WHERE user_id = auth.uid()
                UNION
                SELECT id FROM public.vendors WHERE user_id = auth.uid()
            )
        )
    );

CREATE POLICY "Public Color Images are viewable by everyone" ON public.product_color_images
    FOR SELECT USING (true);

CREATE POLICY "Vendors can manage their own product color images" ON public.product_color_images
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.product_colors c
            JOIN public.products p ON p.id = c.product_id
            WHERE c.id = color_id AND p.vendor_id IN (
                SELECT vendor_id FROM public.vendor_members WHERE user_id = auth.uid()
                UNION
                SELECT id FROM public.vendors WHERE user_id = auth.uid()
            )
        )
    );

CREATE POLICY "Public Sizes are viewable by everyone" ON public.product_sizes
    FOR SELECT USING (true);

CREATE POLICY "Vendors can manage their own product sizes" ON public.product_sizes
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.products p
            WHERE p.id = product_id AND p.vendor_id IN (
                SELECT vendor_id FROM public.vendor_members WHERE user_id = auth.uid()
                UNION
                SELECT id FROM public.vendors WHERE user_id = auth.uid()
            )
        )
    );

CREATE POLICY "Vendors can view their own inventory logs" ON public.inventory_logs
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.product_variants v
            JOIN public.products p ON p.id = v.product_id
            WHERE v.id = variant_id AND p.vendor_id IN (
                SELECT vendor_id FROM public.vendor_members WHERE user_id = auth.uid()
                UNION
                SELECT id FROM public.vendors WHERE user_id = auth.uid()
            )
        )
    );
