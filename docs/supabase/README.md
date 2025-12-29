# Supabase Backend Documentation

Complete documentation for the Supabase backend, including database, migrations, Edge Functions, and setup guides.

## 📋 Contents

### Setup Guides

- **[Cloud Setup](./cloud-setup.md)** ⭐ Recommended
  - Step-by-step Supabase Cloud setup
  - No Docker required
  - SQL Editor instructions
  - Migration application guide

- **[Quick Start](./quick-start.md)**
  - Quick reference for local Supabase
  - Essential commands
  - Troubleshooting tips

- **[Local Setup](./local-setup.md)**
  - Detailed local development setup
  - Docker requirements
  - Complete configuration guide

---

## 🗄 Database

### Migrations

All database migrations are located in `../../supabase/migrations/`:

1. **Initial Schema** (`20250101000000_initial_schema.sql`)
   - 12 core tables
   - Enums, indexes, triggers
   - Helper functions

2. **RLS Policies** (`20250101000001_rls_policies.sql`)
   - Row Level Security policies
   - Multi-tenant data isolation
   - Access control rules

3. **Seed Data** (`20250101000002_seed_data.sql`)
   - 44 pre-configured categories
   - Ready-to-use category structure

### Database Schema

- **12 Core Tables:** users, vendors, products, orders, payments, etc.
- **8 Custom Enums:** user_role, order_status, payment_status, etc.
- **30+ RLS Policies:** Multi-tenant security
- **30+ Indexes:** Performance optimization

See [Database Schema Overview](../../README.md#-database-schema) for details.

---

## 🔧 Configuration

### Supabase Config

Main configuration file: `../../supabase/config.toml`

This file contains:
- API and database ports
- Auth configuration
- Storage settings
- Edge Functions configuration

---

## 🚀 Getting Started

### Option 1: Supabase Cloud (Recommended)

1. Create project at https://supabase.com
2. Follow [cloud-setup.md](./cloud-setup.md)
3. Apply migrations via SQL Editor
4. Get credentials and configure apps

### Option 2: Local Development

1. Install Docker Desktop
2. Install Supabase CLI
3. Follow [local-setup.md](./local-setup.md)
4. Run `supabase start`
5. Apply migrations

---

## 📚 Additional Resources

- [Supabase Official Docs](https://supabase.com/docs)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- [Row Level Security Guide](https://supabase.com/docs/guides/auth/row-level-security)
- [Edge Functions Guide](https://supabase.com/docs/guides/functions)

---

## 🔗 Related Documentation

- [Environment Variables](../setup/environment-variables.md)
- [Development Plan](../planning/web-development-plan.md)
- [Project Structure](../../README.md#-project-structure)
