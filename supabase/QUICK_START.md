# Quick Start Guide - Testing Migrations

## Prerequisites

1. **Docker Desktop** must be installed and running
   - Download from: https://www.docker.com/products/docker-desktop
   - Start Docker Desktop before proceeding

2. **Supabase CLI** is already installed as a dev dependency

## Steps to Test Migrations

### Step 1: Start Docker Desktop

Make sure Docker Desktop is running. You should see the Docker icon in your system tray.

### Step 2: Start Supabase

```bash
npm run supabase:start
# or
npx supabase start
```

**First time setup:**
- This will download Docker images (~2-3 GB)
- Takes 5-10 minutes on first run
- Subsequent starts are much faster

### Step 3: Apply Migrations

```bash
npm run supabase:reset
# or
npx supabase db reset
```

This will:
- ✅ Drop all existing tables
- ✅ Run all migrations in order:
  - `20250101000000_initial_schema.sql` - Creates all tables
  - `20250101000001_rls_policies.sql` - Sets up security policies
  - `20250101000002_seed_data.sql` - Seeds categories
- ✅ Apply seed data

### Step 4: Verify Setup

1. **Open Supabase Studio**
   - URL: http://localhost:54323
   - No login required for local development

2. **Check Tables**
   - Navigate to **Table Editor**
   - Verify 12 tables are created:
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

3. **Check Categories**
   - Navigate to **categories** table
   - Verify 44 categories are seeded
   - Check parent-child relationships

4. **Check RLS Policies**
   - Navigate to **Authentication** → **Policies**
   - Verify RLS is enabled on all tables
   - Check policy count (should be 30+ policies)

### Step 5: Generate TypeScript Types (Optional)

```bash
npx supabase gen types typescript --local > packages/contracts/src/database-generated.ts
```

This generates types directly from your database schema.

## Useful Commands

```bash
# Check Supabase status
npm run supabase:status

# View logs
npx supabase logs

# Stop Supabase
npm run supabase:stop

# Reset database (apply all migrations)
npm run supabase:reset

# Create new migration
npx supabase migration new migration_name
```

## Troubleshooting

### Docker Not Running
- **Error**: `Docker Desktop is a prerequisite`
- **Solution**: Start Docker Desktop and wait for it to fully start

### Port Already in Use
- **Error**: Port conflicts
- **Solution**: Stop other services using ports 54321-54329, or modify `supabase/config.toml`

### Migration Errors
- Check the error message in the terminal
- Review the migration SQL files
- Fix syntax errors and run `npm run supabase:reset` again

### Database Connection Issues
- Ensure Supabase is running: `npm run supabase:status`
- Check Docker is running
- Try restarting: `npm run supabase:stop && npm run supabase:start`

## Next Steps After Verification

Once migrations are verified:

1. ✅ Create test users via Supabase Studio
2. ✅ Test RLS policies with different user roles
3. ✅ Set up environment variables in apps
4. ✅ Generate TypeScript types from database
5. ✅ Start building the application

## Access Points

After starting Supabase:

| Service | URL | Description |
|---------|-----|-------------|
| **Supabase Studio** | http://localhost:54323 | Database management UI |
| **API** | http://localhost:54321 | REST API endpoint |
| **GraphQL** | http://localhost:54321/graphql/v1 | GraphQL endpoint |
| **Inbucket** | http://localhost:54324 | Email testing interface |
| **Realtime** | ws://localhost:4000 | WebSocket endpoint |

## Database Credentials

Local development credentials (auto-generated):

- **Database URL**: `postgresql://postgres:postgres@localhost:54322/postgres`
- **API URL**: `http://localhost:54321`
- **Anon Key**: Check with `npx supabase status`
- **Service Role Key**: Check with `npx supabase status`

To view credentials:
```bash
npx supabase status
```

