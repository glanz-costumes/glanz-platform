# Edge Functions Deployment Status

## ✅ Successfully Deployed

Both Edge Functions have been deployed to your Supabase project:

1. **`apply-rewards`** - Credits reward points when orders are delivered
2. **`admin-settlement`** - Creates settlement batches atomically

**Project Reference**: `nprkkrillxhgedgiajtc`  
**Dashboard**: https://supabase.com/dashboard/project/nprkkrillxhgedgiajtc/functions

## 🔧 Required Setup

### 1. Set Environment Variables (Secrets)

Go to Supabase Dashboard → Edge Functions → Secrets and add:

```
SUPABASE_URL=https://nprkkrillxhgedgiajtc.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here
```

**How to get Service Role Key:**
1. Go to Supabase Dashboard → Settings → API
2. Copy the `service_role` key (NOT the `anon` key)
3. Paste it as `SUPABASE_SERVICE_ROLE_KEY` in Edge Functions secrets

**⚠️ IMPORTANT**: Never expose the service role key to client-side code!

### 2. Verify Functions are Working

You can test the functions from the Supabase Dashboard:
1. Go to Edge Functions → `apply-rewards` or `admin-settlement`
2. Click "Invoke" to test (you'll need to provide the required JSON body)

### 3. Update Next.js Environment Variables

Make sure your `.env.local` (or production env vars) has:

```env
NEXT_PUBLIC_SUPABASE_URL=https://nprkkrillxhgedgiajtc.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here
```

## 📝 Function Details

### `apply-rewards`

**Endpoint**: `https://nprkkrillxhgedgiajtc.supabase.co/functions/v1/apply-rewards`

**Method**: POST

**Body**:
```json
{
  "order_id": "uuid-of-order"
}
```

**Usage**: Called automatically when order status changes to "delivered"

### `admin-settlement`

**Endpoint**: `https://nprkkrillxhgedgiajtc.supabase.co/functions/v1/admin-settlement`

**Method**: POST

**Body**:
```json
{
  "vendor_id": "uuid-of-vendor",
  "settlement_period_start": "2025-01-01",
  "settlement_period_end": "2025-01-31",
  "admin_id": "uuid-of-admin-user"
}
```

**Usage**: Called from admin API route when creating settlements

## 🔄 Redeploying Functions

If you need to update the functions:

```bash
cd "c:\Supportta Projects\Glanz Costumes\glanz-platform"
npx supabase functions deploy apply-rewards --project-ref nprkkrillxhgedgiajtc
npx supabase functions deploy admin-settlement --project-ref nprkkrillxhgedgiajtc
```

## 📊 Monitoring

Monitor function performance in Supabase Dashboard:
- Function invocations
- Error rates
- Execution time
- Logs

## ✅ Next Steps

1. ✅ Functions deployed
2. ⏳ Set environment variables in Supabase Dashboard
3. ⏳ Test functions from dashboard
4. ⏳ Verify integration with Next.js API routes
