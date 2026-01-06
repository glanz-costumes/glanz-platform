# Web Customer Website - Setup Guide

Complete setup guide for the Customer-facing web application.

## Prerequisites

- Node.js 18+ and npm
- Git
- Supabase account
- Environment variables configured

## Installation

```bash
# Navigate to the app
cd apps/web-customer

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

# App will run on http://localhost:3000
```

## Build & Deploy

```bash
# Build for production
npm run build

# Start production server
npm start
```

## Environment Variables

Required environment variables:
- `NEXT_PUBLIC_SUPABASE_URL` - Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Supabase anonymous key

## Project Structure

```
apps/web-customer/
├── src/
│   ├── app/
│   │   ├── (auth)/          # Auth routes (login, signup)
│   │   ├── (main)/          # Main app routes
│   │   │   ├── account/     # Account management
│   │   │   ├── cart/        # Shopping cart
│   │   │   ├── categories/  # Category pages
│   │   │   ├── products/    # Product pages
│   │   │   └── page.tsx     # Homepage
│   │   └── api/             # API routes
│   ├── components/          # React components
│   ├── lib/                 # Utilities & providers
│   ├── stores/              # Zustand stores
│   └── hooks/               # Custom hooks
```

