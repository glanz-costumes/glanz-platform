-- =====================================================
-- Backfill: Initialize default policies and backfill existing spins
-- =====================================================

BEGIN;

-- Step 1: Backfill existing user_spins_log entries with period information
UPDATE user_spins_log
SET 
  period_type = 'daily',
  period_start_date = spin_day,
  period_end_date = spin_day
WHERE period_type IS NULL OR period_type = 'daily';

-- Step 2: Create default daily policies for all active campaigns that don't have policies yet
INSERT INTO spin_limit_policies (campaign_id, period_type, limit_count, is_active)
SELECT 
  id,
  'daily',
  COALESCE(max_spins_per_user_per_day, 1),
  true
FROM spin_wheel_campaigns
WHERE id NOT IN (
  SELECT campaign_id FROM spin_limit_policies WHERE period_type = 'daily'
)
ON CONFLICT (campaign_id, period_type) DO NOTHING;

-- Step 3: Verify backfill completed
-- Count how many spins have period_type set
-- SELECT COUNT(*), COUNT(CASE WHEN period_type IS NOT NULL THEN 1 END) FROM user_spins_log;

COMMIT;
