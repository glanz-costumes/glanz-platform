-- =========================================================
-- ULTIMATE GOLDEN SPIN WHEEL FIX (Final & Complete)
-- =========================================================

-- 1. CLEANUP & BUG FIXES
-- Drop the restrictive unique index that prevents multiple spins
DROP INDEX IF EXISTS public.idx_user_spins_log_unique_daily;

-- Clean up any old function versions
DROP FUNCTION IF EXISTS public.list_user_limits_and_usage(uuid, uuid, varchar) CASCADE;
DROP FUNCTION IF EXISTS public.list_user_limits_and_usage(uuid, uuid) CASCADE;
DROP FUNCTION IF EXISTS public.get_user_spin_count_for_period(uuid, uuid, varchar, varchar) CASCADE;
DROP FUNCTION IF EXISTS public.get_user_spin_count_for_period(uuid, uuid, varchar) CASCADE;

-- 2. SCHEMA FOUNDATION (MISSING TABLES)
-- Table for granular spin limits
CREATE TABLE IF NOT EXISTS public.spin_limit_policies (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    campaign_id UUID NOT NULL REFERENCES public.spin_wheel_campaigns(id) ON DELETE CASCADE,
    period_type TEXT NOT NULL CHECK (period_type IN ('daily', 'weekly', 'monthly', 'yearly')),
    limit_count INTEGER NOT NULL DEFAULT 0,
    starts_at TIMESTAMPTZ,
    ends_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(campaign_id, period_type)
);

-- Table for extra spins gifted to specific users
CREATE TABLE IF NOT EXISTS public.spin_bonus_allocation (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    campaign_id UUID NOT NULL REFERENCES public.spin_wheel_campaigns(id) ON DELETE CASCADE,
    amount INTEGER NOT NULL DEFAULT 0,
    reason TEXT,
    expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Security for new tables
ALTER TABLE public.spin_limit_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.spin_bonus_allocation ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Public can view spin limit policies') THEN
        CREATE POLICY "Public can view spin limit policies" ON public.spin_limit_policies FOR SELECT USING (true);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can view their own bonus spins') THEN
        CREATE POLICY "Users can view their own bonus spins" ON public.spin_bonus_allocation FOR SELECT USING (user_id = auth.uid());
    END IF;
END $$;

-- 3. MISSION-CRITICAL PERFORMANCE INDEXES (Speed Boost)
CREATE INDEX IF NOT EXISTS idx_user_spins_log_perf_lookup 
ON public.user_spins_log(user_id, campaign_id, created_at);

CREATE INDEX IF NOT EXISTS idx_spin_bonus_perf_lookup
ON public.spin_bonus_allocation(user_id, campaign_id, expires_at);

-- 4. THE UNIFIED HIGH-PERFORMANCE RPC
CREATE OR REPLACE FUNCTION public.list_user_limits_and_usage(
  p_user_id UUID,
  p_campaign_id UUID,
  p_user_timezone VARCHAR DEFAULT 'UTC'
)
RETURNS TABLE (
  out_period_type TEXT,
  out_limit_count INT,
  out_spins_used INT,
  out_bonus_allocated INT,
  out_total_available INT,
  out_period_start TIMESTAMPTZ,
  out_period_end TIMESTAMPTZ,
  out_next_refresh_at TIMESTAMPTZ,
  out_seconds_until_refresh BIGINT
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_now TIMESTAMPTZ := NOW();
  v_tz VARCHAR;
  v_type TEXT;
  v_start TIMESTAMPTZ;
  v_end TIMESTAMPTZ;
  v_limit INT;
  v_bonus INT;
  v_used INT;
  v_campaign_daily_max INT;
  v_has_policy BOOLEAN;
BEGIN
  -- Timezone validation
  BEGIN
    v_tz := COALESCE(p_user_timezone, 'UTC');
    PERFORM v_now AT TIME ZONE v_tz;
  EXCEPTION WHEN others THEN v_tz := 'UTC';
  END;

  IF p_user_id IS NULL OR p_campaign_id IS NULL THEN RETURN; END IF;

  -- 1. Fetch Campaign fallback limit
  SELECT COALESCE(max_spins_per_user_per_day, 1) INTO v_campaign_daily_max
  FROM public.spin_wheel_campaigns WHERE id = p_campaign_id;

  -- 2. Fetch Global Bonus
  SELECT COALESCE(SUM(amount), 0)::INT INTO v_bonus
  FROM public.spin_bonus_allocation 
  WHERE user_id = p_user_id AND campaign_id = p_campaign_id AND expires_at > v_now;
  v_bonus := COALESCE(v_bonus, 0);

  -- 3. Calculate all periods in one pass
  FOR v_type IN SELECT UNNEST(ARRAY['daily', 'weekly', 'monthly', 'yearly'])
  LOOP
    -- Check if a specific policy exists for this period
    SELECT EXISTS (
      SELECT 1 FROM public.spin_limit_policies 
      WHERE campaign_id = p_campaign_id AND period_type = v_type
        AND (starts_at IS NULL OR starts_at <= v_now) 
        AND (ends_at IS NULL OR ends_at >= v_now)
    ) INTO v_has_policy;

    -- CRITICAL FIX: Only return 'daily' OR periods that have an active policy.
    -- This cleans up the UI by hiding Monthly/Yearly if the admin hasn't set them.
    CONTINUE WHEN NOT v_has_policy AND v_type != 'daily';

    IF v_type = 'daily' THEN
      v_start := date_trunc('day', v_now AT TIME ZONE v_tz) AT TIME ZONE v_tz;
      v_end := v_start + INTERVAL '1 day';
    ELSIF v_type = 'weekly' THEN
      v_start := date_trunc('week', v_now AT TIME ZONE v_tz) AT TIME ZONE v_tz;
      v_end := v_start + INTERVAL '1 week';
    ELSIF v_type = 'monthly' THEN
      v_start := date_trunc('month', v_now AT TIME ZONE v_tz) AT TIME ZONE v_tz;
      v_end := v_start + INTERVAL '1 month';
    ELSE 
      v_start := date_trunc('year', v_now AT TIME ZONE v_tz) AT TIME ZONE v_tz;
      v_end := v_start + INTERVAL '1 year';
    END IF;

    -- Fetch Limit
    SELECT limit_count INTO v_limit
    FROM public.spin_limit_policies 
    WHERE campaign_id = p_campaign_id AND period_type = v_type
      AND (starts_at IS NULL OR starts_at <= v_now) 
      AND (ends_at IS NULL OR ends_at >= v_now)
    LIMIT 1;

    IF v_limit IS NULL THEN
      IF v_type = 'daily' THEN v_limit := v_campaign_daily_max; ELSE v_limit := 0; END IF;
    END IF;

    -- Fetch Usage (COUNT(*) per row)
    SELECT COUNT(*)::INT INTO v_used
    FROM public.user_spins_log 
    WHERE user_id = p_user_id AND campaign_id = p_campaign_id
      AND created_at >= v_start AND created_at < v_end;

    -- Map result
    out_period_type := v_type;
    out_limit_count := v_limit;
    out_spins_used := v_used;
    out_bonus_allocated := v_bonus;
    out_total_available := v_limit + v_bonus;
    out_period_start := v_start;
    out_period_end := v_end;
    out_next_refresh_at := v_end;
    out_seconds_until_refresh := EXTRACT(EPOCH FROM (v_end - v_now))::BIGINT;
    RETURN NEXT;
  END LOOP;
END;
$$;
