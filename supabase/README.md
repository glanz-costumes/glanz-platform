# Supabase Backend

This directory contains the Supabase backend configuration, migrations, and Edge Functions for the Glanz Platform.

## 📚 Documentation

All Supabase documentation has been moved to the `docs/` folder:

- **[Supabase Backend Documentation](../docs/supabase-README.md)** - Complete backend guide
- **[Supabase Cloud Setup](../docs/supabase-CLOUD_SETUP.md)** - Cloud setup (Recommended)
- **[Supabase Quick Start](../docs/supabase-QUICK_START.md)** - Local development guide
- **[Supabase Setup](../docs/supabase-SETUP.md)** - Detailed setup instructions

## 📁 Directory Structure

```
supabase/
├── config.toml          # Supabase local development configuration
├── migrations/          # Database migrations (SQL files)
│   ├── 20250101000000_initial_schema.sql
│   ├── 20250101000001_rls_policies.sql
│   ├── 20250101000002_seed_data.sql
│   └── APPLY_ALL.sql
└── functions/           # Edge Functions (serverless functions)
```

## 🚀 Quick Start

**For Supabase Cloud (Recommended):**
See [docs/supabase-CLOUD_SETUP.md](../docs/supabase-CLOUD_SETUP.md)

**For Local Development:**
See [docs/supabase-QUICK_START.md](../docs/supabase-QUICK_START.md)
