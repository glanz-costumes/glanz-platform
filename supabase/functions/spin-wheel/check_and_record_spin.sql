-- =====================================================
-- RPC Function: Atomic spin check and record
-- =====================================================
-- This function handles checking spin limits and recording the spin
-- in a single atomic transaction to prevent race conditions

CREATE OR REPLACE FUNCTION check_and_record_spin(
  p_campaign_id UUID,
  p_user_id UUID,
  p_prize_id UUID
)
RETURNS jsonb AS $$
DECLARE
  v_can_spin BOOLEAN := true;
  v_reason TEXT := NULL;
  v_policy RECORD;
  v_spin_count INTEGER;
  v_today DATE;
  v_week_start DATE;
BEGIN
  -- Get current date
  v_today := CURRENT_DATE;
  
  -- Calculate week start (Monday)
  v_week_start := CURRENT_DATE - (EXTRACT(DOW FROM CURRENT_DATE) - 1)::INTEGER;

  -- Check all active policies for this campaign
  FOR v_policy IN
    SELECT * FROM spin_limit_policies
    WHERE campaign_id = p_campaign_id AND is_active = true
  LOOP
    -- Count spins in current period
    SELECT COUNT(*) INTO v_spin_count
    FROM user_spins_log
    WHERE 
      campaign_id = p_campaign_id
      AND user_id = p_user_id
      AND period_type = v_policy.period_type
      AND (
        CASE WHEN v_policy.period_type = 'daily' THEN
          spin_day = v_today
        WHEN v_policy.period_type = 'weekly' THEN
          spin_day >= v_week_start AND spin_day < v_week_start + INTERVAL '7 days'
        ELSE FALSE
        END
      );

    -- Check if limit exceeded
    IF v_spin_count >= v_policy.limit_count THEN
      v_can_spin := false;
      v_reason := format(
        'Spin limit reached for %s period (%s/%s)',
        v_policy.period_type,
        v_spin_count,
        v_policy.limit_count
      );
      EXIT; -- Stop checking other policies
    END IF;
  END LOOP;

  -- If allowed to spin, record it
  IF v_can_spin THEN
    INSERT INTO user_spins_log (
      campaign_id,
      user_id,
      prize_id,
      spin_day,
      period_type,
      period_start_date,
      period_end_date,
      spin_timestamp
    ) VALUES (
      p_campaign_id,
      p_user_id,
      p_prize_id,
      v_today,
      'daily', -- Can be parameterized if needed
      v_today,
      v_today,
      CURRENT_TIMESTAMP
    );
  END IF;

  -- Return result
  RETURN jsonb_build_object(
    'can_spin', v_can_spin,
    'reason', v_reason,
    'timestamp', CURRENT_TIMESTAMP
  );
END;
$$ LANGUAGE plpgsql STRICT SECURITY DEFINER;

-- Grant execution to authenticated users
GRANT EXECUTE ON FUNCTION check_and_record_spin(UUID, UUID, UUID) TO authenticated;

-- Example usage from JavaScript:
-- const { data, error } = await supabase.rpc('check_and_record_spin', {
--   p_campaign_id: '550e8400-e29b-41d4-a716-446655440000',
--   p_user_id: '550e8400-e29b-41d4-a716-446655440001',
--   p_prize_id: '550e8400-e29b-41d4-a716-446655440002'
-- });
--
-- if (data.can_spin) {
--   // Show prize won
-- } else {
--   // Show error message: data.reason
-- }
