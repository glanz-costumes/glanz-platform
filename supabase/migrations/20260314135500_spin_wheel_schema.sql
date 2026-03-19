-- =====================================================
-- Spin Wheel & Coupons Schema Update
-- =====================================================

-- 1. Insert Master Toggle into platform_settings
INSERT INTO public.platform_settings (setting_key, setting_value, setting_type, description)
VALUES (
    'spin_wheel_settings',
    '{
        "is_enabled": false,
        "trigger_rules": "home_page"
    }'::jsonb,
    'general',
    'Master settings for the Spin Wheel gamification feature'
) ON CONFLICT (setting_key) DO NOTHING;

-- 2. Create coupons table
CREATE TABLE IF NOT EXISTS public.coupons (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL DEFAULT 'Promo Coupon',
    discount_type TEXT NOT NULL CHECK (discount_type IN ('percentage', 'fixed_amount', 'free_shipping')),
    discount_value DECIMAL(10, 2) NOT NULL,
    
    -- Financial Bounds
    min_order_amount DECIMAL(10, 2) DEFAULT 0,
    max_discount_amount DECIMAL(10, 2),
    
    -- Applicability Limiters
    applicable_product_ids UUID[] DEFAULT '{}',
    applicable_category_ids UUID[] DEFAULT '{}',
    applicable_vendor_ids UUID[] DEFAULT '{}',
    
    -- Usage Limits
    max_uses_per_user INTEGER DEFAULT 1,
    total_max_uses INTEGER,
    usage_count INTEGER DEFAULT 0,
    
    -- Validity Windows
    starts_at TIMESTAMPTZ DEFAULT NOW(),
    expires_at TIMESTAMPTZ,
    is_active BOOLEAN DEFAULT true,

    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Forward compatibility: for environments where coupons table existed without name.
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'coupons' AND column_name = 'name'
    ) THEN
        ALTER TABLE public.coupons ADD COLUMN name TEXT NOT NULL DEFAULT 'Promo Coupon';
    END IF;
END $$;

-- Optional guardrails for coupon bounds.
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'coupons_discount_value_positive'
    ) THEN
        ALTER TABLE public.coupons
        ADD CONSTRAINT coupons_discount_value_positive CHECK (discount_value > 0);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'coupons_min_order_non_negative'
    ) THEN
        ALTER TABLE public.coupons
        ADD CONSTRAINT coupons_min_order_non_negative CHECK (min_order_amount >= 0);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'coupons_max_discount_non_negative'
    ) THEN
        ALTER TABLE public.coupons
        ADD CONSTRAINT coupons_max_discount_non_negative CHECK (
            max_discount_amount IS NULL OR max_discount_amount >= 0
        );
    END IF;
END $$;

-- RLS for coupons
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public can view active coupons" ON public.coupons FOR SELECT USING (is_active = true);
CREATE POLICY "Admins can manage all coupons" ON public.coupons FOR ALL USING (public.is_admin(auth.uid()));


-- 3. Create spin_wheel_campaigns table
CREATE TABLE IF NOT EXISTS public.spin_wheel_campaigns (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    start_date TIMESTAMPTZ,
    end_date TIMESTAMPTZ,
    is_active BOOLEAN DEFAULT true,
    max_spins_per_user_per_day INTEGER DEFAULT 1,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS for campaigns
ALTER TABLE public.spin_wheel_campaigns ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public can view active campaigns" ON public.spin_wheel_campaigns FOR SELECT USING (is_active = true);
CREATE POLICY "Admins can manage campaigns" ON public.spin_wheel_campaigns FOR ALL USING (public.is_admin(auth.uid()));


-- 4. Create spin_wheel_slices table
CREATE TABLE IF NOT EXISTS public.spin_wheel_slices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    campaign_id UUID NOT NULL REFERENCES public.spin_wheel_campaigns(id) ON DELETE CASCADE,
    label TEXT NOT NULL,
    color TEXT NOT NULL,
    probability DECIMAL(5, 2) NOT NULL CHECK (probability >= 0 AND probability <= 100),
    result_type TEXT NOT NULL CHECK (result_type IN ('coupon', 'no_win')),
    coupon_id UUID REFERENCES public.coupons(id) ON DELETE SET NULL,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS for slices
ALTER TABLE public.spin_wheel_slices ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public can view active campaign slices" ON public.spin_wheel_slices FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.spin_wheel_campaigns c WHERE c.id = campaign_id AND c.is_active = true)
);
CREATE POLICY "Admins can manage slices" ON public.spin_wheel_slices FOR ALL USING (public.is_admin(auth.uid()));


-- 5. Create user_spins_log table
CREATE TABLE IF NOT EXISTS public.user_spins_log (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    campaign_id UUID NOT NULL REFERENCES public.spin_wheel_campaigns(id) ON DELETE CASCADE,
    slice_id UUID NOT NULL REFERENCES public.spin_wheel_slices(id) ON DELETE CASCADE,
    won_coupon_code TEXT,
    is_used BOOLEAN DEFAULT false,
    spin_day DATE NOT NULL DEFAULT CURRENT_DATE,
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Unique constraint to prevent race condition abuse!
-- Use a dedicated DATE column for index compatibility across Postgres setups.
UPDATE public.user_spins_log
SET spin_day = (created_at AT TIME ZONE 'UTC')::date
WHERE spin_day IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_user_spins_log_unique_daily
ON public.user_spins_log(user_id, campaign_id, spin_day);

-- RLS for user logs (Edge Function inserts securely under service_role)
ALTER TABLE public.user_spins_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their own spin logs" ON public.user_spins_log FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Admins can view all spin logs" ON public.user_spins_log FOR ALL USING (public.is_admin(auth.uid()));


-- =====================================================
-- Triggers and Indexes
-- =====================================================

-- Updated At Triggers using existing platform function
CREATE TRIGGER update_coupons_updated_at BEFORE UPDATE ON public.coupons FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_spin_wheel_campaigns_updated_at BEFORE UPDATE ON public.spin_wheel_campaigns FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_spin_wheel_slices_updated_at BEFORE UPDATE ON public.spin_wheel_slices FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Indexes for performance
CREATE INDEX idx_coupons_code ON public.coupons(code);
CREATE INDEX idx_coupons_active ON public.coupons(is_active);
CREATE INDEX IF NOT EXISTS idx_coupons_expires_at ON public.coupons(expires_at);
CREATE INDEX idx_slices_campaign ON public.spin_wheel_slices(campaign_id);
