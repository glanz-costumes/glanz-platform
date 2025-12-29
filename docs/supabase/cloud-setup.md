# Supabase Cloud Setup Guide

You can use Supabase Cloud (hosted) instead of local development. This is often easier and doesn't require Docker.

## 🚀 Quick Setup with Supabase Cloud

### Step 1: Create Supabase Project

1. Go to https://supabase.com
2. Sign up / Login
3. Click **"New Project"**
4. Fill in:
   - **Name**: `glanz-platform` (or your preferred name)
   - **Database Password**: Choose a strong password (save it!)
   - **Region**: Choose closest to you (e.g., `Southeast Asia (Singapore)`)
5. Click **"Create new project"**
6. Wait 2-3 minutes for project to be created

### Step 2: Get Your Project Credentials

1. Go to **Settings** → **API**
2. Copy these values (you'll need them for `.env` files):
   - **Project URL**: `https://xxxxx.supabase.co`
   - **anon/public key**: `eyJhbGc...` (starts with `eyJ`)
   - **service_role key**: `eyJhbGc...` (keep this secret!)

### Step 3: Apply Migrations via SQL Editor

1. Go to **SQL Editor** in your Supabase dashboard
2. Click **"New query"**

#### Apply Migration 1: Initial Schema

1. Open `supabase/migrations/20250101000000_initial_schema.sql`
2. Copy the entire contents
3. Paste into SQL Editor
4. Click **"Run"** (or press `Ctrl+Enter`)
5. Wait for it to complete (should show "Success")

#### Apply Migration 2: RLS Policies

1. Open `supabase/migrations/20250101000001_rls_policies.sql`
2. Copy the entire contents
3. Paste into SQL Editor
4. Click **"Run"**
5. Wait for it to complete

#### Apply Migration 3: Seed Data

1. Open `supabase/migrations/20250101000002_seed_data.sql`
2. Copy the entire contents
3. Paste into SQL Editor
4. Click **"Run"**
5. Wait for it to complete

### Step 4: Verify Setup

1. Go to **Table Editor**
2. Check that all 12 tables are created:
   - ✅ users
   - ✅ vendors
   - ✅ vendor_members
   - ✅ categories
   - ✅ products
   - ✅ product_variants
   - ✅ addresses
   - ✅ orders
   - ✅ order_items
   - ✅ payments
   - ✅ reviews
   - ✅ audit_logs

3. Check **categories** table has 44 rows (seed data)

4. Go to **Authentication** → **Policies**
   - Verify RLS is enabled on all tables
   - Check that policies are created

### Step 5: Set Up Environment Variables

Create `.env.local` files in each app with your Supabase credentials:

#### `apps/web-customer/.env.local`
```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGc...
```

#### `apps/web-vendor/.env.local`
```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGc...
```

#### `apps/web-admin/.env.local`
```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGc...
```

## 📝 Alternative: Run All Migrations at Once

You can also combine all migrations into one SQL file:

1. Open all three migration files
2. Copy contents in order:
   - First: `20250101000000_initial_schema.sql`
   - Second: `20250101000001_rls_policies.sql`
   - Third: `20250101000002_seed_data.sql`
3. Paste all into SQL Editor
4. Click **"Run"**

## 🔄 Future Migrations

For future migrations:

1. Create new migration file: `supabase/migrations/YYYYMMDDHHMMSS_description.sql`
2. Copy SQL to Supabase Cloud SQL Editor
3. Run it
4. Commit the migration file to git

## ✅ Benefits of Using Supabase Cloud

- ✅ No Docker required
- ✅ No local setup needed
- ✅ Accessible from anywhere
- ✅ Built-in SQL Editor
- ✅ Automatic backups
- ✅ Easy to share with team
- ✅ Production-ready from day one

## 🔐 Security Notes

- **Never commit** `.env.local` files to git
- **Never share** your `service_role` key
- Use `anon` key in client-side code
- Use `service_role` key only in Edge Functions (server-side)

## 📚 Useful Supabase Cloud Features

- **Table Editor**: Visual database management
- **SQL Editor**: Run queries and migrations
- **Authentication**: User management UI
- **Storage**: File uploads and management
- **Edge Functions**: Deploy serverless functions
- **API Docs**: Auto-generated API documentation
- **Logs**: View application logs

## 🆚 Local vs Cloud

| Feature | Local (CLI) | Cloud |
|---------|-------------|-------|
| Setup | Requires Docker | Just sign up |
| Speed | Fast (no network) | Depends on internet |
| Cost | Free | Free tier available |
| Production | No | Yes |
| Offline | Yes | No |
| Team Access | Local only | Shared |

**Recommendation**: Use **Supabase Cloud** for development and production. Use local only if you need offline development or have specific requirements.

