-- =====================================================
-- Platform Settings Migration
-- =====================================================
-- Creates platform_settings table for managing:
-- - Commission rates (by plan and payment method)
-- - Tax configuration (GST rates, tax rules)
-- - Subscription plan configurations
-- - Email configuration
-- =====================================================

-- Create platform_settings table
CREATE TABLE IF NOT EXISTS public.platform_settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Setting category/type
    setting_key TEXT UNIQUE NOT NULL,
    setting_value JSONB NOT NULL,
    setting_type TEXT NOT NULL CHECK (setting_type IN ('commission', 'tax', 'subscription', 'email', 'general')),
    
    -- Metadata
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    updated_by UUID REFERENCES public.users(id),
    
    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_platform_settings_key ON public.platform_settings(setting_key);
CREATE INDEX IF NOT EXISTS idx_platform_settings_type ON public.platform_settings(setting_type);
CREATE INDEX IF NOT EXISTS idx_platform_settings_active ON public.platform_settings(is_active) WHERE is_active = true;

-- Add comments
COMMENT ON TABLE public.platform_settings IS 'Platform-wide configuration settings for commission, tax, subscription plans, and email';
COMMENT ON COLUMN public.platform_settings.setting_key IS 'Unique key identifier for the setting (e.g., commission_matrix, gst_rates, subscription_free)';
COMMENT ON COLUMN public.platform_settings.setting_value IS 'JSONB value containing the actual configuration data';
COMMENT ON COLUMN public.platform_settings.setting_type IS 'Category of setting: commission, tax, subscription, email, general';

-- =====================================================
-- Insert Default Commission Matrix
-- =====================================================
-- Commission rates by subscription plan and payment method
INSERT INTO public.platform_settings (setting_key, setting_value, setting_type, description)
VALUES (
    'commission_matrix',
    '{
        "free": {
            "upi": 10.00,
            "razorpay": 10.00,
            "stripe": 10.00,
            "paytm": 10.00,
            "phonepe": 10.00,
            "googlepay": 10.00,
            "bank": 10.00,
            "bank_transfer": 10.00,
            "neft": 10.00,
            "rtgs": 10.00,
            "imps": 10.00,
            "cod": 10.00,
            "cash_on_delivery": 10.00,
            "cash": 10.00
        },
        "base": {
            "upi": 7.00,
            "razorpay": 7.00,
            "stripe": 7.00,
            "paytm": 7.00,
            "phonepe": 7.00,
            "googlepay": 7.00,
            "bank": 7.00,
            "bank_transfer": 7.00,
            "neft": 7.00,
            "rtgs": 7.00,
            "imps": 7.00,
            "cod": 7.00,
            "cash_on_delivery": 7.00,
            "cash": 7.00
        },
        "growth": {
            "upi": 5.00,
            "razorpay": 5.00,
            "stripe": 5.00,
            "paytm": 5.00,
            "phonepe": 5.00,
            "googlepay": 5.00,
            "bank": 0.00,
            "bank_transfer": 0.00,
            "neft": 0.00,
            "rtgs": 0.00,
            "imps": 0.00,
            "cod": 0.00,
            "cash_on_delivery": 0.00,
            "cash": 0.00
        }
    }'::jsonb,
    'commission',
    'Commission rates matrix by subscription plan and payment method (percentage)'
) ON CONFLICT (setting_key) DO NOTHING;

-- =====================================================
-- Insert Default Tax Configuration
-- =====================================================
-- GST rates and tax rules
INSERT INTO public.platform_settings (setting_key, setting_value, setting_type, description)
VALUES (
    'tax_configuration',
    '{
        "gst_enabled": true,
        "default_gst_rate": 18.0,
        "gst_rates": {
            "0": "Exempt (0%)",
            "5": "Reduced (5%)",
            "12": "Standard (12%)",
            "18": "Standard (18%)",
            "28": "High (28%)"
        },
        "tax_calculation_method": "inclusive",
        "vendor_tax_rules": {
            "apply_gst": true,
            "gst_on_commission": false,
            "gst_on_shipping": true
        }
    }'::jsonb,
    'tax',
    'Tax configuration including GST rates and vendor tax rules'
) ON CONFLICT (setting_key) DO NOTHING;

-- =====================================================
-- Insert Default Subscription Plan Configurations
-- =====================================================
-- Free Plan
INSERT INTO public.platform_settings (setting_key, setting_value, setting_type, description)
VALUES (
    'subscription_free',
    '{
        "name": "Free",
        "display_name": "Free Plan",
        "price_monthly": 0,
        "price_yearly": 0,
        "features": {
            "max_products": 50,
            "max_staff_members": 1,
            "analytics": false,
            "priority_support": false,
            "api_access": false,
            "custom_domain": false
        },
        "commission_rates": {
            "default": 10.0
        },
        "is_active": true
    }'::jsonb,
    'subscription',
    'Free subscription plan configuration'
) ON CONFLICT (setting_key) DO NOTHING;

-- Base Plan
INSERT INTO public.platform_settings (setting_key, setting_value, setting_type, description)
VALUES (
    'subscription_base',
    '{
        "name": "Base",
        "display_name": "Base Plan",
        "price_monthly": 999,
        "price_yearly": 9990,
        "features": {
            "max_products": 200,
            "max_staff_members": 3,
            "analytics": true,
            "priority_support": false,
            "api_access": false,
            "custom_domain": false
        },
        "commission_rates": {
            "default": 7.0
        },
        "is_active": true
    }'::jsonb,
    'subscription',
    'Base subscription plan configuration'
) ON CONFLICT (setting_key) DO NOTHING;

-- Growth Plan
INSERT INTO public.platform_settings (setting_key, setting_value, setting_type, description)
VALUES (
    'subscription_growth',
    '{
        "name": "Growth",
        "display_name": "Growth Plan",
        "price_monthly": 2999,
        "price_yearly": 29990,
        "features": {
            "max_products": -1,
            "max_staff_members": -1,
            "analytics": true,
            "priority_support": true,
            "api_access": true,
            "custom_domain": true
        },
        "commission_rates": {
            "default": 5.0
        },
        "is_active": true
    }'::jsonb,
    'subscription',
    'Growth subscription plan configuration'
) ON CONFLICT (setting_key) DO NOTHING;

-- =====================================================
-- Insert Default Email Configuration
-- =====================================================
INSERT INTO public.platform_settings (setting_key, setting_value, setting_type, description)
VALUES (
    'email_configuration',
    '{
        "provider": "resend",
        "smtp": {
            "host": "",
            "port": 587,
            "secure": false,
            "auth": {
                "user": "",
                "pass": ""
            }
        },
        "from_email": "noreply@glanzcostumes.com",
        "from_name": "Glanz Ecommerce",
        "reply_to": "support@glanzcostumes.com",
        "templates": {
            "order_confirmation": true,
            "order_shipped": true,
            "order_delivered": true,
            "password_reset": true,
            "welcome_email": true
        }
    }'::jsonb,
    'email',
    'Email service configuration (SMTP/Resend)'
) ON CONFLICT (setting_key) DO NOTHING;

-- =====================================================
-- Insert General Settings
-- =====================================================
INSERT INTO public.platform_settings (setting_key, setting_value, setting_type, description)
VALUES (
    'general_settings',
    '{
        "platform_name": "Glanz Ecommerce",
        "platform_logo_url": "",
        "support_email": "support@glanzcostumes.com",
        "support_phone": "",
        "currency": "INR",
        "currency_symbol": "₹",
        "timezone": "Asia/Kolkata",
        "date_format": "DD/MM/YYYY",
        "maintenance_mode": false
    }'::jsonb,
    'general',
    'General platform settings'
) ON CONFLICT (setting_key) DO NOTHING;

-- =====================================================
-- Create Function to Update Updated At Timestamp
-- =====================================================
CREATE OR REPLACE FUNCTION update_platform_settings_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger
DROP TRIGGER IF EXISTS trigger_update_platform_settings_updated_at ON public.platform_settings;
CREATE TRIGGER trigger_update_platform_settings_updated_at
    BEFORE UPDATE ON public.platform_settings
    FOR EACH ROW
    EXECUTE FUNCTION update_platform_settings_updated_at();

-- =====================================================
-- RLS Policies
-- =====================================================
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;

-- Admins can view all settings
DROP POLICY IF EXISTS "Admins can view platform settings" ON public.platform_settings;
CREATE POLICY "Admins can view platform settings"
    ON public.platform_settings FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.users
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- Admins can manage all settings
DROP POLICY IF EXISTS "Admins can manage platform settings" ON public.platform_settings;
CREATE POLICY "Admins can manage platform settings"
    ON public.platform_settings FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM public.users
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- =====================================================
-- Helper Function to Get Commission Rate
-- =====================================================
-- This function retrieves commission rate from settings table
CREATE OR REPLACE FUNCTION get_commission_rate(
    p_plan subscription_plan,
    p_payment_method TEXT
)
RETURNS DECIMAL(5, 2) AS $$
DECLARE
    v_commission_matrix JSONB;
    v_plan_key TEXT;
    v_payment_key TEXT;
    v_rate DECIMAL(5, 2);
BEGIN
    -- Get commission matrix from settings
    SELECT setting_value INTO v_commission_matrix
    FROM public.platform_settings
    WHERE setting_key = 'commission_matrix' AND is_active = true
    LIMIT 1;
    
    -- If no settings found, return default
    IF v_commission_matrix IS NULL THEN
        RETURN 10.00; -- Default commission
    END IF;
    
    -- Normalize plan key
    v_plan_key := CASE 
        WHEN p_plan::text IN ('free', 'basic') THEN 'free'
        WHEN p_plan::text IN ('base', 'pro') THEN 'base'
        WHEN p_plan::text IN ('growth', 'enterprise') THEN 'growth'
        ELSE 'free'
    END;
    
    -- Normalize payment method key (try direct match first, then normalize)
    v_payment_key := LOWER(TRIM(p_payment_method));
    
    -- Try direct lookup first (for exact matches like razorpay, stripe, etc.)
    v_rate := (v_commission_matrix->v_plan_key->>v_payment_key)::DECIMAL(5, 2);
    
    -- If not found, try normalized keys
    IF v_rate IS NULL THEN
        IF v_payment_key IN ('upi', 'razorpay', 'stripe', 'paytm', 'phonepe', 'googlepay', 'gpay') THEN
            v_payment_key := 'upi';
        ELSIF v_payment_key IN ('bank', 'bank_transfer', 'neft', 'rtgs', 'imps') THEN
            v_payment_key := 'bank';
        ELSIF v_payment_key IN ('cod', 'cash_on_delivery', 'cash', 'cashondelivery') THEN
            v_payment_key := 'cod';
        ELSE
            v_payment_key := 'cod'; -- Default fallback
        END IF;
        
        -- Try again with normalized key
        v_rate := (v_commission_matrix->v_plan_key->>v_payment_key)::DECIMAL(5, 2);
    END IF;
    
    -- If still not found, return default
    IF v_rate IS NULL THEN
        RETURN 10.00;
    END IF;
    
    RETURN v_rate;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION get_commission_rate IS 'Retrieves commission rate from platform_settings table based on plan and payment method';
