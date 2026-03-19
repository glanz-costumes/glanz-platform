-- =====================================================
-- Flexible Spin Limits: Modify user_spins_log for period tracking
-- =====================================================

BEGIN;

-- Add period tracking columns to user_spins_log
ALTER TABLE public.user_spins_log
ADD COLUMN IF NOT EXISTS period_type TEXT DEFAULT 'daily' 
  CHECK (period_type IN ('daily', 'weekly', 'monthly', 'yearly')),
ADD COLUMN IF NOT EXISTS period_start_date DATE,
ADD COLUMN IF NOT EXISTS period_end_date DATE;

-- Index for efficient period-based queries (daily count by user/campaign/period)
CREATE INDEX IF NOT EXISTS idx_spins_by_period 
  ON public.user_spins_log(user_id, campaign_id, period_type, period_start_date)
  WHERE is_used = false;

-- Index for time-based queries (spins from recent dates)
CREATE INDEX IF NOT EXISTS idx_spins_created_desc
  ON public.user_spins_log(created_at DESC)
  WHERE is_used = false;

-- Ensure period_type is set for all new inserts
ALTER TABLE public.user_spins_log
ALTER COLUMN period_type SET NOT NULL;

COMMIT;
