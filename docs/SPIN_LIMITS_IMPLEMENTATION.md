# Spin Wheel Limits Implementation Guide

## Overview
This guide describes how to implement and use the new spin wheel limits system that allows configurable daily and weekly spin limits per campaign.

## Architecture

### New Database Components

#### 1. `spin_limit_policies` Table
Stores limit configurations for each spin wheel campaign.

```sql
CREATE TABLE spin_limit_policies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID REFERENCES spin_wheel_campaigns(id) ON DELETE CASCADE,
  period_type TEXT, -- 'daily' or 'weekly'
  limit_count INTEGER, -- How many spins allowed
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(campaign_id, period_type)
);
```

#### 2. Updated `user_spins_log` Table
Enhanced to track which period a spin belongs to.

```sql
-- New columns added:
ALTER TABLE user_spins_log
ADD COLUMN period_type TEXT, -- 'daily' or 'weekly'
ADD COLUMN period_start_date DATE, -- Period window start
ADD COLUMN period_end_date DATE; -- Period window end
```

### Key Concepts

1. **Period Types**:
   - `daily`: Resets at midnight (00:00 UTC) each day
   - `weekly`: Resets every week (configurable start day)

2. **Period Boundaries**:
   - Each spin is tagged with its period boundaries
   - Allows accurate counting across period resets
   - Enables analytics for period-based reporting

3. **Policy Enforcement**:
   - Check limits BEFORE allowing a spin
   - Handle edge cases (period reset, concurrent requests)

## Migration Strategy

### Migration Files

1. **`20260319_create_spin_limits.sql`**
   - Creates `spin_limit_policies` table
   - Adds columns to `user_spins_log`
   - Creates indexes for performance

2. **`20260319_backfill_spin_limits_data.sql`**
   - Initializes default policies from existing campaigns
   - Backfills period information in existing spin records
   - Safe to run multiple times (uses ON CONFLICT)

### How to Apply Migrations

```bash
# Option 1: Using Supabase CLI (recommended)
supabase migration up

# Option 2: Manual SQL execution in Supabase dashboard
# Copy-paste migration files into SQL editor and execute

# Option 3: Using supabase-js
const { data, error } = await supabase.rpc('execute_migration', {
  migration_name: '20260319_create_spin_limits'
});
```

## Application Implementation

### 1. Check Spin Availability

```typescript
// Backend: Check if user can spin
async function canUserSpin(
  campaignId: string,
  userId: string
): Promise<{ canSpin: boolean; reason?: string }> {
  // Get active policies for campaign
  const { data: policies } = await supabase
    .from('spin_limit_policies')
    .select('*')
    .eq('campaign_id', campaignId)
    .eq('is_active', true);

  if (!policies || policies.length === 0) {
    // No policies = no limits
    return { canSpin: true };
  }

  const today = new Date().toISOString().split('T')[0];
  const weekStart = getWeekStart(new Date());

  for (const policy of policies) {
    const { data: spinCount } = await supabase
      .from('user_spins_log')
      .select('id', { count: 'exact' })
      .eq('campaign_id', campaignId)
      .eq('user_id', userId)
      .eq('period_type', policy.period_type)
      .gte('spin_day', policy.period_type === 'daily' ? today : weekStart);

    if (spinCount >= policy.limit_count) {
      return {
        canSpin: false,
        reason: `Spin limit reached for ${policy.period_type} period`
      };
    }
  }

  return { canSpin: true };
}
```

### 2. Record a Spin

```typescript
async function recordSpin(
  campaignId: string,
  userId: string,
  prizeId: string
): Promise<void> {
  const today = new Date().toISOString().split('T')[0];
  const periodStartDate = today; // For daily spins

  const { error } = await supabase
    .from('user_spins_log')
    .insert({
      campaign_id: campaignId,
      user_id: userId,
      prize_id: prizeId,
      spin_day: today,
      period_type: 'daily',
      period_start_date: periodStartDate,
      period_end_date: periodStartDate,
      spin_timestamp: new Date()
    });

  if (error) throw error;
}
```

### 3. Manage Policies (Admin)

```typescript
// Get all policies for a campaign
async function getCampaignPolicies(campaignId: string) {
  return supabase
    .from('spin_limit_policies')
    .select('*')
    .eq('campaign_id', campaignId)
    .order('period_type');
}

// Update a policy
async function updatePolicy(
  policyId: string,
  updates: { limit_count?: number; is_active?: boolean }
) {
  return supabase
    .from('spin_limit_policies')
    .update(updates)
    .eq('id', policyId);
}

// Create a policy
async function createPolicy(
  campaignId: string,
  periodType: 'daily' | 'weekly',
  limitCount: number
) {
  return supabase
    .from('spin_limit_policies')
    .insert({
      campaign_id: campaignId,
      period_type: periodType,
      limit_count: limitCount,
      is_active: true
    })
    .select();
}
```

## Best Practices

### Security Considerations
1. **Always check limits on the backend** - Never trust client-side limit checks
2. **Use RPC for atomicity** - Combine check + insert in a single database call
3. **Validate campaign access** - Ensure user has permission to spin for this campaign
4. **Rate limiting** - Add additional API rate limiting as defense-in-depth

### Performance Optimization
1. **Index usage**:
   - Use compound index on `(campaign_id, user_id, period_type, spin_day)`
   - Enables efficient period-based lookups
   
2. **Caching**:
   ```typescript
   // Cache policy configuration
   const policyCache = new Map<string, Policy[]>();
   
   async function getPoliciesCached(campaignId: string) {
     if (policyCache.has(campaignId)) {
       return policyCache.get(campaignId);
    }
    
    const policies = await supabase
      .from('spin_limit_policies')
      .select('*')
      .eq('campaign_id', campaignId)
      .eq('is_active', true);
    
    policyCache.set(campaignId, policies.data);
    return policies.data;
  }
  ```

3. **Period boundaries**:
   - Pre-calculate period boundaries instead of computing in SQL
   - Reduces database calculation overhead

### Backfill Considerations
1. **Testing** - Test migration with production data in staging first
2. **Validation** - Run verification queries after migration
3. **Rollback plan** - Keep backup of data before applying migrations
4. **Monitoring** - Check for anomalies in spin records after migration

## Troubleshooting

### Issue: Migration fails due to existing data
**Solution**: 
- Check if `period_type` column already exists
- Use `IF NOT EXISTS` clauses in migrations
- Run migrations individually to identify failures

### Issue: Limits not being enforced
**Solution**:
- Verify policies are marked `is_active = true`
- Check that `period_type` matches in queries
- Monitor database logs for failed queries

### Issue: Performance degradation after migration
**Solution**:
- Ensure indexes were created by migration
- Monitor slow query logs
- Consider partitioning `user_spins_log` by campaign_id or period_type

## Verification Queries

```sql
-- Check total number of spin records
SELECT COUNT(*) as total_spins FROM user_spins_log;

-- Check how many have period_type set
SELECT 
  COUNT(*) as total,
  COUNT(CASE WHEN period_type IS NOT NULL THEN 1 END) as with_period_type
FROM user_spins_log;

-- Check policies created
SELECT campaign_id, period_type, limit_count, is_active
FROM spin_limit_policies
ORDER BY campaign_id, period_type;

-- Get spin count by user per day (sample)
SELECT 
  user_id,
  spin_day,
  COUNT(*) as daily_spins
FROM user_spins_log
WHERE campaign_id = '[CAMPAIGN_ID]'
GROUP BY user_id, spin_day
ORDER BY spin_day DESC, daily_spins DESC
LIMIT 20;
```

## Integration Checklist

- [ ] Review schema changes
- [ ] Test migrations in staging environment
- [ ] Create RPC function for atomic spin check + insert
- [ ] Implement `canUserSpin()` check in spin endpoint
- [ ] Update spin recording to include period information
- [ ] Create admin UI for policy management
- [ ] Add monitoring/alerts for limit violations
- [ ] Document API changes for mobile teams
- [ ] Deploy migrations to production
- [ ] Verify backfill completed successfully
- [ ] Monitor spin-related metrics post-deployment

## Future Enhancements

1. **Weekly limit support** - Complete implementation for weekly period type
2. **Monthly limits** - Add support for monthly limit periods
3. **Tiered limits** - Different limits based on user loyalty/tier
4. **Holiday adjustments** - Temporarily modify limits for special events
5. **Analytics dashboard** - Track usage against limits over time
