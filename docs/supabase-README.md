# Supabase Backend

This directory contains the Supabase backend configuration, migrations, and Edge Functions for the Glanz Platform.

## 🎯 Quick Start Options

**Choose your setup method:**

- 🌐 **[Use Supabase Cloud (Recommended)](./supabase-CLOUD_SETUP.md)** - No Docker needed, use the web SQL Editor
- 💻 **[Use Local Supabase](./supabase-QUICK_START.md)** - Requires Docker, full local development

**Most developers prefer Supabase Cloud** - it's easier and production-ready from day one!

## 📁 Directory Structure

```
supabase/
├── config.toml          # Supabase local development configuration
├── migrations/          # Database migrations (SQL files)
│   ├── 20250101000000_initial_schema.sql
│   ├── 20250101000001_rls_policies.sql
│   └── 20250101000002_seed_data.sql
├── functions/           # Edge Functions (serverless functions)
└── README.md           # This file
```

## 🚀 Getting Started

### Prerequisites

1. Install [Supabase CLI](https://supabase.com/docs/guides/cli)
   ```bash
   npm install -g supabase
   ```

2. Login to Supabase
   ```bash
   supabase login
   ```

### Local Development Setup

1. **Initialize Supabase** (if not already done)
   ```bash
   supabase init
   ```

2. **Start local Supabase**
   ```bash
   supabase start
   ```
   
   This will start:
   - PostgreSQL database (port 54322)
   - Supabase API (port 54321)
   - Supabase Studio (port 54323)
   - Realtime server (port 4000)
   - Inbucket (email testing, port 54324)

3. **Access Supabase Studio**
   - Open http://localhost:54323
   - Use the credentials shown in the terminal

4. **Run Migrations**
   ```bash
   # Apply all migrations
   supabase db reset
   
   # Or apply specific migration
   supabase migration up
   ```

5. **Stop local Supabase**
   ```bash
   supabase stop
   ```

## 📊 Database Migrations

### Migration Files

1. **`20250101000000_initial_schema.sql`**
   - Creates all core database tables
   - Sets up enums, indexes, and triggers
   - Includes helper functions for order numbers, stock management, etc.

2. **`20250101000001_rls_policies.sql`**
   - Enables Row Level Security (RLS) on all tables
   - Creates security policies for multi-tenant data isolation
   - Defines access rules for customers, vendors, and admins

3. **`20250101000002_seed_data.sql`**
   - Seeds initial category data
   - Includes costume categories for all event types
   - Ready-to-use category structure

### Running Migrations

```bash
# Apply all pending migrations
supabase migration up

# Reset database and reapply all migrations
supabase db reset

# Create a new migration
supabase migration new migration_name

# Check migration status
supabase migration list
```

### Migration Best Practices

- ✅ Always test migrations locally first
- ✅ Use transactions where possible
- ✅ Never modify existing migrations (create new ones)
- ✅ Use descriptive migration names
- ✅ Include rollback instructions in comments if needed

## 🔒 Row Level Security (RLS)

All tables have RLS enabled to ensure data isolation:

- **Customers** can only access their own data
- **Vendors** can only access their own vendor data
- **Admins** have read access to all data
- **Public** can view active products and categories

See `20250101000001_rls_policies.sql` for detailed policies.

## 🧪 Testing

### Test Data

You can create test data using SQL:

```sql
-- Create a test customer
INSERT INTO auth.users (id, email, encrypted_password)
VALUES (
  gen_random_uuid(),
  'customer@test.com',
  crypt('password123', gen_salt('bf'))
);

-- Create a test vendor
INSERT INTO public.vendors (user_id, store_name, store_slug, status)
VALUES (
  (SELECT id FROM auth.users WHERE email = 'vendor@test.com'),
  'Test Costume Shop',
  'test-costume-shop',
  'active'
);
```

### Test OTP

For local development, use the test OTP: `123456`

## 🔧 Edge Functions

Edge Functions are serverless functions that run on Supabase's edge network.

### Creating an Edge Function

```bash
# Create a new function
supabase functions new function_name

# Deploy function
supabase functions deploy function_name

# Test locally
supabase functions serve function_name
```

### Function Structure

```
functions/
└── function_name/
    ├── index.ts        # Function code
    └── README.md       # Function documentation
```

## 📦 Storage Buckets

Create storage buckets for:

- **product-images**: Product photos
- **vendor-logos**: Vendor store logos
- **vendor-banners**: Vendor store banners
- **review-images**: Customer review images

### Creating Buckets

```sql
-- Create bucket via SQL
INSERT INTO storage.buckets (id, name, public)
VALUES ('product-images', 'product-images', true);

-- Or use Supabase Dashboard
```

## 🔐 Environment Variables

For production, set these in Supabase Dashboard:

- `SUPABASE_URL`: Your Supabase project URL
- `SUPABASE_ANON_KEY`: Your Supabase anon key
- `SUPABASE_SERVICE_ROLE_KEY`: Service role key (for Edge Functions only)

## 📚 Resources

- [Supabase Documentation](https://supabase.com/docs)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- [Row Level Security Guide](https://supabase.com/docs/guides/auth/row-level-security)
- [Edge Functions Guide](https://supabase.com/docs/guides/functions)

## 🐛 Troubleshooting

### Migration Errors

```bash
# Check migration status
supabase migration list

# Reset and start fresh
supabase db reset
```

### Connection Issues

```bash
# Restart Supabase
supabase stop
supabase start
```

### RLS Policy Issues

- Check that policies are correctly applied: `SELECT * FROM pg_policies;`
- Verify user roles: `SELECT id, email, role FROM public.users;`
- Test with different user contexts

## 📝 Notes

- Always backup production database before running migrations
- Test migrations in staging environment first
- Use transactions for complex migrations
- Document any breaking changes in migration files

