# 🌐 Web Development Plan - Glanz Platform

**Priority: Web Development First, Mobile Apps Later**

This document outlines the step-by-step plan for developing the three web applications (Customer, Vendor, Admin) before moving to mobile app development.

---

## 📋 Development Phases

### Phase 1: Foundation Setup ✅ (COMPLETED)

- [x] Monorepo setup with Turborepo
- [x] Next.js apps created (Customer, Vendor, Admin)
- [x] Database schema designed and migrations ready
- [x] TypeScript contracts package
- [x] Supabase configuration
- [x] Environment variables setup

---

## Phase 2: Shared Infrastructure (NEXT)

### 2.1 Supabase Client Package

**Priority: HIGH** - Needed by all web apps

Create `packages/supabase-client/` with:
- [ ] Supabase client initialization
- [ ] Type-safe database helpers
- [ ] Auth helpers (sign in, sign up, sign out)
- [ ] Reusable query functions
- [ ] Error handling utilities
- [ ] Type-safe RPC calls

**Files to Create:**
```
packages/supabase-client/
├── src/
│   ├── client.ts          # Supabase client setup
│   ├── auth.ts            # Auth helpers
│   ├── queries/           # Database queries
│   │   ├── products.ts
│   │   ├── orders.ts
│   │   ├── vendors.ts
│   │   └── users.ts
│   └── index.ts
├── package.json
└── tsconfig.json
```

**Estimated Time:** 2-3 days

---

### 2.2 UI Component Library

**Priority: HIGH** - Shared components across apps

Create `packages/ui/` with:
- [ ] Button components
- [ ] Input/Form components
- [ ] Card components
- [ ] Modal/Dialog components
- [ ] Navigation components
- [ ] Loading states
- [ ] Error states
- [ ] Empty states

**Files to Create:**
```
packages/ui/
├── src/
│   ├── components/
│   │   ├── button/
│   │   ├── input/
│   │   ├── card/
│   │   ├── modal/
│   │   └── ...
│   ├── styles/
│   └── index.ts
├── package.json
└── tsconfig.json
```

**Estimated Time:** 3-4 days

---

### 2.3 Design Tokens

**Priority: MEDIUM** - Design system foundation

Expand `packages/tokens/` with:
- [ ] Color palette
- [ ] Typography scale
- [ ] Spacing system
- [ ] Border radius
- [ ] Shadows
- [ ] Breakpoints
- [ ] Animation durations

**Estimated Time:** 1 day

---

## Phase 3: Customer Web App Development

### 3.1 Authentication System

**Priority: HIGH**

- [ ] Supabase Auth integration
- [ ] Sign up page (Email/Phone)
- [ ] Sign in page
- [ ] Google OAuth integration
- [ ] Phone OTP flow
- [ ] Password reset
- [ ] Email verification
- [ ] Auth context/provider
- [ ] Protected routes
- [ ] Session management

**Pages:**
- `/auth/signup`
- `/auth/signin`
- `/auth/verify-otp`
- `/auth/reset-password`

**Estimated Time:** 3-4 days

---

### 3.2 Homepage & Product Discovery

**Priority: HIGH**

- [ ] Homepage with hero section
- [ ] Featured products carousel
- [ ] Category browsing
- [ ] Event-based filters
- [ ] Search functionality
- [ ] Product listing page
- [ ] Product card component
- [ ] Pagination
- [ ] Loading states
- [ ] Empty states

**Pages:**
- `/` (Homepage)
- `/categories/[slug]`
- `/search`
- `/products`

**Estimated Time:** 4-5 days

---

### 3.3 Product Detail Page

**Priority: HIGH**

- [ ] Product image gallery
- [ ] Product information display
- [ ] Variant selection (size, color)
- [ ] Price display
- [ ] Stock availability
- [ ] Add to cart functionality
- [ ] Seller information
- [ ] Reviews & ratings display
- [ ] Related products
- [ ] Share functionality

**Pages:**
- `/products/[id]`

**Estimated Time:** 3-4 days

---

### 3.4 Shopping Cart

**Priority: HIGH**

- [ ] Cart page
- [ ] Add/remove items
- [ ] Update quantities
- [ ] Multi-vendor cart handling
- [ ] Price calculations
- [ ] Save for later
- [ ] Cart persistence (localStorage)
- [ ] Empty cart state

**Pages:**
- `/cart`

**Estimated Time:** 2-3 days

---

### 3.5 Checkout Flow

**Priority: HIGH**

- [ ] Address selection/management
- [ ] Shipping address form
- [ ] Order summary
- [ ] Payment method selection
- [ ] Payment gateway integration (Razorpay/Stripe)
- [ ] Order confirmation
- [ ] Order tracking

**Pages:**
- `/checkout`
- `/checkout/shipping`
- `/checkout/payment`
- `/checkout/confirmation`

**Estimated Time:** 5-6 days

---

### 3.6 User Dashboard

**Priority: MEDIUM**

- [ ] Profile management
- [ ] Order history
- [ ] Order details
- [ ] Order tracking
- [ ] Invoice download
- [ ] Address book
- [ ] Wishlist
- [ ] Reviews management

**Pages:**
- `/dashboard`
- `/dashboard/orders`
- `/dashboard/orders/[id]`
- `/dashboard/profile`
- `/dashboard/addresses`
- `/dashboard/wishlist`

**Estimated Time:** 4-5 days

---

## Phase 4: Vendor Web App Development

### 4.1 Vendor Authentication & Onboarding

**Priority: HIGH**

- [ ] Vendor sign up
- [ ] Vendor sign in
- [ ] KYC form
- [ ] Business details form
- [ ] Bank details form
- [ ] Document upload
- [ ] Onboarding status tracking
- [ ] Admin approval waiting page

**Pages:**
- `/auth/signup` (vendor-specific)
- `/auth/signin`
- `/onboarding`
- `/onboarding/kyc`
- `/onboarding/business`
- `/onboarding/bank`
- `/onboarding/pending`

**Estimated Time:** 4-5 days

---

### 4.2 Vendor Dashboard

**Priority: HIGH**

- [ ] Dashboard overview
- [ ] Sales summary cards
- [ ] Recent orders
- [ ] Quick stats
- [ ] Revenue chart
- [ ] Order trends

**Pages:**
- `/dashboard`

**Estimated Time:** 2-3 days

---

### 4.3 Product Management

**Priority: HIGH**

- [ ] Product list page
- [ ] Add product form
- [ ] Edit product form
- [ ] Product image upload
- [ ] Variant management
- [ ] Bulk upload (CSV)
- [ ] Product status toggle
- [ ] Delete product
- [ ] Stock management

**Pages:**
- `/products`
- `/products/new`
- `/products/[id]/edit`
- `/products/bulk-upload`

**Estimated Time:** 6-7 days

---

### 4.4 Order Management

**Priority: HIGH**

- [ ] Orders list page
- [ ] Order details page
- [ ] Order status update
- [ ] Shipping label generation
- [ ] Tracking ID entry
- [ ] Order filters
- [ ] Order search
- [ ] Returns handling

**Pages:**
- `/orders`
- `/orders/[id]`
- `/orders/returns`

**Estimated Time:** 4-5 days

---

### 4.5 Store Management

**Priority: MEDIUM**

- [ ] Store profile page
- [ ] Logo & banner upload
- [ ] Store information edit
- [ ] Store policies
- [ ] Contact information
- [ ] Business hours
- [ ] Store preview

**Pages:**
- `/store/profile`
- `/store/settings`

**Estimated Time:** 2-3 days

---

### 4.6 Analytics Dashboard

**Priority: MEDIUM**

- [ ] Sales analytics
- [ ] Revenue reports
- [ ] Product performance
- [ ] Order analytics
- [ ] Customer insights
- [ ] Export reports

**Pages:**
- `/analytics`
- `/analytics/sales`
- `/analytics/products`

**Estimated Time:** 4-5 days

---

## Phase 5: Admin Web App Development

### 5.1 Admin Authentication

**Priority: HIGH**

- [ ] Admin sign in
- [ ] Role-based access control
- [ ] Admin session management
- [ ] Protected admin routes

**Pages:**
- `/auth/signin`

**Estimated Time:** 1-2 days

---

### 5.2 Vendor Management

**Priority: HIGH**

- [ ] Vendor list page
- [ ] Vendor details page
- [ ] Vendor approval/rejection
- [ ] Vendor suspension
- [ ] KYC verification
- [ ] Vendor performance metrics

**Pages:**
- `/vendors`
- `/vendors/[id]`
- `/vendors/[id]/approve`
- `/vendors/pending`

**Estimated Time:** 4-5 days

---

### 5.3 Category Management

**Priority: HIGH**

- [ ] Category list (tree view)
- [ ] Add category
- [ ] Edit category
- [ ] Delete category
- [ ] Category hierarchy management
- [ ] Category image upload

**Pages:**
- `/categories`
- `/categories/new`
- `/categories/[id]/edit`

**Estimated Time:** 3-4 days

---

### 5.4 Order Oversight

**Priority: HIGH**

- [ ] Global orders list
- [ ] Order details
- [ ] Order status management
- [ ] Dispute resolution
- [ ] Refund processing
- [ ] Order filters & search

**Pages:**
- `/orders`
- `/orders/[id]`
- `/orders/disputes`
- `/orders/refunds`

**Estimated Time:** 4-5 days

---

### 5.5 Platform Configuration

**Priority: MEDIUM**

- [ ] Commission settings
- [ ] Subscription plans management
- [ ] Featured listing pricing
- [ ] Platform settings
- [ ] Email templates
- [ ] SMS templates

**Pages:**
- `/settings/commission`
- `/settings/subscriptions`
- `/settings/platform`

**Estimated Time:** 3-4 days

---

### 5.6 Analytics & Reporting

**Priority: MEDIUM**

- [ ] Platform analytics dashboard
- [ ] GMV reports
- [ ] Vendor performance
- [ ] Order analytics
- [ ] Revenue reports
- [ ] User growth metrics
- [ ] Regional analytics

**Pages:**
- `/analytics`
- `/analytics/gmv`
- `/analytics/vendors`
- `/reports`

**Estimated Time:** 4-5 days

---

## Phase 6: Edge Functions & API

### 6.1 Payment Processing

**Priority: HIGH**

- [ ] Create payment Edge Function
- [ ] Verify payment Edge Function
- [ ] Webhook handlers
- [ ] Refund processing
- [ ] Payment status updates

**Functions:**
- `supabase/functions/create-payment/`
- `supabase/functions/verify-payment/`
- `supabase/functions/payment-webhook/`

**Estimated Time:** 3-4 days

---

### 6.2 Order Processing

**Priority: HIGH**

- [ ] Create order Edge Function
- [ ] Update order status
- [ ] Stock management
- [ ] Commission calculation
- [ ] Email notifications

**Functions:**
- `supabase/functions/create-order/`
- `supabase/functions/update-order/`

**Estimated Time:** 3-4 days

---

### 6.3 Vendor Onboarding

**Priority: MEDIUM**

- [ ] Vendor approval workflow
- [ ] Email notifications
- [ ] Document verification

**Functions:**
- `supabase/functions/approve-vendor/`

**Estimated Time:** 2-3 days

---

## 📊 Development Timeline Estimate

### Quick MVP (Minimum Viable Product)

**Focus:** Core e-commerce functionality

1. **Week 1-2:** Foundation (Supabase client, UI components)
2. **Week 3-4:** Customer app - Auth, Product browsing, Cart
3. **Week 5-6:** Customer app - Checkout, Orders
4. **Week 7-8:** Vendor app - Auth, Product management, Orders
5. **Week 9-10:** Admin app - Vendor management, Order oversight
6. **Week 11-12:** Edge Functions, Payment integration, Testing

**Total: ~12 weeks for MVP**

### Full Feature Set

**All features from plan above**

**Total: ~20-24 weeks**

---

## 🎯 Immediate Next Steps (This Week)

### Step 1: Supabase Client Package (Day 1-2)

1. Create `packages/supabase-client/`
2. Set up Supabase client initialization
3. Create auth helpers
4. Create basic query helpers
5. Test integration in one app

### Step 2: Basic UI Components (Day 3-4)

1. Create `packages/ui/`
2. Build core components (Button, Input, Card)
3. Set up Tailwind configuration
4. Create component documentation

### Step 3: Customer App - Authentication (Day 5-7)

1. Set up auth pages
2. Integrate Supabase Auth
3. Create auth context
4. Implement protected routes
5. Test sign up/sign in flow

---

## 🔧 Technical Decisions Needed

### State Management
- [ ] Choose: Zustand / Redux Toolkit / Context API
- [ ] Recommendation: **Zustand** (lightweight, simple)

### Form Handling
- [ ] Choose: React Hook Form / Formik
- [ ] Recommendation: **React Hook Form** (performance)

### Image Upload
- [ ] Supabase Storage integration
- [ ] Image optimization strategy
- [ ] CDN configuration

### Payment Gateway
- [ ] Primary: Razorpay (India-focused)
- [ ] Secondary: Stripe (international)
- [ ] Integration approach

### Email Service
- [ ] Supabase Email / SendGrid / Resend
- [ ] Template management

### SMS/OTP Service
- [ ] Twilio / AWS SNS / Indian providers
- [ ] Cost optimization

---

## 📝 Development Standards

### Code Organization
- Feature-based folder structure
- Shared components in `packages/ui`
- Business logic in services
- Types from `@glanz/contracts`

### Testing Strategy
- Unit tests for utilities
- Integration tests for API calls
- E2E tests for critical flows (later)

### Performance
- Image optimization
- Code splitting
- Lazy loading
- Caching strategies

### Security
- RLS policies (already done)
- Input validation
- XSS prevention
- CSRF protection

---

## ✅ Success Criteria

### MVP Ready When:
- [ ] Customers can browse and purchase products
- [ ] Vendors can manage products and orders
- [ ] Admins can manage vendors and categories
- [ ] Payments are processed securely
- [ ] Basic order flow works end-to-end

### Production Ready When:
- [ ] All MVP features + full feature set
- [ ] Comprehensive error handling
- [ ] Performance optimized
- [ ] Security audited
- [ ] Documentation complete
- [ ] Testing coverage adequate

---

## 📚 Resources & References

- [Supabase Flutter Docs](https://supabase.com/docs/guides/flutter)
- [Next.js Documentation](https://nextjs.org/docs)
- [React Hook Form](https://react-hook-form.com/)
- [Zustand](https://zustand-demo.pmnd.rs/)
- [Tailwind CSS](https://tailwindcss.com/docs)

---

**Last Updated:** December 29, 2025  
**Status:** Ready to Begin Phase 2  
**Next Action:** Create Supabase Client Package

