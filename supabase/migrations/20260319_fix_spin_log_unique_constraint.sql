-- =====================================================
-- Fix: Allow Multiple Spins Per Day
-- Drops the unique constraint that was blocking multiple spins.
-- =====================================================

BEGIN;

-- Drop the restrictive unique index on (user_id, campaign_id, spin_day)
-- This index was preventing users from having more than one spin record per day.
-- We now rely on the 'check_and_record_spin' RPC function and 'spin_limit_policies' 
-- for enforcing limits (Daily, Weekly, Monthly, etc.).

DROP INDEX IF EXISTS public.idx_user_spins_log_unique_daily;

-- Add a non-unique index for performance if it's not already covered by recent migrations
CREATE INDEX IF NOT EXISTS idx_user_spins_log_performance
ON public.user_spins_log(user_id, campaign_id, spin_day);

COMMIT;
