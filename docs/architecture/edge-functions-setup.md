# Supabase Edge Functions Setup

## Overview

Critical business logic (money flows, rewards, settlements) runs in Supabase Edge Functions for:
- **Atomicity**: All operations in single transactions
- **Security**: Service role key never exposed to client
- **Performance**: Runs close to database
- **Reliability**: Automatic retries and error handling

## Functions

### 1. `apply-rewards`

**Purpose**: Credit reward points when order is delivered

**Trigger**: Called from Next.js API route when order status changes to "delivered"

**Security**: Uses service role key (never exposed to client)

**Flow**:
1. Validate order is delivered
2. Check idempotency (points not already credited)
3. Get/create wallet for customer
4. Fetch active reward rules
5. Calculate points based on rules
6. Create EARN transactions (immutable ledger entries)
7. Return success

**Usage**:
```typescript
// From Next.js API route
const response = await fetch(`${SUPABASE_URL}/functions/v1/apply-rewards`, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "Authorization": `Bearer ${SERVICE_ROLE_KEY}`,
  },
  body: JSON.stringify({ order_id: "..." }),
});
```

### 2. `admin-settlement`

**Purpose**: Create settlement batches for vendors (atomic operation)

**Trigger**: Called from admin API route when creating settlement

**Security**: Admin-only (verified in API route before calling)

**Flow**:
1. Validate vendor exists
2. Check for overlapping pending settlements
3. Fetch orders in period (not yet settled)
4. Calculate settlement amounts (COD vs Online logic)
5. Create settlement record
6. Update orders with settlement_id (atomic)
7. Log audit event
8. Return settlement details

**Usage**:
```typescript
// From Next.js API route
const response = await fetch(`${SUPABASE_URL}/functions/v1/admin-settlement`, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "Authorization": `Bearer ${SERVICE_ROLE_KEY}`,
  },
  body: JSON.stringify({
    vendor_id: "...",
    settlement_period_start: "...",
    settlement_period_end: "...",
    admin_id: "...",
  }),
});
```

## Deployment

### Local Development

```bash
# Install Supabase CLI
npm install -g supabase

# Login
supabase login

# Link to project
supabase link --project-ref your-project-ref

# Deploy function
supabase functions deploy apply-rewards
supabase functions deploy admin-settlement
```

### Environment Variables

Set in Supabase Dashboard → Edge Functions → Secrets:

- `SUPABASE_URL`: Your Supabase project URL
- `SUPABASE_SERVICE_ROLE_KEY`: Service role key (never expose to client)

### Production

Functions auto-deploy when pushed to main branch (if CI/CD configured).

## Security Best Practices

1. **Never expose service role key** to client-side code
2. **Always validate admin access** in API route before calling Edge Function
3. **Use idempotency checks** to prevent duplicate operations
4. **Log all operations** for audit trail
5. **Handle errors gracefully** - don't expose internal details

## Monitoring

Monitor Edge Functions in Supabase Dashboard:
- Function invocations
- Error rates
- Execution time
- Logs

## Future Functions

- `create-order`: Atomic order creation with stock lock
- `verify-payment`: Payment webhook handling
- `process-refund`: Handle refunds and reverse rewards
- `expire-points`: Daily cron to expire reward points
