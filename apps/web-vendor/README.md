# Vendor Website

Vendor dashboard for managing products, orders, and store settings.

## ⚠️ Important: Package Manager

**This project uses `npm` workspaces, NOT `pnpm`!**

Always use `npm` commands, not `pnpm`.

## Quick Start

### Option 1: From Root Directory (Recommended)
```bash
# Run only vendor website
npm run dev:vendor

# Or run all apps
npm run dev
```

### Option 2: From Vendor Directory
```bash
cd apps/web-vendor
npm run dev
```

**⚠️ DO NOT use `pnpm` - use `npm` instead!**

## Server Details

- **Port**: 3001
- **URL**: http://localhost:3001
- **Framework**: Next.js 16.1.1
- **Package Manager**: npm (workspace setup)

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint

## Environment Variables

Make sure you have a `.env.local` file in `apps/web-vendor/` with:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

## Troubleshooting

### Error: 'next' is not recognized
**Cause**: Using `pnpm` instead of `npm`  
**Solution**: Use `npm run dev` instead of `pnpm run dev`

### Dependencies not found
**Solution**: Run `npm install` from the root directory to install all workspace dependencies

## Features

- ✅ Product Management (Create, Edit, Delete)
- ✅ Order Management
- ✅ Store Settings (Profile, Branding, Business Info, Bank Details)
- ✅ Team Member Management
- ✅ Analytics Dashboard
- ✅ Banner Management
