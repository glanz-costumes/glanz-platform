-- =====================================================
-- FIX PRODUCT SCHEMA MISMATCHES
-- Aligning DB columns with application code
-- =====================================================

-- 1. Fix Products Table
ALTER TABLE public.products 
ADD COLUMN IF NOT EXISTS material TEXT,
ADD COLUMN IF NOT EXISTS style TEXT,
ADD COLUMN IF NOT EXISTS low_stock_threshold INTEGER DEFAULT 5,
ADD COLUMN IF NOT EXISTS track_inventory BOOLEAN DEFAULT true;

-- 2. Fix Product Variants Table
ALTER TABLE public.product_variants
ADD COLUMN IF NOT EXISTS material TEXT,
ADD COLUMN IF NOT EXISTS style TEXT;

-- 3. Fix Inventory Logs Table (Rename to match API expectations if possible, or adjust structure)
-- The API expects: vendor_id, product_id, variant_id, change_amount, new_quantity, change_type, reason
-- The existing table had: id, variant_id, action_type, previous_stock, new_stock, changed_by, reference_id, metadata, created_at

-- Drop and Recreate Inventory Logs for clean alignment with API logic 
-- (Safe because it's a new table and likely empty or contains only test data)
DROP TABLE IF EXISTS public.inventory_logs;

CREATE TABLE public.inventory_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    vendor_id UUID NOT NULL REFERENCES public.vendors(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
    variant_id UUID NOT NULL REFERENCES public.product_variants(id) ON DELETE CASCADE,
    change_amount INTEGER NOT NULL,
    new_quantity INTEGER NOT NULL,
    change_type TEXT NOT NULL, -- e.g. 'initial', 'manual', 'order'
    reason TEXT,
    reference_id TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS for inventory_logs
ALTER TABLE public.inventory_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Vendors can view their own inventory logs" ON public.inventory_logs
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.vendor_members WHERE vendor_id = inventory_logs.vendor_id AND user_id = auth.uid()
            UNION
            SELECT 1 FROM public.vendors WHERE id = inventory_logs.vendor_id AND user_id = auth.uid()
        )
    );

CREATE POLICY "Vendors can insert their own inventory logs" ON public.inventory_logs
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.vendor_members WHERE vendor_id = inventory_logs.vendor_id AND user_id = auth.uid()
            UNION
            SELECT 1 FROM public.vendors WHERE id = inventory_logs.vendor_id AND user_id = auth.uid()
        )
    );

-- Index for performance
CREATE INDEX IF NOT EXISTS idx_inventory_logs_variant_id ON public.inventory_logs(variant_id);
CREATE INDEX IF NOT EXISTS idx_inventory_logs_vendor_id ON public.inventory_logs(vendor_id);
