-- =====================================================
-- Vendor Banners - Vendor Managed
-- =====================================================
-- This migration creates vendor banners table
-- managed by vendors for their store pages
-- =====================================================

-- Create banner_link_type enum if not exists
DO $$ BEGIN
    CREATE TYPE banner_link_type AS ENUM ('category', 'product', 'vendor', 'external', 'none');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- =====================================================
-- VENDOR BANNERS (Vendor-managed, displayed on store page)
-- =====================================================
CREATE TABLE IF NOT EXISTS public.vendor_banners (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    vendor_id UUID NOT NULL REFERENCES public.vendors(id) ON DELETE CASCADE,
    
    -- Content
    title TEXT NOT NULL,
    subtitle TEXT,
    image_url TEXT NOT NULL,
    mobile_image_url TEXT,
    
    -- Link configuration (can only link to own products/categories)
    link_type banner_link_type DEFAULT 'none',
    product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
    category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
    -- Note: No link_url for vendors - they cannot link externally
    
    -- Button configuration
    button_text TEXT DEFAULT 'Shop Now',
    
    -- Display settings
    position INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    
    -- Scheduling
    starts_at TIMESTAMPTZ,
    ends_at TIMESTAMPTZ,
    
    -- Metadata
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for vendor banners
CREATE INDEX IF NOT EXISTS idx_vendor_banners_vendor_id ON public.vendor_banners(vendor_id);
CREATE INDEX IF NOT EXISTS idx_vendor_banners_is_active ON public.vendor_banners(is_active);
CREATE INDEX IF NOT EXISTS idx_vendor_banners_position ON public.vendor_banners(position);

-- =====================================================
-- TRIGGERS
-- =====================================================

-- Updated at trigger for vendor_banners
DROP TRIGGER IF EXISTS update_vendor_banners_updated_at ON public.vendor_banners;
CREATE TRIGGER update_vendor_banners_updated_at BEFORE UPDATE ON public.vendor_banners
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- ROW LEVEL SECURITY
-- =====================================================

-- Enable RLS on vendor_banners table
ALTER TABLE public.vendor_banners ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- RLS POLICIES FOR VENDOR BANNERS
-- =====================================================

-- Vendors can manage their own banners
DROP POLICY IF EXISTS "Vendors can manage own banners" ON public.vendor_banners;
CREATE POLICY "Vendors can manage own banners"
ON public.vendor_banners
FOR ALL
USING (
    vendor_id IN (
        SELECT vm.vendor_id FROM public.vendor_members vm
        WHERE vm.user_id = auth.uid()
    )
);

-- Admins can view all vendor banners
DROP POLICY IF EXISTS "Admins can view all vendor banners" ON public.vendor_banners;
CREATE POLICY "Admins can view all vendor banners"
ON public.vendor_banners
FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.users
        WHERE id = auth.uid() AND role = 'admin'
    )
);

-- Anyone can view active vendor banners (for customer website - store pages)
DROP POLICY IF EXISTS "Anyone can view active vendor banners" ON public.vendor_banners;
CREATE POLICY "Anyone can view active vendor banners"
ON public.vendor_banners
FOR SELECT
USING (
    is_active = true
    AND (starts_at IS NULL OR starts_at <= NOW())
    AND (ends_at IS NULL OR ends_at > NOW())
);

