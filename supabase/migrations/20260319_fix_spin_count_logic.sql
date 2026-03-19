-- =====================================================
-- Fix: Periodic Spin Counting Bug
-- Ensuring cumulative counting across all spin periods.
-- =====================================================

BEGIN;

-- Update the core counting function to be period-agnostic
-- It should count ALL spins for the user/campaign within the time window,
-- regardless of the period_type string stored in the log.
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
  
  -- Count ALL spins in this period window, regardless of log entry period type
  -- (e.g., Weekly check counts all daily spins within the week)
  SELECT COUNT(*)
  INTO v_spins_used
  FROM user_spins_log
  WHERE user_id = p_user_id
    AND campaign_id = p_campaign_id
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

COMMIT;
