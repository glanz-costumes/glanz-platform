# Spin Wheel Limits System - Comprehensive Test Plan

## Overview
This document outlines all test scenarios for the multi-period spin wheel limits feature.

---

## Phase 1: Schema & Data Integrity Tests

### Test 1.1: Database Tables Created
**Objective:** Verify all required tables exist with correct structure
- [ ] `spin_limit_policies` table has columns: id, campaign_id, period_type, limit_count, is_active
- [ ] `user_spin_allocations` table has columns: id, campaign_id, user_id, period_type, allocated_spins, expires_at, bonus_reason, created_by
- [ ] `user_spins_log` table has new columns: period_type, period_start_date, period_end_date
- [ ] All indexes are created and active
- [ ] RLS policies are enabled

**Run:** Execute `verification_spin_limits.sql` and check output

### Test 1.2: Backfill Completion
**Objective:** Verify existing spins were backfilled with period information
- [ ] All existing user_spins_log records have period_type = 'daily'
- [ ] All existing spins have period_start_date and period_end_date populated
- [ ] Default policies created for all active campaigns
- [ ] No NULL values in period columns for historical data

**SQL Query:**
```sql
SELECT COUNT(*), COUNT(CASE WHEN period_type IS NOT NULL THEN 1 END) FROM user_spins_log;
-- Should show same count for both
```

### Test 1.3: RLS Policies Active
**Objective:** Verify Row Level Security prevents unauthorized access
- [ ] Non-admin users cannot read `spin_limit_policies`
- [ ] Non-admin users cannot read `user_spin_allocations`
- [ ] Users can read their own allocations
- [ ] Admin users can read/modify all records

---

## Phase 2: API Endpoint Tests

### Test 2.1: Admin Limits CRUD
**Endpoint:** `/api/spin-wheel/limits`

#### GET /api/spin-wheel/limits?campaign_id={id}
- [ ] Returns all active policies for campaign
- [ ] Response includes: id, campaign_id, period_type, limit_count, is_active
- [ ] Returns 401 if not authenticated as admin
- [ ] Returns 400 if campaign_id missing

**Sample Request:**
```bash
curl -H "Authorization: Bearer $TOKEN" \
  "http://localhost:3000/api/spin-wheel/limits?campaign_id=123"
```

#### POST /api/spin-wheel/limits
- [ ] Creates new policy with valid data
- [ ] Returns 409 if policy already exists for campaign+period
- [ ] Validates limit_count > 0
- [ ] Validates period_type in (daily, weekly, monthly, yearly)
- [ ] Sets is_active=true by default

**Sample Request:**
```json
{
  "campaign_id": "123",
  "period_type": "daily",
  "limit_count": 5,
  "is_active": true
}
```

#### PUT /api/spin-wheel/limits/[id]
- [ ] Updates limit_count and is_active
- [ ] Returns 404 if policy not found
- [ ] Cannot change period_type

#### DELETE /api/spin-wheel/limits/[id]
- [ ] Removes policy
- [ ] Returns 404 if not found
- [ ] Falls back to campaign default limit after deletion

### Test 2.2: Admin Allocations CRUD
**Endpoint:** `/api/spin-wheel/allocations`

#### POST /api/spin-wheel/allocations
- [ ] Creates allocation for user
- [ ] Validates user exists
- [ ] Validates campaign exists
- [ ] Supports optional expires_at and bonus_reason
- [ ] Returns 400 for invalid data

#### GET /api/spin-wheel/allocations?campaign_id={id}
- [ ] Lists allocations for campaign
- [ ] Supports pagination (limit, offset)
- [ ] Filters by period_type if provided
- [ ] Includes user email in response (if available)

#### PUT/DELETE
- [ ] Updates allocated_spins
- [ ] Removes allocation

### Test 2.3: Customer My-Limits API
**Endpoint:** `GET /api/spin-wheel/my-limits`

- [ ] Returns period-based breakdown for current user
- [ ] Returns 401 if not authenticated
- [ ] Response includes: campaign_id, limits
- [ ] Each limit object: {used, bonus, limit, total_available, remaining}
- [ ] Calculates remaining correctly: remaining = total_available - used
- [ ] Only includes active allocations (not expired)

**Sample Response:**
```json
{
  "campaign_id": "123",
  "limits": {
    "daily": {
      "used": 2,
      "bonus": 1,
      "limit": 5,
      "total_available": 6,
      "remaining": 4
    },
    "weekly": {
      "used": 10,
      "bonus": 0,
      "limit": 20,
      "total_available": 20,
      "remaining": 10
    }
  }
}
```

---

## Phase 3: Spin Execution Tests

### Test 3.1: Limit Enforcement During Spin
**Scenario:** User attempts to spin with different limit scenarios

#### 3.1.1 User has remaining spins
- [ ] Spin succeeds
- [ ] Returns limits_remaining breakdown
- [ ] spin_day and period columns updated correctly
- [ ] Spin visible in user_spins_log

**Test Steps:**
1. Create campaign with daily limit = 5
2. User spins once (remaining = 4)
3. Verify response: `{canSpin: true, limits_remaining: {daily: {remaining: 4}}}`

#### 3.1.2 User exhausted daily limit
- [ ] Spin fails with 400 error
- [ ] Error message: "You have reached the daily spin limit (5/5)"
- [ ] limits_remaining shows remaining: 0

**Test Steps:**
1. Create campaign with daily limit = 1
2. User spins once
3. User attempts second spin - should fail

#### 3.1.3 User has bonus allocations
- [ ] Bonus added to available spins
- [ ] Can spin bonus times after limit reached
- [ ] total_available = limit + bonus correctly calculated

**Test Steps:**
1. Daily limit = 2, grant user 3 bonus spins
2. User spins 2 times (hits limit)
3. User spins 3 more times (using bonus) - all succeed
4. Attempt 6th spin - fails

#### 3.1.4 Expired bonus allocations ignored
- [ ] Expired allocations not counted
- [ ] Only non-expired allocations included in total_available

**Test Steps:**
1. Daily limit = 2, grant user 5 bonus spins expiring yesterday
2. Try to spin 3 times - 3rd spin should fail (limit reached)

#### 3.1.5 Multiple periods active
- [ ] Daily limit enforced on daily spin count
- [ ] Weekly limit enforced on weekly spin count
- [ ] Monthly limit independent from daily
- [ ] User can hit daily limit but still have weekly spins available

**Test Steps:**
1. Set daily limit = 1, weekly limit = 3
2. User spins twice same day - 2nd fails (daily limit)
3. Next day, user spins again - succeeds (new daily period)
4. Total spins = 2, within weekly limit = 3

---

## Phase 4: Period Boundary Tests

### Test 4.1: Daily Boundary
**Objective:** Verify daily periods reset at UTC midnight

- [ ] Spin at 23:58 UTC and 00:02 UTC count toward different periods
- [ ] period_start_date = spin_date (YYYY-MM-DD)
- [ ] period_end_date = spin_date
- [ ] Limit resets after UTC midnight

**Test Steps:**
1. Mock time to 2026-03-19 23:55 UTC
2. User spins - recorded as period_start_date: 2026-03-19
3. Mock time to 2026-03-20 00:05 UTC
4. User spins - recorded as period_start_date: 2026-03-20 (new period)
5. Verify both spins visible but counted in different periods

### Test 4.2: Weekly Boundary
**Objective:** Verify weekly periods are rolling 7 days

- [ ] Weekly period = last 7 calendar days (rolling window)
- [ ] Resets automatically after 7 days
- [ ] Not tied to calendar week (Mon-Sun)

### Test 4.3: Monthly Boundary
**Objective:** Verify monthly periods reset on 1st of month

- [ ] Period starts on day 1 of month
- [ ] Resets on 1st of next month
- [ ] All days in same month count toward same monthly limit

---

## Phase 5: Admin Dashboard Tests

### Test 5.1: Limits Page (`/dashboard/spin-wheel/limits`)
- [ ] Campaign selector dropdown works
- [ ] Lists all active policies for selected campaign
- [ ] Can add new policy (form validation)
- [ ] Can edit existing policy (limit_count only)
- [ ] Can delete policy
- [ ] UI shows period type labels clearly
- [ ] Info box explains limit mechanics

### Test 5.2: Allocations Page (`/dashboard/spin-wheel/allocations`)
- [ ] Campaign selector works
- [ ] Email search finds users
- [ ] Can grant bonus spins
- [ ] Allocation table displays all records
- [ ] Can set expiry date
- [ ] Can delete allocation
- [ ] Shows allocation list with email, period, spins, reason, expiry

### Test 5.3: Navigation
- [ ] All three pages accessible: Configuration, Limits, Bonus Spins
- [ ] Active tab highlighted
- [ ] Navigation component visible on all pages

---

## Phase 6: Customer UI Tests

### Test 6.1: Account Spin Page (`/account/spin`)
- [ ] Loads and displays limits breakdown
- [ ] Shows period cards (Daily, Weekly, Monthly)
- [ ] Progress bars display correctly
- [ ] Displays remaining, bonus, used spins correctly
- [ ] Button disabled when no spins available
- [ ] Button enabled when spins available
- [ ] Error message shown if API fails
- [ ] Loads on page mount

**Scenarios to test:**
1. User has 3/5 daily spins remaining → shows correctly
2. User has 0/5 daily spins remaining → button disabled
3. User has bonus allocations → "Bonus: +3" displayed
4. User has expired bonus → not included in total

---

## Phase 7: Edge Cases & Error Handling

### Test 7.1: Concurrent Spin Attempts
**Objective:** Race conditions don't allow exceeding limits

- [ ] Two simultaneous spin requests for same user
- [ ] Only one succeeds (database constraint)
- [ ] Both receive correct limitsRemaining

**Approach:** Use load testing tool to hit endpoint rapidly

### Test 7.2: Missing Campaign
- [ ] API returns 404 if campaign inactive
- [ ] API returns 404 if campaign deleted
- [ ] Customer page shows error message

### Test 7.3: Invalid Transitions
- [ ] Cannot delete policy if spin log references it
- [ ] Cannot revoke allocation if already used (use_spins > 0)

### Test 7.4: Timezone Handling
- [ ] Functions use UTC internally
- [ ] Display converts to user timezone (if needed)
- [ ] Period boundaries calculated correctly in all timezones

---

## Test Execution Checklist

### Pre-Testing Setup
- [ ] Run all 5 migrations in order
- [ ] Verify backfill completed
- [ ] Create test campaign with mixed policies
- [ ] Create test user accounts
- [ ] Grant some test allocations

### Testing Order
1. **Schema Tests** (1.1 - 1.3)
2. **API Tests** (2.1 - 2.3)
3. **Execution Tests** (3.1)
4. **Period Tests** (4.1 - 4.3)
5. **UI Tests** (5.1 - 6.1)
6. **Edge Cases** (7.1 - 7.4)

### Sign-off
- [ ] All schema tests passing
- [ ] All API tests passing
- [ ] All execution tests passing
- [ ] All period tests passing
- [ ] All UI tests passing
- [ ] All edge cases handled
- [ ] Ready for production deployment

---

## Rollback Plan

If critical issues found:
1. Run: `supabase migration rollback --steps 5` to revert all 5 migrations
2. Data in `user_spins_log` may lose period columns
3. Recreate policies after data recovery

---

## Performance Benchmarks

### Target Metrics
- [ ] Spin execution API response: < 200ms
- [ ] My-limits API response: < 100ms
- [ ] Admin policy CRUD: < 150ms
- [ ] Support 100 concurrent spins/minute

### Load Test
```bash
# Using ApacheBench (ab) or similar
ab -n 1000 -c 50 -H "Authorization: Bearer $TOKEN" \
  http://localhost:3000/api/spin-wheel/execute
```

