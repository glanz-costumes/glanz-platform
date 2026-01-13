# 🚨 QUICK FIX: Clear Your Lockout NOW

You're seeing: **"Account locked. Please try again after 8 minute(s)."**

## ⚡ FASTEST: Use Supabase SQL Editor

1. **Open Supabase Dashboard** → Your Project → **SQL Editor**
2. **Copy and paste this SQL** (replace `YOUR_EMAIL` with your actual email):

```sql
UPDATE public.login_attempts
SET lockout_until = NULL, attempt_count = 0
WHERE email = 'YOUR_EMAIL@example.com';
```

3. **Click "Run"**
4. **Refresh your login page** and try again!

---

## 🔧 Alternative: Clear ALL Lockouts

If you want to clear everything (development only):

```sql
UPDATE public.login_attempts
SET lockout_until = NULL, attempt_count = 0;
```

---

## ✅ After Clearing

1. **Refresh** the login page
2. **Login** with your credentials
3. **Done!** 🎉

---

## 📝 Note

Rate limits are now **more lenient**:
- **Development:** 10 attempts (was 3), 5 min lockout (was 15 min)
- **Production:** 5 attempts, 15 min lockout

This should prevent future lockouts!
