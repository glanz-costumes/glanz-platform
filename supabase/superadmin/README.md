# Super Admin - Supabase Configuration

Database configurations, migrations, and RLS policies specific to **Super Admin** functionality.

## Purpose

This folder contains admin-specific database migrations that handle:
- Admin user creation
- Category management
- Platform banner management
- Admin data access and permissions

## Migrations in this Folder

### `20250101000003_create_admin_user.sql`
Documentation and instructions for creating admin users. The actual user creation should happen through Supabase Auth UI or the application signup flow.

### `20251230000003_fix_categories_storage.sql`
Creates the Supabase storage bucket for category images with appropriate policies. Categories are managed by admins.

### `banners_platform.sql`
Creates the `banners` table for platform-wide banners managed by Super Admin. These banners appear on the customer website homepage. Includes RLS policies allowing only admins to manage platform banners.

## Usage

These migrations should be run after the initial schema migration. They are admin-specific and require admin user accounts to be created.

## Related Documentation

- Main Supabase docs: `../README.md`
- All migrations: `../migrations/`
- Initial schema: `../migrations/20250101000000_initial_schema.sql`

