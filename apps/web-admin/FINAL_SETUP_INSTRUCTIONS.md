# Final Setup Instructions - Edge Functions Secrets

## ✅ Edge Functions Status

Both functions are **DEPLOYED and ACTIVE**:
- `apply-rewards` (Version 3)
- `admin-settlement` (Version 3)

## ⚠️ CRITICAL: Set Secrets via Dashboard (Required)

The CLI doesn't have permissions to set secrets. **You must set them manually in the Supabase Dashboard:**

### Quick Steps:

1. **Go to Functions Dashboard:**
   https://supabase.com/dashboard/project/nprkkrillxhgedgiajtc/functions

2. **For `apply-rewards` function:**
   - Click on **`apply-rewards`**
   - Go to **Settings** tab
   - Scroll to **Secrets** section
   - Click **"Add Secret"**
   - Add **TWO secrets**:

     **Secret 1:**
     ```
     Name: DB_URL
     Value: https://dekelkpmdmskcewkwmqb.supabase.co
     ```

     **Secret 2:**
     ```
     Name: SERVICE_KEY
     Value: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRla2Vsa3BtZG1za2Nld2t3bXFiIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2NzAyMDMyNiwiZXhwIjoyMDgyNTk2MzI2fQ.5MoHKZF3GDyvRRJ25rOFEWGSX0DRKdIuDq3vP53BG84
     ```

3. **For `admin-settlement` function:**
   - Go back to Functions list
   - Click on **`admin-settlement`**
   - Go to **Settings** tab
   - Scroll to **Secrets** section
   - Click **"Add Secret"**
   - Add the **SAME TWO secrets** as above:
     - `DB_URL` = `https://dekelkpmdmskcewkwmqb.supabase.co`
     - `SERVICE_KEY` = `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...` (full key above)

## 📝 Next.js Environment Variables

Create `.env.local` file in `apps/web-admin/` with:

```env
NEXT_PUBLIC_SUPABASE_URL=https://dekelkpmdmskcewkwmqb.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRla2Vsa3BtZG1za2Nld2t3bXFiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjcwMjAzMjYsImV4cCI6MjA4MjU5NjMyNn0.xskf2l6wZaMiPB_TmiTb8vSJ9KSBdxO0oERZ43w9rPw
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRla2Vsa3BtZG1za2Nld2t3bXFiIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2NzAyMDMyNiwiZXhwIjoyMDgyNTk2MzI2fQ.5MoHKZF3GDyvRRJ25rOFEWGSX0DRKdIuDq3vP53BG84
```

## ✅ Verification Checklist

After setting secrets:

- [ ] `apply-rewards` function has `DB_URL` secret set
- [ ] `apply-rewards` function has `SERVICE_KEY` secret set
- [ ] `admin-settlement` function has `DB_URL` secret set
- [ ] `admin-settlement` function has `SERVICE_KEY` secret set
- [ ] `.env.local` file created in `apps/web-admin/`
- [ ] Test: Update order to "delivered" status (should trigger `apply-rewards`)
- [ ] Test: Create settlement from admin panel (should trigger `admin-settlement`)

## 🚀 Testing

Once secrets are set:

1. **Test apply-rewards:**
   - Go to admin panel → Orders
   - Open an order
   - Change status to "delivered"
   - Check function logs in Supabase Dashboard → Functions → `apply-rewards` → Logs

2. **Test admin-settlement:**
   - Go to admin panel → Settlements
   - Click "Create New Settlement"
   - Fill in vendor and date range
   - Submit
   - Check function logs in Supabase Dashboard → Functions → `admin-settlement` → Logs

## 📊 Function Endpoints

- **apply-rewards**: `https://nprkkrillxhgedgiajtc.supabase.co/functions/v1/apply-rewards`
- **admin-settlement**: `https://nprkkrillxhgedgiajtc.supabase.co/functions/v1/admin-settlement`

## 🔒 Security Notes

- ✅ Secrets are encrypted by Supabase
- ✅ Secrets only accessible within Edge Function runtime
- ⚠️ Never commit `.env.local` to git
- ⚠️ Never expose service role key in client-side code

---

**Status**: Functions deployed ✅ | Secrets need to be set in Dashboard ⏳
