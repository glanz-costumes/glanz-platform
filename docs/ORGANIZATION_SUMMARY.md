# Documentation & Migration Organization Summary

This document summarizes how documentation and migrations are organized in the Glanz Platform.

## 📁 Documentation Structure

### Web Applications (`docs/`)

#### `docs/web-customer/`
- **setup.md** - Setup and installation guide
- **features.md** - Complete feature list
- **api.md** - API endpoints documentation
- **README.md** - Overview

#### `docs/web-vendor/`
- **setup.md** - Setup and installation guide
- **features.md** - Complete feature list
- **api.md** - API endpoints documentation
- **README.md** - Overview

#### `docs/web-admin/`
- **setup.md** - Setup and installation guide
- **features.md** - Complete feature list
- **api.md** - API endpoints documentation
- **README.md** - Overview

### Mobile Applications (`docs/`)

#### `docs/mobile-customer/`
- **setup.md** - Flutter setup and build guide
- **README.md** - Overview

#### `docs/mobile-vendor/`
- **setup.md** - Flutter setup and build guide
- **README.md** - Overview

## 🗄️ Migration Structure

### Main Migrations (`supabase/migrations/`)
Contains **all migrations** as the source of truth:
- `20250101000000_initial_schema.sql` - Base schema (all users)
- `20250101000001_rls_policies.sql` - RLS policies (all users)
- `20250101000002_seed_data.sql` - Seed data (all users)
- All other migrations
- `APPLY_ALL.sql` - Combined migration file
- **README.md** - Migration organization guide

### Customer Migrations (`supabase/customer/`)
Contains customer-specific migrations:
- `20250101000001_password_reset_tokens.sql` - Password reset functionality
- `20260104000001_fix_users_insert_policy.sql` - User signup policy fix
- `20260104000002_auto_create_user_trigger.sql` - Auto-create user trigger
- **README.md** - Customer migration documentation

### Vendor Migrations (`supabase/vendor/`)
Contains vendor-specific migrations:
- `20251231000001_products_storage.sql` - Product images storage
- `20251231000002_products_soft_delete.sql` - Soft delete for products
- `banners_vendor.sql` - Vendor banner table
- **README.md** - Vendor migration documentation

### Super Admin Migrations (`supabase/superadmin/`)
Contains admin-specific migrations:
- `20250101000003_create_admin_user.sql` - Admin user creation guide
- `20251230000003_fix_categories_storage.sql` - Category images storage
- `banners_platform.sql` - Platform banner table
- **README.md** - Admin migration documentation

## 🔄 Migration Organization Rationale

Migrations are **duplicated** in user-specific folders for:
1. **Better organization** - Easy to find user-specific changes
2. **Clear ownership** - Understand which features affect which user type
3. **Selective application** - Apply user-specific migrations independently if needed
4. **Documentation** - Each folder has a README explaining its migrations

**Note:** The main `migrations/` folder remains the **source of truth**. User-specific folders contain copies for organizational purposes.

## 📋 Quick Reference

### For Setup
- Web apps: See `docs/web-{app}/setup.md`
- Mobile apps: See `docs/mobile-{app}/setup.md`

### For Features
- Web apps: See `docs/web-{app}/features.md`
- All apps: Check respective README.md files

### For APIs
- Web apps: See `docs/web-{app}/api.md`
- Database operations: See Supabase folder READMEs

### For Migrations
- All migrations: `supabase/migrations/README.md`
- Customer: `supabase/customer/README.md`
- Vendor: `supabase/vendor/README.md`
- Admin: `supabase/superadmin/README.md`

## 🎯 Usage Guidelines

1. **New migrations** should be added to `supabase/migrations/` first
2. **Then copy** relevant migrations to user-specific folders
3. **Update READMEs** in user-specific folders when adding new migrations
4. **Documentation** should be added to respective app folders in `docs/`

