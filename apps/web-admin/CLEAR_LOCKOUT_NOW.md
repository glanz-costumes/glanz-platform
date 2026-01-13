# 🚨 Clear Lockout IMMEDIATELY

You're locked out. Here are **3 ways** to clear it right now:

## ⚡ Option 1: Run Script (Easiest)

```bash
npx tsx apps/web-admin/scripts/clear-lockout-direct.ts YOUR_EMAIL@example.com
```

Replace `YOUR_EMAIL@example.com` with your actual email.

## 🗄️ Option 2: SQL in Supabase Dashboard (Fastest)

1. Go to your Supabase dashboard
2. Navigate to **SQL Editor**
3. Run this SQL (replace the email):

```sql
UPDATE public.login_attempts
SET lockout_until = NULL, attempt_count = 0
WHERE email = 'YOUR_EMAIL@example.com';
```

4. Click **Run**
5. Try logging in again!

## 🔧 Option 3: Clear ALL Lockouts (Nuclear Option)

If you want to clear ALL lockouts for everyone:

```sql
UPDATE public.login_attempts
SET lockout_until = NULL, attempt_count = 0
WHERE lockout_until IS NOT NULL;
```

**⚠️ Warning:** This clears all lockouts. Use only in development.

---

## ✅ After Clearing

1. **Refresh** the login page
2. **Try logging in** again
3. The rate limits are now **more lenient** (10 attempts in dev vs 3 before)

---

## 🛡️ Prevention

The rate limits are now:
- **Development:** 10 attempts, 5 min lockout
- **Production:** 5 attempts, 15 min lockout

This should prevent future lockouts during development!
