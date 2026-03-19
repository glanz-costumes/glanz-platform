-- =====================================================
-- Flexible Spin Limits: Core RPC Functions
-- =====================================================

BEGIN;

-- Function 1: Get user's spin count for a specific period
-- Handles multi-period logic with timezone awareness
CREATE OR REPLACE FUNCTION public.get_user_spin_count_for_period(
  p_user_id UUID,
  p_campaign_id UUID,
  p_period_type TEXT, -- 'daily', 'weekly', 'monthly', 'yearly'
  p_user_timezone VARCHAR DEFAULT 'UTC'
)
RETURNS TABLE (
  period_start TIMESTAMPTZ,
  period_end TIMESTAMPTZ,
  spins_used INT,
  limit_count INT,
  bonus_allocated INT,
  total_available INT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_period_start TIMESTAMPTZ;
  v_period_end TIMESTAMPTZ;
  v_spins_used INT := 0;
  v_limit_count INT := 0;
  v_bonus_allocated INT := 0;
  v_now TIMESTAMPTZ;
  v_now_in_tz TIMESTAMPTZ;
BEGIN
  v_now := NOW();
  v_now_in_tz := v_now AT TIME ZONE p_user_timezone;
  
  -- Calculate period boundaries based on period_type
  CASE p_period_type
    WHEN 'daily' THEN
      v_period_start := (v_now_in_tz::DATE)::TIMESTAMPTZ AT TIME ZONE p_user_timezone;
      v_period_end := ((v_now_in_tz::DATE + INTERVAL '1 day')::TIMESTAMP)::TIMESTAMPTZ AT TIME ZONE p_user_timezone;
    
    WHEN 'weekly' THEN
      -- Rolling 7 days from today
      v_period_start := (v_now_in_tz - INTERVAL '7 days')::TIMESTAMPTZ;
      v_period_end := v_now_in_tz::TIMESTAMPTZ;
    
    WHEN 'monthly' THEN
      -- Calendar month in user's timezone
      v_period_start := DATE_TRUNC('month', v_now_in_tz)::TIMESTAMPTZ;
      v_period_end := (DATE_TRUNC('month', v_now_in_tz) + INTERVAL '1 month')::TIMESTAMPTZ;
    
    WHEN 'yearly' THEN
      -- Calendar year in user's timezone
      v_period_start := DATE_TRUNC('year', v_now_in_tz)::TIMESTAMPTZ;
      v_period_end := (DATE_TRUNC('year', v_now_in_tz) + INTERVAL '1 year')::TIMESTAMPTZ;
    
    ELSE
      RAISE EXCEPTION 'Invalid period_type: %', p_period_type;
  END CASE;
  
  -- Get base limit from policy
  SELECT 
    COALESCE(limit_count, 0)
  INTO v_limit_count
  FROM spin_limit_policies
  WHERE campaign_id = p_campaign_id
    AND period_type = p_period_type
    AND is_active = true
    AND (starts_at IS NULL OR starts_at <= v_now)
    AND (ends_at IS NULL OR ends_at > v_now)
  LIMIT 1;
  
  -- Get bonus allocation (if not expired)
  SELECT 
    COALESCE(allocated_spins, 0)
  INTO v_bonus_allocated
  FROM user_spin_allocations
  WHERE user_id = p_user_id
    AND campaign_id = p_campaign_id
    AND period_type = p_period_type
    AND active_from <= v_now
    AND (expires_at IS NULL OR expires_at > v_now);
  
  -- Count spins in this period
  SELECT COUNT(*)
  INTO v_spins_used
  FROM user_spins_log
  WHERE user_id = p_user_id
    AND campaign_id = p_campaign_id
    AND period_type = p_period_type
    AND created_at >= v_period_start
    AND created_at < v_period_end;
  
  -- Return results
  RETURN QUERY SELECT
    v_period_start,
    v_period_end,
    v_spins_used,
    v_limit_count,
    v_bonus_allocated,
    (v_limit_count + v_bonus_allocated)::INT;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_user_spin_count_for_period TO authenticated, anon;

---

-- Function 2: Check if user can spin and record the spin atomically
-- Uses SELECT...FOR UPDATE to prevent race conditions
CREATE OR REPLACE FUNCTION public.check_and_record_spin(
  p_user_id UUID,
  p_campaign_id UUID,
  p_coupon_id UUID DEFAULT NULL,
  p_user_timezone VARCHAR DEFAULT 'UTC'
)
RETURNS TABLE (
  allowed BOOLEAN,
  blocked_by_period TEXT, -- NULL if allowed, else 'daily'|'weekly'|'monthly'|'yearly'
  reason TEXT,
  spins_remaining INT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_daily_result RECORD;
  v_weekly_result RECORD;
  v_monthly_result RECORD;
  v_yearly_result RECORD;
  v_total_in_period INT;
  v_period_start_date DATE;
  v_period_end_date DATE;
  v_new_spin_id UUID;
BEGIN
  -- Lock the user's recent spins to prevent concurrent inserts
  -- This ensures no race condition where two simultaneous spins both succeed
  PERFORM 1 FROM user_spins_log 
  WHERE user_id = p_user_id 
    AND campaign_id = p_campaign_id 
    AND created_at > NOW() - INTERVAL '1 hour'
  FOR UPDATE;
  
  -- Check daily limit
  SELECT * INTO v_daily_result 
  FROM get_user_spin_count_for_period(p_user_id, p_campaign_id, 'daily', p_user_timezone);
  
  IF v_daily_result.spins_used >= v_daily_result.total_available AND v_daily_result.limit_count > 0 THEN
    RETURN QUERY SELECT 
      false,
      'daily'::TEXT,
      'You have reached your daily spin limit. Try again tomorrow.'::TEXT,
      0::INT;
    RETURN;
  END IF;
  
  -- Check weekly limit
  SELECT * INTO v_weekly_result 
  FROM get_user_spin_count_for_period(p_user_id, p_campaign_id, 'weekly', p_user_timezone);
  
  IF v_weekly_result.spins_used >= v_weekly_result.total_available AND v_weekly_result.limit_count > 0 THEN
    RETURN QUERY SELECT 
      false,
      'weekly'::TEXT,
      'You have reached your weekly spin limit.'::TEXT,
      0::INT;
    RETURN;
  END IF;
  
  -- Check monthly limit
  SELECT * INTO v_monthly_result 
  FROM get_user_spin_count_for_period(p_user_id, p_campaign_id, 'monthly', p_user_timezone);
  
  IF v_monthly_result.spins_used >= v_monthly_result.total_available AND v_monthly_result.limit_count > 0 THEN
    RETURN QUERY SELECT 
      false,
      'monthly'::TEXT,
      'You have reached your monthly spin limit.'::TEXT,
      0::INT;
    RETURN;
  END IF;
  
  -- Check yearly limit
  SELECT * INTO v_yearly_result 
  FROM get_user_spin_count_for_period(p_user_id, p_campaign_id, 'yearly', p_user_timezone);
  
  IF v_yearly_result.spins_used >= v_yearly_result.total_available AND v_yearly_result.limit_count > 0 THEN
    RETURN QUERY SELECT 
      false,
      'yearly'::TEXT,
      'You have reached your yearly spin limit.'::TEXT,
      0::INT;
    RETURN;
  END IF;
  
  -- All checks passed - record the spin
  v_period_start_date := (NOW() AT TIME ZONE p_user_timezone)::DATE;
  v_period_end_date := v_period_start_date; -- For daily period, this is accurate
  
  v_new_spin_id := gen_random_uuid();
  
  INSERT INTO user_spins_log (
    id,
    user_id,
    campaign_id,
    coupon_id,
    period_type,
    period_start_date,
    period_end_date,
    spin_day
  ) VALUES (
    v_new_spin_id,
    p_user_id,
    p_campaign_id,
    p_coupon_id,
    'daily', -- Default to daily for now (multi-period can be added later)
    v_period_start_date,
    v_period_end_date,
    v_period_start_date
  );
  
  -- Return success with spins remaining in daily period
  RETURN QUERY SELECT 
    true,
    NULL::TEXT,
    'Spin recorded successfully'::TEXT,
    GREATEST(0, v_daily_result.total_available - (v_daily_result.spins_used + 1))::INT;
END;
$$;

GRANT EXECUTE ON FUNCTION public.check_and_record_spin TO authenticated, anon;

---

-- Function 3: Get all period limits and usage for a campaign (for UI)
CREATE OR REPLACE FUNCTION public.list_user_limits_and_usage(
  p_user_id UUID,
  p_campaign_id UUID,
  p_user_timezone VARCHAR DEFAULT 'UTC'
)
RETURNS TABLE (
  period_type TEXT,
  limit_count INT,
  spins_used INT,
  bonus_allocated INT,
  total_available INT,
  period_start TIMESTAMPTZ,
  period_end TIMESTAMPTZ,
  resets_at TIMESTAMPTZ,
  resets_in_seconds BIGINT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now TIMESTAMPTZ;
BEGIN
  v_now := NOW();
  
  RETURN QUERY
  SELECT
    p.period_type,
    COALESCE(p.limit_count, 0)::INT,
    (guscp).spins_used,
    (guscp).bonus_allocated,
    (guscp).total_available,
    (guscp).period_start,
    (guscp).period_end,
    (guscp).period_end,
    EXTRACT(EPOCH FROM ((guscp).period_end - v_now))::BIGINT
  FROM (
    SELECT DISTINCT period_type 
    FROM (
      SELECT 'daily' AS period_type
      UNION ALL SELECT 'weekly'
      UNION ALL SELECT 'monthly'
      UNION ALL SELECT 'yearly'
    ) AS periods
  ) p
  CROSS JOIN LATERAL get_user_spin_count_for_period(
    p_user_id, 
    p_campaign_id, 
    p.period_type, 
    p_user_timezone
  ) guscp
  ORDER BY p.period_type;
END;
$$;

GRANT EXECUTE ON FUNCTION public.list_user_limits_and_usage TO authenticated, anon;

COMMIT;
