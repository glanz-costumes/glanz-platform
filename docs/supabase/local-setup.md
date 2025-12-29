# Supabase Setup Guide

## Installing Supabase CLI

### Windows

1. **Using npm (Recommended)**
   ```bash
   npm install -g supabase
   ```

2. **Using Scoop**
   ```bash
   scoop bucket add supabase https://github.com/supabase/scoop-bucket.git
   scoop install supabase
   ```

3. **Using Chocolatey**
   ```bash
   choco install supabase
   ```

### Verify Installation

```bash
supabase --version
```

## Testing Migrations

### Step 1: Login to Supabase

```bash
supabase login
```

This will open a browser window for authentication.

### Step 2: Initialize Supabase (if not already done)

```bash
supabase init
```

This creates the necessary configuration files.

### Step 3: Start Local Supabase

```bash
supabase start
```

This will:
- Download Docker images (if not already present)
- Start PostgreSQL database
- Start Supabase API
- Start Supabase Studio
- Start Realtime server
- Start Inbucket (email testing)

**First time setup may take 5-10 minutes** to download Docker images.

### Step 4: Apply Migrations

```bash
# Reset database and apply all migrations
supabase db reset
```

This will:
- Drop all existing tables
- Run all migrations in order
- Seed initial data

### Step 5: Access Supabase Studio

Open http://localhost:54323 in your browser to access:
- Database tables
- SQL editor
- Authentication users
- Storage buckets
- API documentation

### Step 6: Verify Tables

In Supabase Studio, navigate to **Table Editor** and verify:
- ✅ All 12 tables are created
- ✅ RLS policies are enabled
- ✅ Categories are seeded
- ✅ Indexes are created

## Useful Commands

```bash
# Check migration status
supabase migration list

# Create a new migration
supabase migration new migration_name

# Stop Supabase
supabase stop

# View logs
supabase logs

# Generate TypeScript types from database
supabase gen types typescript --local > ../packages/contracts/src/database-generated.ts
```

## Troubleshooting

### Docker Not Running

If you see Docker errors:
1. Install Docker Desktop: https://www.docker.com/products/docker-desktop
2. Start Docker Desktop
3. Run `supabase start` again

### Port Already in Use

If ports are already in use:
1. Stop Supabase: `supabase stop`
2. Check what's using the ports
3. Modify `supabase/config.toml` to use different ports
4. Start again: `supabase start`

### Migration Errors

If migrations fail:
1. Check the error message
2. Review the migration file
3. Fix the SQL syntax
4. Reset: `supabase db reset`

## Next Steps

After successful migration:

1. **Generate TypeScript Types**
   ```bash
   supabase gen types typescript --local > ../packages/contracts/src/database-generated.ts
   ```

2. **Create Test Users**
   - Use Supabase Studio → Authentication
   - Create users with different roles

3. **Test RLS Policies**
   - Create test data
   - Verify access restrictions work

4. **Set Up Environment Variables**
   - Copy `.env.example` files
   - Add Supabase credentials

