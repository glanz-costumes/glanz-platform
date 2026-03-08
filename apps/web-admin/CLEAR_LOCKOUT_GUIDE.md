# How to Clear Login Lockout

You're getting a 429 (Too Many Requests) error because the rate limiter has locked your account after too many failed login attempts.

## Quick Fix Options

### Option 1: Wait for Lockout to Expire
- **Development:** 5 minutes
- **Production:** 15 minutes

### Option 2: Clear Lockout via API (Recommended for Development)

Run this in your browser console or use curl:

```bash
# In development, no auth needed
curl -X POST http://localhost:3000/api/auth/clear-lockout \
  -H "Content-Type: application/json" \
  -d '{"email": "your-email@example.com"}'
```

Or in browser console:
```javascript
fetch('/api/auth/clear-lockout', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email: 'your-email@example.com' })
}).then(r => r.json()).then(console.log);
```

### Option 3: Clear Lockout via SQL (Direct Database Access)

If you have direct database access, run this SQL:

```sql
-- Clear lockout for specific email
UPDATE public.login_attempts
SET lockout_until = NULL, attempt_count = 0
WHERE email = 'your-email@example.com';

-- Or clear all lockouts (use with caution)
UPDATE public.login_attempts
SET lockout_until = NULL, attempt_count = 0
WHERE lockout_until IS NOT NULL;
```

### Option 4: Delete All Login Attempts (Nuclear Option)

```sql
-- Delete all login attempts (use with caution)
DELETE FROM public.login_attempts;
```

## Rate Limit Settings (Now More Lenient in Development)

### Development Mode:
- **Max attempts per window:** 10 (was 3)
- **Max total attempts:** 10 (was 5)
- **Lockout duration:** 5 minutes (was 15 minutes)

### Production Mode:
- **Max attempts per window:** 3
- **Max total attempts:** 5
- **Lockout duration:** 15 minutes

## Prevention Tips

1. **Double-check credentials** before submitting
2. **Wait a moment** if you get an error - don't spam the login button
3. **Use password manager** to avoid typos
4. **Clear browser cache** if CSRF token issues occur

## After Clearing Lockout

1. Refresh the login page
2. Make sure you have the correct email and password
3. Try logging in again

The rate limits are now more lenient in development mode, so you should have fewer issues going forward.
