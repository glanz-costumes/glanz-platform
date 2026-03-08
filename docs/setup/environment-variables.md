# Environment Variables Setup Guide

This guide shows you what environment variables to create for each application.

## 📋 Quick Setup

1. Copy the content below for each app
2. Create `.env.local` file in each app directory
3. Fill in your Supabase credentials

## 🔑 Getting Supabase Credentials

1. Go to your Supabase project: https://supabase.com/dashboard
2. Navigate to **Settings** → **API**
3. Copy:
   - **Project URL**: `https://xxxxx.supabase.co`
   - **anon/public key**: `eyJhbGc...` (starts with `eyJ`)

---

## Customer Web App

**File**: `apps/web-customer/.env.local`

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here

# Application Configuration
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_APP_NAME=Glanz Costumes
NEXT_PUBLIC_APP_ENV=development
```

---

## Vendor Web App

**File**: `apps/web-vendor/.env.local`

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here

# Application Configuration
NEXT_PUBLIC_APP_URL=http://localhost:3001
NEXT_PUBLIC_APP_NAME=Glanz Vendor Portal
NEXT_PUBLIC_APP_ENV=development
```

---

## Admin Web App

**File**: `apps/web-admin/.env.local`

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here

# Application Configuration
NEXT_PUBLIC_APP_URL=http://localhost:3002
NEXT_PUBLIC_APP_NAME=Glanz Admin Panel
NEXT_PUBLIC_APP_ENV=development

# Razorpay (same keys as web-customer / Edge; used for admin-created orders and payment links)
RAZORPAY_KEY_ID=your-razorpay-key-id
RAZORPAY_KEY_SECRET=your-razorpay-key-secret
```

---

## Root (Optional)

**File**: `.env.local` (at project root)

```env
# Shared Supabase Configuration
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_ANON_KEY=your-anon-key-here
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here

# Development Configuration
NODE_ENV=development
```

---

## 🔒 Security Notes

- ✅ **Never commit** `.env.local` files to git
- ✅ `.env.local` is already in `.gitignore`
- ✅ Use `anon` key in client-side code
- ✅ Keep `service_role` key secret (server-side only)

## ✅ Verification

After creating the files, verify they work:

```bash
# Start customer app
cd apps/web-customer
npm run dev

# Should start without errors
# Check browser console for any Supabase connection errors
```

---

## 📝 Template Files

If you want to create `.env.example` files (for documentation):

1. Create `apps/web-customer/.env.example`
2. Copy the content from above
3. Replace actual values with placeholders
4. Commit to git (`.env.example` files are safe to commit)

