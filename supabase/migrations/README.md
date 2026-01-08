# Migrations - Organization Guide

This folder contains **all database migrations** for the Glanz Platform. Migrations are also organized by user type in their respective folders for easier management.

## Migration Organization

### Shared/Base Migrations (Stay in this folder)
These migrations are foundational and apply to all user types:

- **`20250101000000_initial_schema.sql`** - Creates all core tables, enums, and base schema
- **`20250101000001_rls_policies.sql`** - Row Level Security policies for all tables
- **`20250101000002_seed_data.sql`** - Initial seed data for all user types
- **`APPLY_ALL.sql`** - Combined file to apply all migrations at once

### User-Specific Migrations

Migrations are also copied to user-specific folders for better organization:

#### Customer Migrations (`../customer/`)
- `20250101000001_password_reset_tokens.sql`
- `20260104000001_fix_users_insert_policy.sql`
- `20260104000002_auto_create_user_trigger.sql`

#### Vendor Migrations (`../vendor/`)
- `20251231000001_products_storage.sql`
- `20251231000002_products_soft_delete.sql`
- `banners_vendor.sql` (vendor-specific banner table)

#### Super Admin Migrations (`../superadmin/`)
- `20250101000003_create_admin_user.sql`
- `20251230000003_fix_categories_storage.sql`
- `banners_platform.sql` (platform banner table)

## Migration Order

Migrations should be applied in this order:

1. **Initial Schema** (`20250101000000_initial_schema.sql`)
2. **RLS Policies** (`20250101000001_rls_policies.sql`)
3. **User-Specific Migrations** (customer, vendor, admin in any order)
4. **Seed Data** (`20250101000002_seed_data.sql`)

## Running Migrations

### Option 1: Apply All at Once
```sql
-- Copy and paste APPLY_ALL.sql into Supabase SQL Editor
```

### Option 2: Apply Individually
```bash
# Apply migrations in order
supabase migration up
```

### Option 3: Apply by User Type
Apply all migrations from a specific user folder after initial schema is set up.

## Notes

- The main migrations folder contains the **source of truth** for all migrations
- User-specific folders contain copies for organizational purposes
- Always check migration dependencies before applying
- Some migrations require the initial schema to be applied first

