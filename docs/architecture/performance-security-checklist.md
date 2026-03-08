# Performance & Security Checklist

## ✅ Completed

### Database Layer
- [x] RLS policies enabled on all tables
- [x] Performance indexes on critical columns
- [x] Composite indexes for common query patterns
- [x] Immutable ledger for reward transactions
- [x] Audit logging for admin actions

### Edge Functions
- [x] `apply-rewards` function for atomic reward processing
- [x] `admin-settlement` function for atomic settlement creation
- [x] Service role key secured (never exposed to client)

### API Routes
- [x] Admin verification on all sensitive endpoints
- [x] Edge Function integration for critical operations
- [x] Error handling and logging

## 🔄 In Progress

### Storage Policies
- [ ] Product images bucket (public read, vendor write)
- [ ] KYC documents bucket (private, signed URLs only)
- [ ] Storage RLS policies per vendor folder

### Caching
- [ ] Next.js route-level caching for categories/banners
- [ ] CDN for static assets
- [ ] TanStack Query for user-specific data only

## 📋 TODO (High Priority)

### 1. Additional Edge Functions
- [ ] `create-order`: Atomic order creation with stock lock
- [ ] `verify-payment`: Payment webhook handling
- [ ] `process-refund`: Handle refunds and reverse rewards
- [ ] `expire-points`: Daily cron to expire reward points

### 2. Database Views
- [ ] `vendor_order_summary_view`: Vendor dashboard stats
- [ ] `product_list_view`: Optimized product listing
- [ ] `settlement_summary_view`: Settlement reports

### 3. Additional Indexes
- [ ] Full-text search index on products.name
- [ ] GIN index for JSONB columns (if needed)
- [ ] Partial indexes for filtered queries

### 4. RLS Policies
- [ ] Products: Vendor can only see/edit their own
- [ ] Orders: Vendor can only see their orders
- [ ] Vendor members: Users can only see their vendor associations

### 5. Rate Limiting
- [ ] Edge Function rate limits
- [ ] Vercel WAF / Bot protection
- [ ] CAPTCHA on signup/login (if abuse detected)

### 6. Monitoring
- [ ] Set up Supabase monitoring alerts
- [ ] Error tracking (Sentry or similar)
- [ ] Performance monitoring (Vercel Analytics)

## Security Rules

### ✅ Never Do
- ❌ Expose service role key to client
- ❌ Trust vendor_id from frontend (derive from vendor_members)
- ❌ Allow direct balance updates (use ledger only)
- ❌ Skip RLS on sensitive tables
- ❌ Process payments without webhook verification

### ✅ Always Do
- ✅ Use Edge Functions for money flows
- ✅ Validate admin access before sensitive operations
- ✅ Use database transactions for atomicity
- ✅ Log all admin actions
- ✅ Use RLS policies for data isolation
- ✅ Validate input on all endpoints

## Performance Rules

### ✅ Always Do
- ✅ Use pagination (limit + cursor for large tables)
- ✅ Add indexes on foreign keys and filter columns
- ✅ Use composite indexes for multi-column queries
- ✅ Cache read-heavy data (categories, banners)
- ✅ Use database views for complex queries
- ✅ Optimize images (next/image, CDN)

### ✅ Avoid
- ❌ N+1 queries (use joins or RPC functions)
- ❌ Deep offset pagination (use cursor-based)
- ❌ Fetching all data (always use limits)
- ❌ Client-side calculations for money/rewards
