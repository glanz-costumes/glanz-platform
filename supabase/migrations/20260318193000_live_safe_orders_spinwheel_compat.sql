-- =====================================================
-- Live-Safe Compatibility Patch (Orders + Coupons + Spin Wheel)
-- =====================================================
-- Intent:
-- 1) Add only missing columns/tables used by current app code.
-- 2) Backfill safely without deleting or rewriting business data.
-- 3) Avoid high-risk locks (no destructive ALTER/DROP, no blocking FK validations).
--
-- Safety notes:
-- - This script is additive and idempotent.
-- - It does NOT delete rows.
-- - It uses transaction rollback on error.
-- - Indexes/FKs that may need heavier locks are intentionally NOT enforced here.
--
-- Recommended:
-- - Run during lower traffic window.
-- - Keep SQL editor tab open and verify final validation queries.

BEGIN;

SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '0';

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- -----------------------------------------------------
-- A) Orders compatibility columns used across web-admin/web-vendor
-- -----------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'orders' AND column_name = 'discount_amount'
  ) THEN
    ALTER TABLE public.orders ADD COLUMN discount_amount numeric(10,2) DEFAULT 0;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'orders' AND column_name = 'commission_amount'
  ) THEN
    ALTER TABLE public.orders ADD COLUMN commission_amount numeric(10,2) DEFAULT 0;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'orders' AND column_name = 'vendor_payable'
  ) THEN
    ALTER TABLE public.orders ADD COLUMN vendor_payable numeric(10,2) DEFAULT 0;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'orders' AND column_name = 'courier_partner_name'
  ) THEN
    ALTER TABLE public.orders ADD COLUMN courier_partner_name text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'orders' AND column_name = 'awb_id'
  ) THEN
    ALTER TABLE public.orders ADD COLUMN awb_id text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'orders' AND column_name = 'applied_coupon_id'
  ) THEN
    ALTER TABLE public.orders ADD COLUMN applied_coupon_id uuid;
  END IF;
END $$;

-- Safe null backfill only
UPDATE public.orders
SET
  discount_amount = COALESCE(discount_amount, 0),
  commission_amount = COALESCE(commission_amount, 0),
  vendor_payable = COALESCE(vendor_payable, total_amount - COALESCE(commission_amount, 0))
WHERE discount_amount IS NULL OR commission_amount IS NULL OR vendor_payable IS NULL;

-- -----------------------------------------------------
-- B) Coupons table + compatible columns
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS public.coupons (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  code text UNIQUE NOT NULL,
  name text NOT NULL DEFAULT 'Promo Coupon',
  discount_type text NOT NULL CHECK (discount_type IN ('percentage', 'fixed_amount', 'free_shipping')),
  discount_value numeric(10,2) NOT NULL,
  min_order_amount numeric(10,2) NOT NULL DEFAULT 0,
  max_discount_amount numeric(10,2),
  applicable_product_ids uuid[] NOT NULL DEFAULT '{}',
  applicable_category_ids uuid[] NOT NULL DEFAULT '{}',
  applicable_vendor_ids uuid[] NOT NULL DEFAULT '{}',
  max_uses_per_user integer NOT NULL DEFAULT 1,
  total_max_uses integer,
  usage_count integer NOT NULL DEFAULT 0,
  starts_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'coupons' AND column_name = 'name'
  ) THEN
    ALTER TABLE public.coupons ADD COLUMN name text NOT NULL DEFAULT 'Promo Coupon';
  END IF;
END $$;

-- -----------------------------------------------------
-- C) Spin wheel tables (create if absent)
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS public.spin_wheel_campaigns (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  name text NOT NULL,
  start_date timestamptz,
  end_date timestamptz,
  is_active boolean NOT NULL DEFAULT true,
  max_spins_per_user_per_day integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.spin_wheel_slices (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  campaign_id uuid NOT NULL REFERENCES public.spin_wheel_campaigns(id) ON DELETE CASCADE,
  label text NOT NULL,
  color text NOT NULL,
  probability numeric(5,2) NOT NULL CHECK (probability >= 0 AND probability <= 100),
  result_type text NOT NULL CHECK (result_type IN ('coupon', 'no_win')),
  coupon_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.user_spins_log (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  campaign_id uuid NOT NULL REFERENCES public.spin_wheel_campaigns(id) ON DELETE CASCADE,
  slice_id uuid,
  coupon_id uuid,
  won_coupon_code text,
  is_used boolean NOT NULL DEFAULT false,
  spin_day date NOT NULL DEFAULT current_date,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Ensure missing columns exist if table was created earlier with partial schema
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'user_spins_log' AND column_name = 'coupon_id'
  ) THEN
    ALTER TABLE public.user_spins_log ADD COLUMN coupon_id uuid;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'user_spins_log' AND column_name = 'won_coupon_code'
  ) THEN
    ALTER TABLE public.user_spins_log ADD COLUMN won_coupon_code text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'user_spins_log' AND column_name = 'is_used'
  ) THEN
    ALTER TABLE public.user_spins_log ADD COLUMN is_used boolean NOT NULL DEFAULT false;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'user_spins_log' AND column_name = 'spin_day'
  ) THEN
    ALTER TABLE public.user_spins_log ADD COLUMN spin_day date;
  END IF;
END $$;

-- Backfill spin_day if null
UPDATE public.user_spins_log
SET spin_day = COALESCE(spin_day, (created_at AT TIME ZONE 'UTC')::date)
WHERE spin_day IS NULL;

-- Backfill coupon_id from won_coupon_code where possible (code OR uuid-text)
UPDATE public.user_spins_log usl
SET coupon_id = c.id
FROM public.coupons c
WHERE usl.coupon_id IS NULL
  AND usl.won_coupon_code IS NOT NULL
  AND (c.code = usl.won_coupon_code OR c.id::text = usl.won_coupon_code);

-- Normalize won_coupon_code to human-readable coupon code when coupon_id exists
UPDATE public.user_spins_log usl
SET won_coupon_code = c.code
FROM public.coupons c
WHERE usl.coupon_id = c.id
  AND (usl.won_coupon_code IS NULL OR usl.won_coupon_code <> c.code);

-- Keep future inserts compatible with create_order_v2 lookups
CREATE OR REPLACE FUNCTION public.sync_user_spin_coupon_fields()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_coupon_id uuid;
  v_coupon_code text;
BEGIN
  IF NEW.coupon_id IS NULL AND NEW.won_coupon_code IS NOT NULL THEN
    SELECT id, code INTO v_coupon_id, v_coupon_code
    FROM public.coupons
    WHERE code = NEW.won_coupon_code OR id::text = NEW.won_coupon_code
    LIMIT 1;

    IF v_coupon_id IS NOT NULL THEN
      NEW.coupon_id := v_coupon_id;
      NEW.won_coupon_code := v_coupon_code;
    END IF;
  END IF;

  IF NEW.coupon_id IS NOT NULL THEN
    SELECT code INTO v_coupon_code FROM public.coupons WHERE id = NEW.coupon_id;
    IF v_coupon_code IS NOT NULL THEN
      NEW.won_coupon_code := v_coupon_code;
    END IF;
  END IF;

  IF NEW.spin_day IS NULL THEN
    NEW.spin_day := COALESCE((NEW.created_at AT TIME ZONE 'UTC')::date, current_date);
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_user_spins_log_sync_coupon_fields ON public.user_spins_log;
CREATE TRIGGER trg_user_spins_log_sync_coupon_fields
BEFORE INSERT OR UPDATE ON public.user_spins_log
FOR EACH ROW
EXECUTE FUNCTION public.sync_user_spin_coupon_fields();

-- -----------------------------------------------------
-- D) Minimal low-risk indexes (non-unique, if absent)
-- -----------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_orders_vendor_created_at ON public.orders(vendor_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_applied_coupon_id ON public.orders(applied_coupon_id);
CREATE INDEX IF NOT EXISTS idx_coupons_code ON public.coupons(code);
CREATE INDEX IF NOT EXISTS idx_coupons_active ON public.coupons(is_active);
CREATE INDEX IF NOT EXISTS idx_spin_slices_campaign ON public.spin_wheel_slices(campaign_id);
CREATE INDEX IF NOT EXISTS idx_user_spins_coupon_id ON public.user_spins_log(coupon_id);
CREATE INDEX IF NOT EXISTS idx_user_spins_daily ON public.user_spins_log(user_id, campaign_id, spin_day);

-- -----------------------------------------------------
-- E) Ensure spin wheel platform setting exists (safe upsert without assuming unique constraint)
-- -----------------------------------------------------
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'platform_settings'
  ) THEN
    UPDATE public.platform_settings
    SET
      setting_value = COALESCE(setting_value, '{"is_enabled": false, "trigger_rules": "home_page"}'::jsonb),
      is_active = true
    WHERE setting_key = 'spin_wheel_settings';

    IF NOT FOUND THEN
      INSERT INTO public.platform_settings (
        setting_key,
        setting_value,
        setting_type,
        description,
        is_active
      ) VALUES (
        'spin_wheel_settings',
        '{"is_enabled": false, "trigger_rules": "home_page"}'::jsonb,
        'general',
        'Master settings for spin wheel feature',
        true
      );
    END IF;
  END IF;
END $$;

COMMIT;

-- =====================================================
-- Post-run verification queries (run separately)
-- =====================================================
-- 1) Orders columns
-- SELECT column_name, data_type
-- FROM information_schema.columns
-- WHERE table_schema = 'public'
--   AND table_name = 'orders'
--   AND column_name IN ('discount_amount','commission_amount','vendor_payable','courier_partner_name','awb_id','applied_coupon_id')
-- ORDER BY column_name;

-- 2) user_spins_log compatibility
-- SELECT column_name, data_type
-- FROM information_schema.columns
-- WHERE table_schema = 'public'
--   AND table_name = 'user_spins_log'
--   AND column_name IN ('coupon_id','won_coupon_code','is_used','spin_day')
-- ORDER BY column_name;

-- 3) coupon sync status
-- SELECT
--   COUNT(*) AS spins_total,
--   COUNT(*) FILTER (WHERE coupon_id IS NOT NULL) AS spins_with_coupon_id,
--   COUNT(*) FILTER (WHERE won_coupon_code IS NOT NULL) AS spins_with_won_coupon_code
-- FROM public.user_spins_log;

-- 4) table existence
-- SELECT
--   to_regclass('public.coupons') AS coupons_table,
--   to_regclass('public.spin_wheel_campaigns') AS campaigns_table,
--   to_regclass('public.spin_wheel_slices') AS slices_table,
--   to_regclass('public.user_spins_log') AS spins_table;
