-- =====================================================
-- VERIFICATION SCRIPT: Spin Limit System Data Integrity
-- =====================================================
-- Run this script to verify that the spin limit system is properly deployed
-- Connection: Use Supabase SQL Editor or psql

-- 1. Verify schema tables exist
SELECT 'spin_limit_policies' as table_name, EXISTS (
  SELECT 1 FROM information_schema.tables WHERE table_name = 'spin_limit_policies'
) as exists
UNION ALL
SELECT 'user_spin_allocations', EXISTS (
  SELECT 1 FROM information_schema.tables WHERE table_name = 'user_spin_allocations'
)
UNION ALL
SELECT 'user_spins_log columns', EXISTS (
  SELECT 1 FROM information_schema.columns 
  WHERE table_name = 'user_spins_log' AND column_name = 'period_type'
);

-- 2. Check spin_limit_policies data
SELECT 
  COUNT(*) as total_policies,
  COUNT(CASE WHEN is_active THEN 1 END) as active_policies,
  COUNT(DISTINCT period_type) as period_types
FROM spin_limit_policies;

-- 3. Check user_spins_log backfill status
SELECT 
  COUNT(*) as total_spins,
  COUNT(CASE WHEN period_type IS NOT NULL THEN 1 END) as spins_with_period,
  COUNT(CASE WHEN period_start_date IS NOT NULL THEN 1 END) as spins_with_start_date,
  COUNT(CASE WHEN period_type IS NULL THEN 1 END) as spins_missing_period
FROM user_spins_log;

-- 4. Check period distribution
SELECT 
  period_type,
  COUNT(*) as spin_count
FROM user_spins_log
WHERE period_type IS NOT NULL
GROUP BY period_type
ORDER BY spin_count DESC;

-- 5. Check user_spin_allocations data
SELECT 
  COUNT(*) as total_allocations,
  COUNT(CASE WHEN expires_at IS NULL THEN 1 END) as active_allocations,
  COUNT(CASE WHEN expires_at IS NOT NULL AND expires_at > NOW() THEN 1 END) as not_expired,
  COUNT(DISTINCT period_type) as period_types
FROM user_spin_allocations;

-- 6. Check RLS policies are active
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles
FROM pg_policies
WHERE tablename IN ('spin_limit_policies', 'user_spin_allocations')
ORDER BY tablename, policyname;

-- 7. Verify indexes are created
SELECT 
  schemaname,
  tablename,
  indexname
FROM pg_indexes
WHERE tablename IN ('spin_limit_policies', 'user_spin_allocations', 'user_spins_log')
ORDER BY tablename, indexname;

-- 8. Check for any constraint violations
SELECT 
  'spin_limit_policies duplicates' as check_name,
  COUNT(*) as count
FROM spin_limit_policies
GROUP BY campaign_id, period_type
HAVING COUNT(*) > 1
UNION ALL
SELECT 
  'user_spin_allocations duplicates',
  COUNT(*)
FROM user_spin_allocations
GROUP BY campaign_id, user_id, period_type
HAVING COUNT(*) > 1;

-- 9. Sample recent spins with period info
SELECT 
  user_id,
  campaign_id,
  period_type,
  period_start_date,
  period_end_date,
  created_at,
  result_type
FROM user_spins_log
ORDER BY created_at DESC
LIMIT 10;

-- 10. Sample allocations with user details
SELECT 
  a.id,
  a.user_id,
  a.campaign_id,
  a.period_type,
  a.allocated_spins,
  a.used_spins,
  a.expires_at,
  a.bonus_reason,
  a.created_at
FROM user_spin_allocations a
ORDER BY a.created_at DESC
LIMIT 10;
