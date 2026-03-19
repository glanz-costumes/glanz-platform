# Spin Wheel Limits - Deployment Checklist

## Pre-Deployment Verification

### Database Migrations
- [ ] All 5 migrations created:
  - [x] `20260319_create_spin_limit_policies.sql`
  - [x] `20260319_modify_user_spins_log_periods.sql`
  - [x] `20260319_create_spin_limit_functions.sql`
  - [x] `20260319_backfill_spin_limits_data.sql`
  - [x] `20260319_create_user_spin_allocations.sql`
- [ ] Migrations executed in order via Supabase CLI
- [ ] Backfill SQL run and verified
- [ ] RLS policies enabled and tested
- [ ] Indexes created and performance acceptable

**Verification Command:**
```bash
supabase migration list
supabase migration up  # Run pending migrations
```

### Backend APIs
- [ ] Admin Limits CRUD working (GET/POST/PUT/DELETE)
  - Location: `apps/web-admin/src/app/api/spin-wheel/limits/route.ts`
  - Location: `apps/web-admin/src/app/api/spin-wheel/limits/[id]/route.ts`
- [ ] Admin Allocations CRUD working (GET/POST/PUT/DELETE)
  - Location: `apps/web-admin/src/app/api/spin-wheel/allocations/route.ts`
  - Location: `apps/web-admin/src/app/api/spin-wheel/allocations/[id]/route.ts`
- [ ] Customer My-Limits API working
  - Location: `apps/web-customer/src/app/api/spin-wheel/my-limits/route.ts`
- [ ] Execute Spin API updated with limits checking
  - Location: `apps/web-customer/src/app/api/spin-wheel/execute/route.ts`
- [ ] Edge function updated
  - Location: `supabase/functions/execute-spin/index.ts`

### Admin Dashboard
- [ ] Limits Management page deployed
  - Location: `apps/web-admin/src/app/(dashboard)/dashboard/spin-wheel/limits/page.tsx`
  - Features: Create, read, update, delete policies
  - UI: Campaign selector, period type selector, limit input, policy list
- [ ] Allocations Management page deployed
  - Location: `apps/web-admin/src/app/(dashboard)/dashboard/spin-wheel/allocations/page.tsx`
  - Features: Search users, grant bonuses, set expiry, manage allocations
- [ ] Navigation component integrated
  - Location: `apps/web-admin/src/components/spin-wheel/spin-wheel-nav.tsx`
  - Verified in all three pages

### Customer UI
- [ ] Account Spin page updated
  - Location: `apps/web-customer/src/app/(main)/account/spin/page.tsx`
  - Features: Fetch limits from API, display period breakdown, disabled button when no spins

## Deployment Steps

### 1. Deploy Database (Staging First)
```bash
# In Supabase dashboard or via CLI
cd supabase/
supabase migration up

# Verify backfill
SELECT COUNT(*), COUNT(CASE WHEN period_type IS NOT NULL THEN 1 END) 
FROM user_spins_log;
# Should match (all spins have period_type)
```

### 2. Deploy Backend APIs (Staging)
```bash
cd apps/web-admin
npm run build
npm run start  # or deploy to staging environment

cd apps/web-customer
npm run build
npm run start
```

### 3. Test APIs (Staging)
```bash
# Get authentication token from staging environment

# Test admin limits API
curl -X POST http://localhost:3000/api/spin-wheel/limits \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"campaign_id":"123","period_type":"daily","limit_count":5,"is_active":true}'

# Test customer my-limits API
curl http://localhost:3000/api/spin-wheel/my-limits \
  -H "Authorization: Bearer $TOKEN"
```

### 4. Deploy Admin Dashboard (Staging)
```bash
cd apps/web-admin
npm run build
# Verify limits page loads: /dashboard/spin-wheel/limits
# Verify allocations page loads: /dashboard/spin-wheel/allocations
# Verify navigation between pages
```

### 5. Deploy Customer UI (Staging)
```bash
cd apps/web-customer
npm run build
# Verify /account/spin page loads
# Verify limits displayed correctly
# Test with multiple periods active
```

### 6. Run Test Suite (Staging)
- Execute all tests from [SPIN_LIMITS_TEST_PLAN.md](SPIN_LIMITS_TEST_PLAN.md)
- Check schema tests pass
- Check API tests pass
- Check execution tests pass
- Check UI tests pass

### 7. Monitor Staging
- [ ] No errors in logs for 24 hours
- [ ] API response times acceptable
- [ ] Database queries performing well (check query performance)

### 8. Production Deployment
- [ ] Schedule maintenance window (optional)
- [ ] Execute same steps as staging
- [ ] Monitor error logs closely first few hours
- [ ] Have rollback plan ready

### 9. Post-Deployment
- [ ] Announce feature to customers (if needed)
- [ ] Update documentation
- [ ] Create support guide for admins
- [ ] Set up alerts for errors in new endpoints

## Rollback Plan

If critical issue found:

### Option 1: Revert Migrations
```bash
supabase migration set 20260318_previous_migration.sql  # Set point before spinlimits
supabase migration down  # Run pending rollbacks
```

### Option 2: Disable at Application Level
- Temporarily disable spin wheel via platform_settings
- Or comment out limit checking in execute endpoints
- Keep database changes for data preservation

### Option 3: Data Recovery
If data was corrupted:
1. Restore database from backup before migration
2. Re-run migrations with fixed SQL
3. Re-apply user changes (if any)

## Success Metrics

### Functional Metrics
- [ ] Zero failed spin executions due to limit checking
- [ ] All policies enforced correctly
- [ ] Bonus allocations working as expected
- [ ] Period boundaries calculated correctly

### Performance Metrics
- [ ] Spin execution: < 200ms (same as before)
- [ ] My-limits API: < 100ms
- [ ] Admin dashboard: < 300ms for crud operations
- [ ] Database query times < 50ms for most queries

### User Experience
- [ ] No customer complaints about limits not working
- [ ] Admins can manage policies and allocations easily
- [ ] Clear UI showing remaining spins
- [ ] No confusion about period resets

## Known Limitations

1. **Timezone Handling**: Periods calculated in UTC. Display may need adjustment for user timezone.
2. **Concurrent Requests**: Heavy load (>1000 req/sec) may need database connection pooling tuning.
3. **Historical Data**: Spins before migration backfilled as "daily". No period info for truly historical data.
4. **Backfill Safety**: Backfill runs as migration - cannot be re-run safely if interrupted.

## Support & Maintenance

### Monitoring
- Monitor error logs in `/api/spin-wheel/*` endpoints
- Check database log for slow queries on `user_spins_log` and allocations
- Alert if period calculation differs from expected

### Maintenance Tasks
- [ ] Monthly review of policies still active
- [ ] Quarterly cleanup of expired allocations
- [ ] Annual audit of period boundary calculations

### Known Issues & Workarounds
*To be updated after deployment and testing*

