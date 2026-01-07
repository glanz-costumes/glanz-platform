# Customer - Supabase Configuration

Database configurations, migrations, and RLS policies specific to **Customer** functionality.

## Purpose

This folder contains customer-specific database migrations that handle:
- Customer user account creation
- Customer authentication and authorization
- Password reset functionality
- Customer data access policies

## Migrations in this Folder

### `20250101000001_password_reset_tokens.sql`
Creates the password reset tokens table for customer/vendor password reset functionality.

### `20260104000001_fix_users_insert_policy.sql`
Fixes RLS policy to allow users to insert their own profile record during signup.

### `20260104000002_auto_create_user_trigger.sql`
Creates an automatic trigger to create a user record in `public.users` when a new auth user signs up.

## Usage

These migrations should be run after the initial schema migration. They are customer-specific and don't affect vendor or admin functionality.

## Related Documentation

- Main Supabase docs: `../README.md`
- All migrations: `../migrations/`
- Initial schema: `../migrations/20250101000000_initial_schema.sql`

