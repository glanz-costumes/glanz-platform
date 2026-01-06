# Web Admin (Super Admin) Website - Setup Guide

Complete setup guide for the Super Admin web application.

## Prerequisites

- Node.js 18+ and npm
- Git
- Supabase account
- Admin user account
- Environment variables configured

## Installation

```bash
# Navigate to the app
cd apps/web-admin

# Install dependencies
npm install

# Copy environment variables
cp .env.example .env.local

# Fill in your Supabase credentials
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
```

## Development

```bash
# Start development server
npm run dev

# App will run on http://localhost:3002
```

## Build & Deploy

```bash
# Build for production
npm run build

# Start production server
npm start
```

## Admin User Setup

To create an admin user:

1. Sign up through the app with an email
2. Run the admin user migration:
   ```sql
   UPDATE public.users 
   SET role = 'admin' 
   WHERE email = 'your-admin@email.com';
   ```

## Environment Variables

Required environment variables:
- `NEXT_PUBLIC_SUPABASE_URL` - Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Supabase anonymous key

## Project Structure

```
apps/web-admin/
├── src/
│   ├── app/
│   │   ├── (dashboard)/     # Admin dashboard
│   │   │   └── dashboard/
│   │   │       ├── vendors/     # Vendor management
│   │   │       ├── products/    # Product oversight
│   │   │       ├── orders/      # Order oversight
│   │   │       ├── categories/  # Category management
│   │   │       ├── banners/     # Banner management
│   │   │       └── users/       # User management
│   │   └── api/             # API routes
│   ├── components/          # React components
│   └── lib/                 # Utilities
```

