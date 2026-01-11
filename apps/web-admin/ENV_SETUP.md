# Environment Variables Setup

## Required Environment Variables

Create a `.env.local` file in the `apps/web-admin` directory with the following:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://dekelkpmdmskcewkwmqb.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRla2Vsa3BtZG1za2Nld2t3bXFiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjcwMjAzMjYsImV4cCI6MjA4MjU5NjMyNn0.xskf2l6wZaMiPB_TmiTb8vSJ9KSBdxO0oERZ43w9rPw
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRla2Vsa3BtZG1za2Nld2t3bXFiIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2NzAyMDMyNiwiZXhwIjoyMDgyNTk2MzI2fQ.5MoHKZF3GDyvRRJ25rOFEWGSX0DRKdIuDq3vP53BG84

# Razorpay Configuration (Test Mode)
RAZORPAY_KEY_ID=rzp_test_S257DPqdDVyAHk
RAZORPAY_KEY_SECRET=5QjYXJXkreMQYIbpWKdknTtU
```

## Edge Functions Secrets

The Edge Functions need their own secrets set in the Supabase Dashboard:

1. Go to: https://supabase.com/dashboard/project/nprkkrillxhgedgiajtc/functions
2. For each function (`apply-rewards` and `admin-settlement`):
   - Click on the function
   - Go to Settings → Secrets
   - Add these secrets (use alternative names since `SUPABASE_` prefix is not allowed):
     - `DB_URL` = `https://dekelkpmdmskcewkwmqb.supabase.co`
     - `SERVICE_KEY` = `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRla2Vsa3BtZG1za2Nld2t3bXFiIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2NzAyMDMyNiwiZXhwIjoyMDgyNTk2MzI2fQ.5MoHKZF3GDyvRRJ25rOFEWGSX0DRKdIuDq3vP53BG84`

**Note**: The Edge Functions have been updated to support both naming conventions:
- Primary: `DB_URL` and `SERVICE_KEY` (recommended for Supabase Dashboard)
- Fallback: `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (for compatibility)

## Project References

**Deployed Functions Project**: `nprkkrillxhgedgiajtc`  
**API Keys Project**: `dekelkpmdmskcewkwmqb`

**Note**: The functions are deployed to project `nprkkrillxhgedgiajtc`, but use the API keys from project `dekelkpmdmskcewkwmqb`. Make sure both projects are accessible or update the project references as needed.

## Security Notes

⚠️ **IMPORTANT**: 
- Never commit `.env.local` to git
- Never expose `SUPABASE_SERVICE_ROLE_KEY` to client-side code
- The service role key has full database access - keep it secure
