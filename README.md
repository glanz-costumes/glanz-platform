# 🎭 Glanz Platform

<div align="center">

**Multivendor E-commerce Platform for Costume & Dress Businesses**

[![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Next.js](https://img.shields.io/badge/Next.js-000000?logo=next.js&logoColor=white)](https://nextjs.org/)
[![Flutter](https://img.shields.io/badge/Flutter-02569B?logo=flutter&logoColor=white)](https://flutter.dev/)
[![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?logo=supabase&logoColor=white)](https://supabase.com/)
[![Turborepo](https://img.shields.io/badge/Turborepo-EF4444?logo=turborepo&logoColor=white)](https://turbo.build/)

</div>

---

## 📋 Table of Contents

- [Overview](#-overview)
- [Quick Start](#-quick-start)
- [Tech Stack](#-tech-stack)
- [Architecture](#-architecture)
- [Project Structure](#-project-structure)
- [Development Guide](#-development-guide)
- [Features](#-features)
- [User Roles](#-user-roles)
- [Database Schema](#-database-schema)
- [Security & Payments](#-security--payments)
- [Deployment](#-deployment)
- [Business Model](#-business-model)
- [Roadmap](#-roadmap)
- [Contributing](#-contributing)

---

## 🎯 Overview

**Glanz Costumes** is a specialized multivendor e-commerce platform designed to digitize and unify costume and dress sellers across India. The platform enables costume shops, boutique dress sellers, and manufacturers to sell ready-to-ship costumes and dresses directly to customers through a single national marketplace.

### Key Characteristics

| Feature | Status |
|---------|--------|
| **Platform Type** | Pure E-commerce (Sales Only) |
| **Rental Support** | ❌ Not Supported |
| **Multi-vendor** | ✅ Fully Supported |
| **Target Market** | Costume & Dress Businesses |
| **Initial Geography** | Kerala → Pan-India |

### Vision

> To become **India's largest specialized marketplace** for costumes and event dresses, starting from Kerala and scaling nationwide.

### Long-Term Goals

- 🎯 Onboard **2,000+** costume & dress businesses
- 👥 Serve **millions** of event-based customers
- 🏆 Build a category-dominant commerce platform for:
  - Weddings
  - Festivals
  - School events
  - Films
  - Dance & Theatre

---

## 🚀 Quick Start

### Prerequisites

Ensure you have the following installed:

- **Node.js** 18+ and npm
- **Flutter SDK** (for mobile development)
- **Supabase CLI** (for backend development)
- **Git**

### Installation

```bash
# Clone the repository
git clone https://github.com/glanz-costumes/glanz-platform.git
cd glanz-platform

# Install all dependencies
npm install

# Set up environment variables (see docs/setup/environment-variables.md)
# Create .env.local files in each app directory

# Start all applications in development mode
npm run dev
```

### Access Points

Once running, access the applications at:

| Application | URL | Port |
|-------------|-----|------|
| Customer Web | http://localhost:3000 | 3000 |
| Vendor Web | http://localhost:3001 | 3001 |
| Admin Web | http://localhost:3002 | 3002 |
| Mobile Customer | iOS & Android only | - |
| Mobile Vendor | iOS & Android only | - |

---

## 🛠 Tech Stack

### Frontend

| Technology | Purpose | Version |
|------------|---------|---------|
| **Next.js** | Web framework (React) | 16.1.1 |
| **TypeScript** | Type safety | Latest |
| **Tailwind CSS** | Styling | 4.x |
| **Flutter** | Mobile app (iOS & Android) | Latest |

### Backend & Infrastructure

| Technology | Purpose |
|------------|---------|
| **Supabase** | Backend-as-a-Service |
| **PostgreSQL** | Database (via Supabase) |
| **Row Level Security (RLS)** | Multi-tenancy & data isolation |
| **Edge Functions** | Serverless functions |
| **Supabase Auth** | Authentication & authorization |
| **Supabase Storage** | File & image storage |

### DevOps & Tools

| Tool | Purpose |
|------|---------|
| **Turborepo** | Monorepo build system |
| **npm Workspaces** | Package management |
| **Vercel** | Web app hosting |
| **GitHub Actions** | CI/CD pipelines |

---

## 🏗 Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                      Client Applications                             │
├──────────────┬──────────────┬──────────────┬──────────┬────────────┤
│ Web Customer │ Web Vendor   │ Web Admin   │ Mobile   │ Mobile     │
│  (Next.js)   │  (Next.js)   │  (Next.js)  │ Customer │ Vendor     │
│   Port 3000  │   Port 3001  │  Port 3002  │(Flutter) │(Flutter)   │
└──────┬───────┴──────┬───────┴──────┬───────┴──────────┴────────────┘
       │              │              │                │
       └──────────────┴──────────────┴────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────┐
│                      Supabase Backend                         │
├──────────────────┬──────────────────┬───────────────────────┤
│   PostgreSQL     │   Edge Functions  │   Storage & Auth       │
│   (Database)     │   (Server Logic)  │   (Files & Users)      │
│   + RLS          │                   │                        │
└──────────────────┴───────────────────┴────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────┐
│                    External Services                         │
├──────────────────┬──────────────────┬───────────────────────┤
│  Payment Gateway │   Email Service  │   SMS/OTP Service      │
└──────────────────┴──────────────────┴───────────────────────┘
```

### Data Flow

1. **Client** → Makes request to Supabase (Auth + API)
2. **Supabase** → Validates via RLS policies
3. **Edge Functions** → Handle complex business logic
4. **PostgreSQL** → Stores/retrieves data with RLS enforcement
5. **Response** → Returns data to client

---

## 📁 Project Structure

```
glanz-platform/
│
├── apps/                          # Application packages
│   ├── web-customer/             # Customer-facing web app
│   │   ├── src/
│   │   │   ├── app/              # Next.js App Router
│   │   │   ├── components/       # React components
│   │   │   └── lib/              # Utilities & helpers
│   │   └── package.json
│   │
│   ├── web-vendor/               # Vendor dashboard web app
│   │   └── [similar structure]
│   │
│   ├── web-admin/                # Admin panel web app
│   │   └── [similar structure]
│   │
│   ├── mobile-customer/          # Customer Flutter app (iOS & Android only)
│   │   ├── lib/                  # Dart source code
│   │   ├── android/              # Android configuration
│   │   ├── ios/                  # iOS configuration
│   │   └── pubspec.yaml          # Dependencies
│   │
│   └── mobile-vendor/            # Vendor Flutter app (iOS & Android only)
│       ├── lib/                  # Dart source code
│       ├── android/              # Android configuration
│       ├── ios/                  # iOS configuration
│       └── pubspec.yaml          # Dependencies
│
├── packages/                      # Shared packages
│   ├── contracts/                # TypeScript type definitions
│   │   ├── src/
│   │   │   └── index.ts         # Shared types & enums
│   │   └── package.json
│   │
│   └── tokens/                   # Design tokens
│       ├── tokens/               # Token definitions
│       └── assets/               # Shared assets
│
├── supabase/                      # Backend configuration
│   ├── functions/                # Edge Functions
│   │   └── [function-name]/
│   │       └── index.ts
│   │
│   └── migrations/               # Database migrations
│       └── YYYYMMDDHHMMSS_[name].sql
│
├── docs/                         # Additional documentation
│
├── .github/                      # GitHub configuration
│   └── workflows/                # CI/CD pipelines
│
├── package.json                  # Root package.json
├── turbo.json                    # Turborepo configuration
└── README.md                     # This file
```

### Monorepo Benefits

- ✅ **Shared code** via `packages/`
- ✅ **Consistent tooling** across all apps
- ✅ **Parallel builds** with Turborepo
- ✅ **Single source of truth** for types

---

## 💻 Development Guide

### Available Scripts

Run from the **root directory**:

```bash
# Development
npm run dev          # Start all apps in dev mode
npm run build        # Build all apps
npm run lint         # Lint all apps
npm run test         # Run tests (when configured)

# Individual app commands
cd apps/web-customer && npm run dev
cd apps/web-vendor && npm run dev
cd apps/web-admin && npm run dev
cd apps/mobile-customer && flutter run -d ios    # or -d android
cd apps/mobile-vendor && flutter run -d ios      # or -d android
```

### Environment Setup

Each application requires environment variables. Create `.env.local` files:

#### Web Apps (Customer, Vendor, Admin)

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key

# App-specific
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

#### Supabase

See detailed setup guides in `docs/supabase/`:
- **[Supabase Cloud Setup](docs/supabase/cloud-setup.md)** (Recommended - No Docker)
- **[Supabase Quick Start](docs/supabase/quick-start.md)** (Quick Reference)
- **[Supabase Local Setup](docs/supabase/local-setup.md)** (Local Development)

### Development Workflow

1. **Create a feature branch**
   ```bash
   git checkout -b feature/your-feature-name
   ```

2. **Make changes** in the appropriate app/package

3. **Test locally**
   ```bash
   npm run dev
   ```

4. **Lint & build**
   ```bash
   npm run lint
   npm run build
   ```

5. **Commit & push**
   ```bash
   git commit -m "feat: your feature description"
   git push origin feature/your-feature-name
   ```

6. **Create Pull Request** on GitHub

### Code Standards

- ✅ **TypeScript** for all web apps
- ✅ **ESLint** for code quality
- ✅ **Prettier** for formatting (recommended)
- ✅ **Conventional Commits** for commit messages
- ✅ **PR reviews** required before merge

---

## ✨ Features

### Customer Application (Web + Mobile)

#### 🔐 Authentication
- Google Sign-In (OAuth)
- Phone OTP (SMS verification)
- Email/password (optional)

#### 🛍 Product Discovery
- **Category browsing**: Browse by costume type
- **Event filters**: School, Wedding, Dance, Theatre, Festival
- **Advanced search**: By name, theme, gender, age group
- **Smart filters**: Price range, size, color, availability

#### 📦 Product Details
- High-resolution image gallery
- Product variants (size, color, style)
- Real-time pricing
- Seller information & ratings
- Customer reviews
- Estimated delivery time
- Stock availability

#### 🛒 Shopping Experience
- Multi-vendor shopping cart
- Save for later
- Wishlist functionality
- Address management
- Multiple payment methods
- Order tracking
- Invoice generation

### Vendor Application (Web + Mobile)

#### 🔐 Authentication
- Google Sign-In (OAuth)
- Phone OTP (SMS verification)
- Email/password (optional)

#### 🏪 Store Management
- Store profile customization
- Logo & banner upload
- Business information
- Contact details
- Store policies

#### 📊 Product Management
- Add/edit/delete products
- Bulk product upload (CSV)
- Image gallery management
- Variant management (size, color, etc.)
- Inventory tracking
- Pricing rules
- Product categorization

#### 📦 Order Management
- Real-time order notifications
- Order status updates
- Shipping label generation
- Tracking ID management
- Return/refund handling
- Order history

#### 📈 Analytics Dashboard
- Sales summary (daily/weekly/monthly)
- Revenue reports
- Product performance metrics
- Customer insights
- Order trends

#### 📱 Mobile-Specific Features
- Push notifications for new orders
- Quick order status updates
- Mobile-optimized product management
- Camera integration for product photos
- Offline order viewing
- Quick inventory updates

### Admin Application (Web)

#### 👥 Vendor Management
- Vendor onboarding approval
- KYC verification
- Store suspension/deactivation
- Vendor performance monitoring
- Commission management

#### 📂 Category Management
- Create/edit categories
- Event-based categorization
- Gender/age segmentation
- Category hierarchy

#### 🔍 Order Oversight
- Global order monitoring
- Dispute resolution
- Refund processing
- Order analytics

#### ⚙️ Platform Configuration
- Commission percentage settings
- Subscription plan management
- Featured listing pricing
- Promotional campaigns

#### 📊 Reporting
- Total GMV (Gross Merchandise Value)
- Active vendor count
- Regional order distribution
- Revenue analytics
- User growth metrics

---

## 👥 User Roles

### 1. Customer 👤

**Permissions:**
- ✅ Browse and search products
- ✅ Add items to cart
- ✅ Place orders
- ✅ Make payments
- ✅ Track orders
- ✅ Write reviews
- ✅ Manage profile
- ❌ Cannot access vendor/admin features

**Use Cases:**
- Parents buying costumes for school events
- Event organizers purchasing in bulk
- Individual buyers for festivals/events

### 2. Vendor 🏪

**Permissions:**
- ✅ Manage store profile
- ✅ Add/edit products
- ✅ Manage inventory
- ✅ Process orders
- ✅ View analytics
- ✅ Handle returns
- ❌ Cannot access other vendors' data
- ❌ Cannot access admin features

**Use Cases:**
- Costume shop owners
- Boutique dress sellers
- Event wear manufacturers

### 3. Admin (Super Admin) 🔐

**Permissions:**
- ✅ Full platform access
- ✅ Vendor approval/rejection
- ✅ Category management
- ✅ Order oversight
- ✅ Platform configuration
- ✅ Analytics & reporting
- ✅ Content moderation

**Use Cases:**
- Platform administrators
- Support team
- Business operations team

---

## 🗄 Database Schema

### Core Tables

| Table | Purpose | Key Fields |
|-------|---------|------------|
| `users` | User accounts | `id`, `email`, `phone`, `role` |
| `vendors` | Vendor stores | `id`, `name`, `status`, `subscription_plan` |
| `vendor_members` | Vendor team members | `vendor_id`, `user_id`, `role` |
| `products` | Product catalog | `id`, `vendor_id`, `name`, `category_id` |
| `product_variants` | Product variations | `product_id`, `size`, `color`, `price`, `stock` |
| `categories` | Product categories | `id`, `name`, `parent_id`, `event_type` |
| `orders` | Customer orders | `id`, `customer_id`, `status`, `total_amount` |
| `order_items` | Order line items | `order_id`, `product_id`, `quantity`, `price` |
| `payments` | Payment records | `id`, `order_id`, `amount`, `status`, `gateway` |
| `reviews` | Product reviews | `id`, `product_id`, `customer_id`, `rating`, `comment` |
| `addresses` | User addresses | `id`, `user_id`, `type`, `address_line`, `pincode` |
| `audit_logs` | System audit trail | `id`, `user_id`, `action`, `resource`, `timestamp` |

### Multi-Tenancy

**Row Level Security (RLS)** ensures data isolation:

- Each vendor can only access their own data
- Customers can only see their own orders
- Admins have read-only access to all data
- Policies enforced at the database level

### Example RLS Policy

```sql
-- Vendors can only see their own products
CREATE POLICY "Vendors can view own products"
ON products FOR SELECT
USING (auth.uid() IN (
  SELECT user_id FROM vendor_members 
  WHERE vendor_id = products.vendor_id
));
```

---

## 🔒 Security & Payments

### Security Measures

| Feature | Implementation |
|---------|----------------|
| **Authentication** | Supabase Auth (JWT tokens) |
| **Authorization** | Row Level Security (RLS) policies |
| **Data Isolation** | Multi-tenant architecture with RLS |
| **API Security** | Edge Functions for sensitive operations |
| **Audit Logging** | All admin actions logged |
| **Input Validation** | Server-side validation in Edge Functions |

### Payment Processing

- ✅ **Payment Gateways**: Razorpay / Stripe integration
- ✅ **Server-side Verification**: All payments verified via Edge Functions
- ✅ **No Client-side Logic**: Payment logic never exposed to client
- ✅ **Secure Webhooks**: Payment status updates via secure webhooks
- ✅ **Refund Handling**: Admin-controlled refund processing

### Best Practices

- 🔐 Never store payment credentials
- 🔐 Use environment variables for secrets
- 🔐 Implement rate limiting
- 🔐 Regular security audits
- 🔐 HTTPS everywhere

---

## 🚀 Deployment

### Web Applications

**Platform:** Vercel

**Deployment Process:**

1. Each app has its own Vercel project
2. Connected to GitHub repository
3. Auto-deploy on push to `main` branch
4. Preview deployments for PRs

**Domains:**
- Customer: `customer.glanzcostumes.com`
- Vendor: `vendor.glanzcostumes.com`
- Admin: `admin.glanzcostumes.com`

### Mobile Applications

**Platform:** App Stores

- **iOS**: Apple App Store
- **Android**: Google Play Store

**Release Process:**
1. Build production Flutter app
2. Version bump in `pubspec.yaml`
3. Submit to respective stores
4. Store review process

### Supabase

**Hosting:** Supabase Cloud

- Production database
- Edge Functions deployment
- Storage buckets
- Auth configuration

### Environment Management

| Environment | Purpose | Database |
|-------------|---------|----------|
| **Development** | Local development | Local Supabase |
| **Staging** | Pre-production testing | Staging Supabase |
| **Production** | Live platform | Production Supabase |

---

## 💰 Business Model

### Revenue Streams

#### 1. Vendor Subscriptions 💳

| Plan | Features | Price |
|------|----------|-------|
| **Basic** | Up to 50 products, Standard support | ₹999/month |
| **Pro** | Unlimited products, Priority support, Analytics | ₹2,999/month |
| **Enterprise** | Custom features, Dedicated support, API access | Custom |

#### 2. Commission per Order 💵

- Platform fee: **5-10%** per successful sale
- Varies by product category
- Deducted automatically from vendor payouts

#### 3. Featured Listings ⭐

- Paid visibility boosts
- Featured placement in search results
- Category page highlights
- Pricing: ₹500-2,000 per listing per month

#### 4. Promotional Campaigns 🎉

- Festival/event-specific promotions
- Banner advertisements
- Email marketing campaigns
- Custom pricing based on campaign scope

---

## 🗺 Roadmap

### Phase 1: MVP (Current) ✅

- [x] Monorepo setup
- [x] Basic authentication
- [x] Product listing
- [x] Order management
- [x] Payment integration
- [ ] Vendor onboarding
- [ ] Admin dashboard

### Phase 2: Post-MVP 🚧

- [ ] Advanced search & recommendations
- [ ] AI-based product tagging
- [ ] Regional language support (Malayalam, Hindi)
- [ ] Bulk order handling
- [ ] Event-based collections
- [ ] Seller performance badges
- [ ] Mobile app optimization

### Phase 3: Scale 📈

- [ ] Multi-language support
- [ ] Advanced analytics
- [ ] Marketing automation
- [ ] Vendor mobile app
- [ ] API for third-party integrations

---

## 🤝 Contributing

We welcome contributions! Please follow these guidelines:

### Getting Started

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Make your changes
4. Commit with conventional commits (`git commit -m 'feat: add amazing feature'`)
5. Push to your branch (`git push origin feature/amazing-feature`)
6. Open a Pull Request

### Commit Message Format

We use [Conventional Commits](https://www.conventionalcommits.org/):

```
feat: add new feature
fix: fix bug
docs: update documentation
style: formatting changes
refactor: code restructuring
test: add tests
chore: maintenance tasks
```

### Code Review Process

1. All PRs require at least one approval
2. CI checks must pass
3. Code must be linted and formatted
4. Tests must pass (when applicable)

---

## 📝 License

**Private** - All rights reserved

This project is proprietary software. Unauthorized copying, modification, or distribution is strictly prohibited.

---

## 📞 Contact & Support

For inquiries, support, or business partnerships:

- **Email**: support@glanzcostumes.com
- **Website**: https://glanzcostumes.com
- **GitHub**: [glanz-costumes/glanz-platform](https://github.com/glanz-costumes/glanz-platform)

---

<div align="center">

**Built with ❤️ for the costume industry**

*Making costume shopping simple, one order at a time*

</div>
