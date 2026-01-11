# Tomorrow's Work Tasks - Super Admin Panel

**Date:** January 2025  
**Focus:** Phase 1 Critical MVP - Foundation Setup  
**Estimated Time:** 8 hours

---

## 🎯 Primary Goal

Set up the foundation for Orders Management and Settlement modules by completing database schema updates and subscription plan management.

---

## ✅ Task List for Tomorrow

### 🔴 Priority 1: Database Schema Updates (2-3 hours)

**Task 1.1: Create Commission & Settlement Migration**
- [ ] Create migration file: `supabase/migrations/20250103000000_commission_settlement_schema.sql`
- [ ] Add commission fields to orders table:
  - `commission_rate DECIMAL(5, 2)`
  - `plan_at_order_time subscription_plan`
  - `payment_method_at_order_time TEXT`
  - `settlement_status TEXT DEFAULT 'pending'`
  - `payout_reference TEXT`
  - `vendor_payable DECIMAL(10, 2) DEFAULT 0`
  - `settlement_id UUID REFERENCES settlements(id)`
- [ ] Update subscription_plan enum:
  - Change from ('basic', 'pro', 'enterprise')
  - To ('free', 'base', 'growth')
- [ ] Add subscription fields to vendors table:
  - `subscription_start_date DATE`
  - `subscription_end_date DATE`
  - `subscription_amount_paid DECIMAL(10, 2) DEFAULT 0`
  - `subscription_payment_reference TEXT`
  - `subscription_status TEXT DEFAULT 'active'`
- [ ] Create settlements table
- [ ] Create vendor_ledger table
- [ ] Create payouts table
- [ ] Add indexes for performance
- [ ] Test migration locally

**Acceptance Criteria:**
- ✅ Migration runs without errors
- ✅ All new fields exist in database
- ✅ Enum updated correctly
- ✅ Foreign keys work properly

---

### 🟠 Priority 2: Subscription Plan Management UI (3-4 hours)

**Task 2.1: Update Vendor Edit Page**
- [ ] Add subscription section to vendor edit form
- [ ] Add subscription plan dropdown (Free/Base/Growth)
- [ ] Add subscription start date picker
- [ ] Add subscription end date picker
- [ ] Add subscription payment amount input
- [ ] Add subscription payment reference input
- [ ] Add subscription status display
- [ ] Add expiry warning (if expiring within 30 days)
- [ ] Update vendor interface type
- [ ] Update API endpoint to handle subscription fields

**Task 2.2: Update Vendor Create Page**
- [ ] Add subscription plan field (default: Free)
- [ ] Add subscription start date (default: today)
- [ ] Add subscription end date (default: 1 year from today for Base/Growth)
- [ ] Update form validation
- [ ] Update API endpoint

**Task 2.3: Update Vendor List Display**
- [ ] Show subscription plan badge
- [ ] Show subscription expiry date
- [ ] Color-code expired subscriptions
- [ ] Add filter by subscription plan

**Acceptance Criteria:**
- ✅ Can assign Free/Base/Growth plans to vendors
- ✅ Can set subscription dates
- ✅ Can track subscription payments
- ✅ Subscription info displays correctly in list and detail views

---

### 🟡 Priority 3: Commission Calculator Utility (1-2 hours)

**Task 3.1: Create Commission Calculator**
- [ ] Create file: `apps/web-admin/src/lib/commission-calculator.ts`
- [ ] Implement commission matrix:
  ```typescript
  Free:    UPI=10%, Bank=10%, COD=10%
  Base:    UPI=7%,  Bank=7%,  COD=7%
  Growth:  UPI=5%,  Bank=0%,  COD=0%
  ```
- [ ] Create `calculateCommission()` function
- [ ] Create `calculateVendorPayable()` function
- [ ] Add TypeScript types
- [ ] Add unit tests (optional but recommended)

**Acceptance Criteria:**
- ✅ Commission calculation matches matrix exactly
- ✅ Handles all plan/payment method combinations
- ✅ Returns correct vendor payable amount
- ✅ Type-safe implementation

---

### 🟢 Priority 4: Vendor Bank Details Management (1-2 hours)

**Task 4.1: Add Bank Details to Vendor Form**
- [ ] Add bank account number field
- [ ] Add IFSC code field
- [ ] Add bank account holder name field
- [ ] Add bank name field
- [ ] Add UPI ID field (optional)
- [ ] Add IFSC validation
- [ ] Add secure display (mask account number)
- [ ] Update vendor interface type
- [ ] Update API endpoints

**Acceptance Criteria:**
- ✅ Can add/edit bank details for vendors
- ✅ IFSC code validated
- ✅ Account number masked in display
- ✅ Bank details saved correctly

---

## 📋 Quick Reference

### Files to Create:
1. `supabase/migrations/20250103000000_commission_settlement_schema.sql`
2. `apps/web-admin/src/lib/commission-calculator.ts`

### Files to Modify:
1. `apps/web-admin/src/app/(dashboard)/dashboard/vendors/[id]/page.tsx`
2. `apps/web-admin/src/app/(dashboard)/dashboard/vendors/new/page.tsx`
3. `apps/web-admin/src/app/(dashboard)/dashboard/vendors/page.tsx`
4. `apps/web-admin/src/app/api/vendors/[id]/route.ts`
5. `apps/web-admin/src/app/api/vendors/route.ts`

### Database Tables to Create:
- `settlements`
- `vendor_ledger`
- `payouts`

### Database Tables to Update:
- `orders` (add commission fields)
- `vendors` (add subscription fields, update enum)

---

## 🚀 Getting Started

### Step 1: Database Migration
```bash
# Create migration file
# Test migration locally
# Verify all fields created correctly
```

### Step 2: Update Types
```typescript
// Update vendor interface to include:
// - subscription fields
// - bank details fields
```

### Step 3: Update UI
```typescript
// Add subscription section to vendor edit page
// Add bank details section
// Update vendor list to show subscription info
```

### Step 4: Test
```bash
# Test subscription assignment
# Test bank details save
# Verify commission calculator
```

---

## 📝 Notes

- **Commission Matrix is IMMUTABLE** - Must be calculated at order creation time
- **Subscription Plan Enum** - Must update existing data if any vendors have old plans
- **Bank Details** - Sensitive data, ensure proper validation and masking
- **Migration Order** - Run settlements table before orders table update (for foreign key)

---

## ✅ End of Day Checklist

Before finishing tomorrow, ensure:
- [ ] Database migration created and tested
- [ ] Subscription plan assignment working
- [ ] Bank details management working
- [ ] Commission calculator implemented
- [ ] All changes committed to git
- [ ] No build errors
- [ ] No linting errors

---

## 🎯 Success Criteria

**Tomorrow is successful if:**
1. ✅ Database schema supports commissions and settlements
2. ✅ Vendors can be assigned subscription plans
3. ✅ Vendor bank details can be managed
4. ✅ Commission calculator is ready to use
5. ✅ Foundation is set for Orders Management module

---

## 📞 Blockers & Questions

**If you encounter blockers:**
- [ ] Document the issue
- [ ] Check existing database schema
- [ ] Verify enum values match requirements
- [ ] Test migration on local database first

**Questions to resolve:**
- [ ] What happens to existing vendors with old subscription plans?
- [ ] Should bank details be required or optional?
- [ ] What's the default subscription plan for new vendors?

---

**Good luck with tomorrow's work! 🚀**
