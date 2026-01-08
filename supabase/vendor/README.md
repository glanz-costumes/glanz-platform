# Vendor - Supabase Configuration

Database configurations, migrations, and RLS policies specific to **Vendor** functionality.

## Purpose

This folder contains vendor-specific database migrations that handle:
- Vendor product management
- Vendor banner management
- Product storage configuration
- Vendor data access policies

## Migrations in this Folder

### `20251231000001_products_storage.sql`
Creates the Supabase storage bucket for vendor product images with appropriate policies for upload, read, update, and delete.

### `20251231000002_products_soft_delete.sql`
Adds soft delete support for products and variants. When a product is soft deleted, all its variants are also soft deleted.

### `banners_vendor.sql`
Creates the `vendor_banners` table for vendors to manage their store-specific banners. Includes RLS policies allowing vendors to manage only their own banners.

## Usage

These migrations should be run after the initial schema migration. They are vendor-specific and require the vendor and products tables to exist.

## Related Documentation

- Main Supabase docs: `../README.md`
- All migrations: `../migrations/`
- Initial schema: `../migrations/20250101000000_initial_schema.sql`

