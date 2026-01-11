# Edge Functions Setup Complete ✅

## Deployment Status

Both Edge Functions have been successfully deployed from `apps/web-admin` directory:

1. **`apply-rewards`** - ACTIVE (Version 3)
   - Endpoint: `https://nprkkrillxhgedgiajtc.supabase.co/functions/v1/apply-rewards`
   - Purpose: Credits reward points when orders are delivered

2. **`admin-settlement`** - ACTIVE (Version 3)
   - Endpoint: `https://nprkkrillxhgedgiajtc.supabase.co/functions/v1/admin-settlement`
   - Purpose: Creates settlement batches atomically

## Required: Set Secrets in Supabase Dashboard

⚠️ **CRITICAL**: You must set the secrets for both functions to work:

1. Go to: https://supabase.com/dashboard/project/nprkkrillxhgedgiajtc/functions

2. For **each function** (`apply-rewards` and `admin-settlement`):
   - Click on the function name
   - Go to **Settings** → **Secrets**
   - Click **Add Secret** and add:

   **Secret 1:**
   - Name: `DB_URL`
   - Value: `https://dekelkpmdmskcewkwmqb.supabase.co`

   **Secret 2:**
   - Name: `SERVICE_KEY`
   - Value: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRla2Vsa3BtZG1za2Nld2t3bXFiIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2NzAyMDMyNiwiZXhwIjoyMDgyNTk2MzI2fQ.5MoHKZF3GDyvRRJ25rOFEWGSX0DRKdIuDq3vP53BG84`

3. Click **Save** for each secret

## Environment Variables for Next.js App

Create `.env.local` in `apps/web-admin`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://dekelkpmdmskcewkwmqb.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRla2Vsa3BtZG1za2Nld2t3bXFiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjcwMjAzMjYsImV4cCI6MjA4MjU5NjMyNn0.xskf2l6wZaMiPB_TmiTb8vSJ9KSBdxO0oERZ43w9rPw
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRla2Vsa3BtZG1za2Nld2t3bXFiIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2NzAyMDMyNiwiZXhwIjoyMDgyNTk2MzI2fQ.5MoHKZF3GDyvRRJ25rOFEWGSX0DRKdIuDq3vP53BG84
```

## Testing

After setting secrets, test the functions:

1. **Test apply-rewards**: Update an order status to "delivered" from admin panel
2. **Test admin-settlement**: Create a new settlement from admin panel

## Redeploying (if needed)

From `apps/web-admin` directory:

```bash
cd "c:\Supportta Projects\Glanz Costumes\glanz-platform\apps\web-admin"

# Deploy apply-rewards
npx supabase functions deploy apply-rewards --project-ref nprkkrillxhgedgiajtc

# Deploy admin-settlement
npx supabase functions deploy admin-settlement --project-ref nprkkrillxhgedgiajtc
```

## Security Notes

- ✅ Service role key is stored securely in Edge Function secrets (not exposed to client)
- ✅ Next.js API routes use service role key from server-side only
- ⚠️ Never commit `.env.local` to git
- ⚠️ Never expose service role key in client-side code
