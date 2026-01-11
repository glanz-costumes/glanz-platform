# Setting Edge Function Secrets - Step by Step Guide

## Quick Setup (5 minutes)

### Step 1: Access Supabase Dashboard
1. Go to: https://supabase.com/dashboard/project/nprkkrillxhgedgiajtc/functions
2. Make sure you're logged in

### Step 2: Set Secrets for `apply-rewards` Function

1. Click on **`apply-rewards`** function
2. Go to **Settings** tab
3. Scroll to **Secrets** section
4. Click **Add Secret** button
5. Add these two secrets:

   **Secret 1:**
   - **Name**: `DB_URL`
   - **Value**: `https://dekelkpmdmskcewkwmqb.supabase.co`
   - Click **Save**

   **Secret 2:**
   - **Name**: `SERVICE_KEY`
   - **Value**: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRla2Vsa3BtZG1za2Nld2t3bXFiIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2NzAyMDMyNiwiZXhwIjoyMDgyNTk2MzI2fQ.5MoHKZF3GDyvRRJ25rOFEWGSX0DRKdIuDq3vP53BG84`
   - Click **Save**

### Step 3: Set Secrets for `admin-settlement` Function

1. Go back to Functions list
2. Click on **`admin-settlement`** function
3. Go to **Settings** tab
4. Scroll to **Secrets** section
5. Click **Add Secret** button
6. Add the same two secrets:

   **Secret 1:**
   - **Name**: `DB_URL`
   - **Value**: `https://dekelkpmdmskcewkwmqb.supabase.co`
   - Click **Save**

   **Secret 2:**
   - **Name**: `SERVICE_KEY`
   - **Value**: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRla2Vsa3BtZG1za2Nld2t3bXFiIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2NzAyMDMyNiwiZXhwIjoyMDgyNTk2MzI2fQ.5MoHKZF3GDyvRRJ25rOFEWGSX0DRKdIuDq3vP53BG84`
   - Click **Save**

### Step 4: Verify Secrets Are Set

After setting secrets, you should see:
- `DB_URL` in the secrets list
- `SERVICE_KEY` in the secrets list (value will be masked)

## Alternative: Using Supabase CLI (if you have proper access token)

If you have a Supabase access token in the format `sbp_...`, you can use:

```bash
cd "c:\Supportta Projects\Glanz Costumes\glanz-platform\apps\web-admin"

# Set access token
$env:SUPABASE_ACCESS_TOKEN="your_sbp_token_here"

# Set secrets for all functions
npx supabase secrets set DB_URL=https://dekelkpmdmskcewkwmqb.supabase.co --project-ref nprkkrillxhgedgiajtc
npx supabase secrets set SERVICE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRla2Vsa3BtZG1za2Nld2t3bXFiIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2NzAyMDMyNiwiZXhwIjoyMDgyNTk2MzI2fQ.5MoHKZF3GDyvRRJ25rOFEWGSX0DRKdIuDq3vP53BG84 --project-ref nprkkrillxhgedgiajtc
```

**To get proper access token:**
1. Go to Supabase Dashboard → Account Settings → Access Tokens
2. Create a new token (format: `sbp_...`)
3. Use that token with the CLI

## Testing After Setup

Once secrets are set, test the functions:

1. **Test apply-rewards**: 
   - Go to admin panel
   - Update an order status to "delivered"
   - Check function logs in Supabase Dashboard

2. **Test admin-settlement**:
   - Go to admin panel → Settlements
   - Create a new settlement
   - Check function logs in Supabase Dashboard

## Troubleshooting

- **Function returns 500 error**: Secrets not set correctly
- **Function returns "Service role key not configured"**: `SERVICE_KEY` secret missing
- **Function can't connect to database**: `DB_URL` secret missing or incorrect

## Security Notes

✅ Secrets are encrypted and stored securely by Supabase  
✅ Secrets are only accessible within the Edge Function runtime  
✅ Never commit secrets to git or expose them in client-side code
