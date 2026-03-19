-- =====================================================
-- Enhance check_and_record_spin RPC
-- 1. Add p_slice_id and p_won_coupon_code parameters
-- 2. Ensure all log fields are populated during reservation
-- =====================================================

BEGIN;

CREATE OR REPLACE FUNCTION public.check_and_record_spin(
  p_user_id          UUID,
  p_campaign_id      UUID,
  p_slice_id         UUID,
  p_coupon_id        UUID DEFAULT NULL,
  p_won_coupon_code  TEXT DEFAULT NULL,
  p_user_timezone    VARCHAR DEFAULT 'UTC'
)
RETURNS TABLE (
  allowed BOOLEAN,
  blocked_by_period TEXT,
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
  v_period_start_date DATE;
  v_new_spin_id UUID;
BEGIN
  -- 1. Lock recently inserted spins for this user/campaign to prevent race conditions
  PERFORM 1 FROM public.user_spins_log 
  WHERE user_id = p_user_id 
    AND campaign_id = p_campaign_id 
    AND created_at > NOW() - INTERVAL '1 hour'
  FOR UPDATE;
  
  -- 2. Check all limit periods using the agnostic counting function
  
  -- Daily
  SELECT * INTO v_daily_result 
  FROM public.get_user_spin_count_for_period(p_user_id, p_campaign_id, 'daily', p_user_timezone);
  
  IF v_daily_result.spins_used >= v_daily_result.total_available AND v_daily_result.limit_count > 0 THEN
    RETURN QUERY SELECT false, 'daily'::TEXT, 'You have reached your daily spin limit.'::TEXT, 0::INT;
    RETURN;
  END IF;
  
  -- Weekly
  SELECT * INTO v_weekly_result 
  FROM public.get_user_spin_count_for_period(p_user_id, p_campaign_id, 'weekly', p_user_timezone);
  
  IF v_weekly_result.spins_used >= v_weekly_result.total_available AND v_weekly_result.limit_count > 0 THEN
    RETURN QUERY SELECT false, 'weekly'::TEXT, 'You have reached your weekly spin limit.'::TEXT, 0::INT;
    RETURN;
  END IF;
  
  -- Monthly
  SELECT * INTO v_monthly_result 
  FROM public.get_user_spin_count_for_period(p_user_id, p_campaign_id, 'monthly', p_user_timezone);
  
  IF v_monthly_result.spins_used >= v_monthly_result.total_available AND v_monthly_result.limit_count > 0 THEN
    RETURN QUERY SELECT false, 'monthly'::TEXT, 'You have reached your monthly spin limit.'::TEXT, 0::INT;
    RETURN;
  END IF;

  -- 3. All checks passed -> Record the spin
  v_period_start_date := (NOW() AT TIME ZONE p_user_timezone)::DATE;
  
  INSERT INTO public.user_spins_log (
    user_id,
    campaign_id,
    slice_id,
    coupon_id,
    won_coupon_code,
    period_type,
    period_start_date,
    period_end_date,
    spin_day
  ) VALUES (
    p_user_id,
    p_campaign_id,
    p_slice_id,
    p_coupon_id,
    p_won_coupon_code,
    'daily', -- Default log period
    v_period_start_date,
    v_period_start_date,
    v_period_start_date
  );
  
  -- Return success with remaining spins for today
  RETURN QUERY SELECT 
    true,
    NULL::TEXT,
    'Spin recorded successfully'::TEXT,
    GREATEST(0, v_daily_result.total_available - (v_daily_result.spins_used + 1))::INT;
END;
$$;

COMMIT;
