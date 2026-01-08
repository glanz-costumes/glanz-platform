# Environment Variables Setup Guide

## Required Environment Variables

Create a `.env.local` file in `apps/web-customer/` with the following variables:

```env
# Supabase Configuration (REQUIRED)
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here

# Application Configuration (OPTIONAL)
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_APP_NAME=Glanz Costumes
NEXT_PUBLIC_APP_ENV=development
```

## Getting Supabase Credentials

1. Go to your Supabase project: https://supabase.com/dashboard
2. Navigate to **Settings** → **API**
3. Copy:
   - **Project URL**: Use this for `NEXT_PUBLIC_SUPABASE_URL`
   - **anon/public key**: Use this for `NEXT_PUBLIC_SUPABASE_ANON_KEY`

## Important Notes

- **Never commit** `.env.local` to git (it's in .gitignore)
- **Never expose** `SUPABASE_SERVICE_ROLE_KEY` to client-side code
- Use `NEXT_PUBLIC_` prefix only for variables needed in the browser
- After adding/changing env variables, **restart the dev server**

## Common Issues

### Issue: "Missing NEXT_PUBLIC_SUPABASE_URL"
**Solution**: Make sure `.env.local` exists and has the correct variable names

### Issue: Session not persisting
**Solution**: 
- Check that cookies are enabled in browser
- Ensure `secure: false` in development (already configured)
- Check browser console for cookie errors

### Issue: Authentication not working
**Solution**:
- Verify Supabase project is active
- Check Supabase Auth settings for redirect URLs
- Ensure email confirmation settings match your flow
