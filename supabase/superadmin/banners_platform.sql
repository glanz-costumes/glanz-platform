-- =====================================================
-- Platform Banners - Admin Managed
-- =====================================================
-- This migration creates platform banners table
-- managed by Super Admin for homepage display
-- =====================================================

-- Create banner_link_type enum if not exists
DO $$ BEGIN
    CREATE TYPE banner_link_type AS ENUM ('category', 'product', 'vendor', 'external', 'none');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- =====================================================
-- PLATFORM BANNERS (Admin-managed, displayed on homepage)
-- =====================================================
CREATE TABLE IF NOT EXISTS public.banners (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Content
    title TEXT NOT NULL,
    subtitle TEXT,
    image_url TEXT NOT NULL,
    mobile_image_url TEXT,  -- Optional mobile-specific image
    
    -- Link configuration
    link_type banner_link_type DEFAULT 'none',
    link_url TEXT,            -- For external links
    category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
    product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
    vendor_id UUID REFERENCES public.vendors(id) ON DELETE SET NULL,
    
    -- Button configuration
    button_text TEXT DEFAULT 'Shop Now',
    
    -- Display settings
    position INTEGER DEFAULT 0,  -- Sort order
    is_active BOOLEAN DEFAULT true,
    
    -- Scheduling
    starts_at TIMESTAMPTZ,       -- NULL means immediately
    ends_at TIMESTAMPTZ,         -- NULL means no end date
    
    -- Metadata
    created_by UUID REFERENCES public.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for platform banners
CREATE INDEX IF NOT EXISTS idx_banners_is_active ON public.banners(is_active);
CREATE INDEX IF NOT EXISTS idx_banners_position ON public.banners(position);
CREATE INDEX IF NOT EXISTS idx_banners_dates ON public.banners(starts_at, ends_at);

-- =====================================================
-- TRIGGERS
-- =====================================================

-- Updated at trigger for banners
DROP TRIGGER IF EXISTS update_banners_updated_at ON public.banners;
CREATE TRIGGER update_banners_updated_at BEFORE UPDATE ON public.banners
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- ROW LEVEL SECURITY
-- =====================================================

-- Enable RLS on banners table
ALTER TABLE public.banners ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- RLS POLICIES FOR PLATFORM BANNERS
-- =====================================================

-- Admins can manage all platform banners
DROP POLICY IF EXISTS "Admins can manage platform banners" ON public.banners;
CREATE POLICY "Admins can manage platform banners"
ON public.banners
FOR ALL
USING (
    EXISTS (
        SELECT 1 FROM public.users
        WHERE id = auth.uid() AND role = 'admin'
    )
);

-- Anyone can view active platform banners (for customer website)
DROP POLICY IF EXISTS "Anyone can view active platform banners" ON public.banners;
CREATE POLICY "Anyone can view active platform banners"
ON public.banners
FOR SELECT
USING (
    is_active = true
    AND (starts_at IS NULL OR starts_at <= NOW())
    AND (ends_at IS NULL OR ends_at > NOW())
);

-- =====================================================
-- STORAGE BUCKET FOR BANNERS
-- =====================================================
-- Note: Run this in Supabase dashboard SQL editor or via API:
-- INSERT INTO storage.buckets (id, name, public) 
-- VALUES ('banners', 'banners', true)
-- ON CONFLICT (id) DO NOTHING;

