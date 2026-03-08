-- =====================================================
-- Commission & Settlement Schema Migration
-- =====================================================
-- Date: 2025-01-03
-- Purpose: Add commission tracking, settlement system, and update subscription plans
-- 
-- IMPORTANT: This migration requires another migration to run FIRST:
-- Run: 20250103000001_add_subscription_plan_enum_values.sql
-- Then run this migration
-- =====================================================

-- =====================================================
-- STEP 1: Migrate Subscription Plan Enum Values
-- =====================================================
-- IMPORTANT: Run migration 20250103000001_add_subscription_plan_enum_values.sql FIRST
-- This assumes the enum values 'free', 'base', 'growth' already exist
-- =====================================================

-- Migrate existing vendor data to new enum values
-- Convert column to TEXT, update values, then convert back to enum
DO $$
BEGIN
    -- Step 1: Convert enum column to TEXT temporarily
    ALTER TABLE public.vendors 
    ALTER COLUMN subscription_plan TYPE TEXT 
    USING subscription_plan::text;
    
    -- Step 2: Update text values to new enum values
    UPDATE public.vendors 
    SET subscription_plan = CASE 
        WHEN subscription_plan = 'basic' THEN 'free'
        WHEN subscription_plan = 'pro' THEN 'base'
        WHEN subscription_plan = 'enterprise' THEN 'growth'
        ELSE subscription_plan
    END
    WHERE subscription_plan IN ('basic', 'pro', 'enterprise');
    
    -- Step 3: Convert TEXT column back to enum type
    -- This will work now because enum values already exist (from previous migration)
    ALTER TABLE public.vendors 
    ALTER COLUMN subscription_plan TYPE subscription_plan 
    USING subscription_plan::subscription_plan;
END $$;

-- =====================================================
-- STEP 2: Add Subscription Fields to Vendors Table
-- =====================================================

-- Add subscription management fields
ALTER TABLE public.vendors
ADD COLUMN IF NOT EXISTS subscription_start_date DATE,
ADD COLUMN IF NOT EXISTS subscription_end_date DATE,
ADD COLUMN IF NOT EXISTS subscription_amount_paid DECIMAL(10, 2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS subscription_payment_reference TEXT,
ADD COLUMN IF NOT EXISTS subscription_status TEXT DEFAULT 'active' CHECK (subscription_status IN ('active', 'expired', 'cancelled', 'pending_payment'));

-- Migrate subscription_expires_at to subscription_end_date if exists
UPDATE public.vendors
SET subscription_end_date = subscription_expires_at::DATE
WHERE subscription_expires_at IS NOT NULL AND subscription_end_date IS NULL;

-- Set default subscription_start_date for existing vendors
UPDATE public.vendors
SET subscription_start_date = created_at::DATE
WHERE subscription_start_date IS NULL;

-- Set default subscription_end_date for vendors without one (1 year from start for base/growth, null for free)
UPDATE public.vendors
SET subscription_end_date = (subscription_start_date + INTERVAL '1 year')::DATE
WHERE subscription_end_date IS NULL 
  AND subscription_plan IN ('base', 'growth')
  AND subscription_start_date IS NOT NULL;

-- Add comments
COMMENT ON COLUMN public.vendors.subscription_start_date IS 'Date when subscription started';
COMMENT ON COLUMN public.vendors.subscription_end_date IS 'Date when subscription expires';
COMMENT ON COLUMN public.vendors.subscription_amount_paid IS 'Total amount paid for subscription';
COMMENT ON COLUMN public.vendors.subscription_payment_reference IS 'Payment reference/transaction ID for subscription';
COMMENT ON COLUMN public.vendors.subscription_status IS 'Current subscription status: active, expired, cancelled, pending_payment';

-- =====================================================
-- STEP 3: Create Settlements Table
-- =====================================================

CREATE TABLE IF NOT EXISTS public.settlements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    vendor_id UUID NOT NULL REFERENCES public.vendors(id) ON DELETE RESTRICT,
    
    -- Period dates: Auto-calculated from selected orders' created_at dates (not user input)
    -- These are for reference/reporting only: shows "Orders from X date to Y date"
    -- Calculated as: min(order.created_at) and max(order.created_at) of selected orders
    settlement_period_start DATE NOT NULL,
    settlement_period_end DATE NOT NULL,
    
    -- Financial details
    total_orders INTEGER NOT NULL DEFAULT 0,
    total_order_amount DECIMAL(12, 2) NOT NULL DEFAULT 0,
    total_commission DECIMAL(12, 2) NOT NULL DEFAULT 0,
    total_refunds DECIMAL(12, 2) NOT NULL DEFAULT 0,
    net_settlement_amount DECIMAL(12, 2) NOT NULL DEFAULT 0,
    
    -- Settlement details
    settlement_status TEXT NOT NULL DEFAULT 'pending' CHECK (settlement_status IN ('pending', 'processing', 'completed', 'failed', 'cancelled')),
    settlement_date DATE, -- Date when settlement was processed/completed
    payout_reference TEXT, -- Transaction reference (UPI ID, cheque number, etc.)
    payment_method TEXT CHECK (payment_method IN ('bank_transfer', 'upi', 'neft', 'rtgs', 'imps', 'cash', 'cheque', 'other')),
    
    -- Metadata
    notes TEXT,
    processed_by UUID REFERENCES public.users(id), -- Admin who created/processed the settlement
    processed_at TIMESTAMPTZ,
    
    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Constraints
    CONSTRAINT settlement_period_valid CHECK (settlement_period_end >= settlement_period_start),
    CONSTRAINT net_settlement_positive CHECK (net_settlement_amount >= 0)
);

-- Add comments
COMMENT ON TABLE public.settlements IS 
    'Vendor settlement records. Created by admin selecting specific orders to settle. Dates are auto-calculated from selected orders'' created_at dates for reference/reporting.';
COMMENT ON COLUMN public.settlements.settlement_period_start IS 
    'Auto-calculated: Earliest order creation date from selected orders (for reference: "Orders from X date"). NOT user input.';
COMMENT ON COLUMN public.settlements.settlement_period_end IS 
    'Auto-calculated: Latest order creation date from selected orders (for reference: "Orders to Y date"). NOT user input.';
COMMENT ON COLUMN public.settlements.total_orders IS 
    'Number of orders included in this settlement (from order_ids selected by admin)';
COMMENT ON COLUMN public.settlements.net_settlement_amount IS 
    'Final amount: Admin pays vendor (online orders) OR Vendor pays admin (COD orders)';
COMMENT ON COLUMN public.settlements.payout_reference IS 
    'Transaction reference: UPI ID, cheque number, bank transaction ID, etc.';
COMMENT ON COLUMN public.settlements.processed_by IS 
    'Admin user who created/processed this settlement';
COMMENT ON COLUMN public.settlements.settlement_date IS 
    'Date when settlement was processed/completed (payment date)';

-- =====================================================
-- STEP 4: Create Vendor Ledger Table
-- =====================================================

CREATE TABLE IF NOT EXISTS public.vendor_ledger (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    vendor_id UUID NOT NULL REFERENCES public.vendors(id) ON DELETE RESTRICT,
    
    -- Transaction details
    transaction_type TEXT NOT NULL CHECK (transaction_type IN ('order_commission', 'subscription_payment', 'payout', 'refund', 'adjustment')),
    transaction_date DATE NOT NULL DEFAULT CURRENT_DATE,
    
    -- Financial details
    order_id UUID REFERENCES public.orders(id),
    settlement_id UUID REFERENCES public.settlements(id),
    debit_amount DECIMAL(12, 2) DEFAULT 0, -- Money going out (commission, fees)
    credit_amount DECIMAL(12, 2) DEFAULT 0, -- Money coming in (payouts, refunds)
    balance DECIMAL(12, 2) NOT NULL DEFAULT 0, -- Running balance
    
    -- Description
    description TEXT,
    reference_number TEXT,
    
    -- Metadata
    created_by UUID REFERENCES public.users(id),
    metadata JSONB DEFAULT '{}',
    
    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Constraints
    CONSTRAINT debit_or_credit CHECK (
        (debit_amount > 0 AND credit_amount = 0) OR 
        (credit_amount > 0 AND debit_amount = 0) OR
        (debit_amount = 0 AND credit_amount = 0)
    )
);

-- Add comments
COMMENT ON TABLE public.vendor_ledger IS 'Complete financial ledger for vendor transactions';
COMMENT ON COLUMN public.vendor_ledger.debit_amount IS 'Amount debited (commission, fees)';
COMMENT ON COLUMN public.vendor_ledger.credit_amount IS 'Amount credited (payouts, refunds)';
COMMENT ON COLUMN public.vendor_ledger.balance IS 'Running balance after this transaction';

-- =====================================================
-- STEP 5: Create Payouts Table
-- =====================================================

CREATE TABLE IF NOT EXISTS public.payouts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    vendor_id UUID NOT NULL REFERENCES public.vendors(id) ON DELETE RESTRICT,
    settlement_id UUID REFERENCES public.settlements(id),
    
    -- Payout details
    payout_amount DECIMAL(12, 2) NOT NULL,
    payout_method TEXT NOT NULL CHECK (payout_method IN ('bank_transfer', 'upi', 'neft', 'rtgs', 'imps')),
    payout_status TEXT NOT NULL DEFAULT 'pending' CHECK (payout_status IN ('pending', 'initiated', 'processing', 'completed', 'failed', 'cancelled')),
    
    -- Bank/UPI details (from vendor at time of payout)
    bank_account_number TEXT,
    bank_ifsc_code TEXT,
    bank_account_holder_name TEXT,
    bank_name TEXT,
    upi_id TEXT,
    
    -- Transaction details
    payout_reference TEXT UNIQUE, -- External payment gateway reference
    transaction_id TEXT,
    failure_reason TEXT,
    
    -- Metadata
    initiated_by UUID REFERENCES public.users(id),
    initiated_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    processed_by UUID REFERENCES public.users(id),
    notes TEXT,
    
    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Constraints
    CONSTRAINT payout_amount_positive CHECK (payout_amount > 0)
);

-- Add comments
COMMENT ON TABLE public.payouts IS 'Vendor payout records';
COMMENT ON COLUMN public.payouts.payout_reference IS 'External payment gateway transaction reference';
COMMENT ON COLUMN public.payouts.transaction_id IS 'Bank/UPI transaction ID after completion';

-- =====================================================
-- STEP 6: Add Commission Fields to Orders Table
-- =====================================================

-- Add commission and settlement tracking fields
ALTER TABLE public.orders
ADD COLUMN IF NOT EXISTS commission_rate DECIMAL(5, 2), -- Commission percentage (e.g., 10.00 for 10%)
ADD COLUMN IF NOT EXISTS plan_at_order_time subscription_plan, -- Vendor's plan at order time (immutable)
ADD COLUMN IF NOT EXISTS payment_method_at_order_time TEXT CHECK (payment_method_at_order_time IN ('upi', 'bank', 'cod', 'razorpay', 'stripe', 'cash_on_delivery')),
ADD COLUMN IF NOT EXISTS settlement_status TEXT DEFAULT 'pending' CHECK (settlement_status IN ('pending', 'settled', 'refunded', 'cancelled')),
ADD COLUMN IF NOT EXISTS payout_reference TEXT,
ADD COLUMN IF NOT EXISTS vendor_payable DECIMAL(10, 2) DEFAULT 0, -- Amount vendor should receive (total - commission)
ADD COLUMN IF NOT EXISTS settlement_id UUID REFERENCES public.settlements(id);

-- Populate plan_at_order_time from vendor's current plan for existing orders
UPDATE public.orders o
SET plan_at_order_time = v.subscription_plan
FROM public.vendors v
WHERE o.vendor_id = v.id 
  AND o.plan_at_order_time IS NULL;

-- Calculate vendor_payable for existing orders (total_amount - commission_amount)
UPDATE public.orders
SET vendor_payable = total_amount - commission_amount
WHERE vendor_payable = 0 AND total_amount > 0;

-- Calculate commission_rate for existing orders
UPDATE public.orders
SET commission_rate = CASE 
    WHEN total_amount > 0 THEN (commission_amount / total_amount) * 100
    ELSE 0
END
WHERE commission_rate IS NULL AND total_amount > 0;

-- Add comments
COMMENT ON COLUMN public.orders.commission_rate IS 'Commission percentage applied at order time (immutable)';
COMMENT ON COLUMN public.orders.plan_at_order_time IS 'Vendor subscription plan at order time (immutable snapshot)';
COMMENT ON COLUMN public.orders.payment_method_at_order_time IS 'Payment method used for this order (immutable)';
COMMENT ON COLUMN public.orders.settlement_status IS 'Settlement status: pending, settled, refunded, cancelled';
COMMENT ON COLUMN public.orders.vendor_payable IS 'Amount vendor receives after commission deduction';
COMMENT ON COLUMN public.orders.payout_reference IS 'Payout transaction reference when settled';

-- =====================================================
-- STEP 7: Create Indexes for Performance
-- =====================================================

-- Settlements indexes
CREATE INDEX IF NOT EXISTS idx_settlements_vendor_id ON public.settlements(vendor_id);
CREATE INDEX IF NOT EXISTS idx_settlements_status ON public.settlements(settlement_status);
CREATE INDEX IF NOT EXISTS idx_settlements_period ON public.settlements(settlement_period_start, settlement_period_end);
CREATE INDEX IF NOT EXISTS idx_settlements_created_at ON public.settlements(created_at DESC);

-- Vendor ledger indexes
CREATE INDEX IF NOT EXISTS idx_vendor_ledger_vendor_id ON public.vendor_ledger(vendor_id);
CREATE INDEX IF NOT EXISTS idx_vendor_ledger_transaction_date ON public.vendor_ledger(transaction_date DESC);
CREATE INDEX IF NOT EXISTS idx_vendor_ledger_order_id ON public.vendor_ledger(order_id);
CREATE INDEX IF NOT EXISTS idx_vendor_ledger_settlement_id ON public.vendor_ledger(settlement_id);
CREATE INDEX IF NOT EXISTS idx_vendor_ledger_type ON public.vendor_ledger(transaction_type);

-- Payouts indexes
CREATE INDEX IF NOT EXISTS idx_payouts_vendor_id ON public.payouts(vendor_id);
CREATE INDEX IF NOT EXISTS idx_payouts_status ON public.payouts(payout_status);
CREATE INDEX IF NOT EXISTS idx_payouts_settlement_id ON public.payouts(settlement_id);
CREATE INDEX IF NOT EXISTS idx_payouts_created_at ON public.payouts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payouts_reference ON public.payouts(payout_reference) WHERE payout_reference IS NOT NULL;

-- Orders indexes for commission/settlement
CREATE INDEX IF NOT EXISTS idx_orders_settlement_status ON public.orders(settlement_status);
CREATE INDEX IF NOT EXISTS idx_orders_settlement_id ON public.orders(settlement_id);
CREATE INDEX IF NOT EXISTS idx_orders_plan_at_order_time ON public.orders(plan_at_order_time);
CREATE INDEX IF NOT EXISTS idx_orders_vendor_settlement ON public.orders(vendor_id, settlement_status) WHERE settlement_status = 'pending';

-- Vendors indexes for subscription
CREATE INDEX IF NOT EXISTS idx_vendors_subscription_status ON public.vendors(subscription_status);
CREATE INDEX IF NOT EXISTS idx_vendors_subscription_end_date ON public.vendors(subscription_end_date) WHERE subscription_end_date IS NOT NULL;

-- =====================================================
-- STEP 8: Create Functions and Triggers
-- =====================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for settlements
DROP TRIGGER IF EXISTS update_settlements_updated_at ON public.settlements;
CREATE TRIGGER update_settlements_updated_at
    BEFORE UPDATE ON public.settlements
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Trigger for payouts
DROP TRIGGER IF EXISTS update_payouts_updated_at ON public.payouts;
CREATE TRIGGER update_payouts_updated_at
    BEFORE UPDATE ON public.payouts
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Function to calculate vendor payable and commission for new orders
CREATE OR REPLACE FUNCTION calculate_order_commission()
RETURNS TRIGGER AS $$
DECLARE
    vendor_plan subscription_plan;
    payment_method TEXT;
    commission_rate DECIMAL(5, 2);
    commission_amount DECIMAL(10, 2);
BEGIN
    -- Get vendor's current subscription plan
    SELECT subscription_plan INTO vendor_plan
    FROM public.vendors
    WHERE id = NEW.vendor_id;
    
    -- Get payment method from payment gateway enum or default
    -- This should be set from the payments table or order metadata
    -- For now, we'll set it to 'cod' as default (should be updated from actual payment data)
    payment_method := COALESCE(NEW.payment_method_at_order_time, 'cod');
    
    -- Calculate commission based on plan and payment method
    -- Free: UPI=10%, Bank=10%, COD=10%
    -- Base: UPI=7%, Bank=7%, COD=7%
    -- Growth: UPI=5%, Bank=0%, COD=0%
    commission_rate := CASE 
        WHEN vendor_plan = 'free' THEN 10.00
        WHEN vendor_plan = 'base' THEN 
            CASE 
                WHEN payment_method IN ('upi', 'bank', 'razorpay', 'stripe') THEN 7.00
                WHEN payment_method IN ('cod', 'cash_on_delivery') THEN 7.00
                ELSE 10.00
            END
        WHEN vendor_plan = 'growth' THEN
            CASE 
                WHEN payment_method IN ('upi', 'razorpay', 'stripe') THEN 5.00
                WHEN payment_method IN ('bank') THEN 0.00
                WHEN payment_method IN ('cod', 'cash_on_delivery') THEN 0.00
                ELSE 5.00
            END
        ELSE 10.00 -- Default fallback
    END;
    
    -- Calculate commission amount
    commission_amount := (NEW.total_amount * commission_rate / 100);
    
    -- Update order with commission details
    NEW.plan_at_order_time := vendor_plan;
    NEW.payment_method_at_order_time := payment_method;
    NEW.commission_rate := commission_rate;
    NEW.commission_amount := commission_amount;
    NEW.vendor_payable := NEW.total_amount - commission_amount;
    NEW.settlement_status := 'pending';
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-calculate commission on order insert
DROP TRIGGER IF EXISTS trigger_calculate_order_commission ON public.orders;
CREATE TRIGGER trigger_calculate_order_commission
    BEFORE INSERT ON public.orders
    FOR EACH ROW
    EXECUTE FUNCTION calculate_order_commission();

-- =====================================================
-- STEP 9: Add RLS Policies (Basic - should be expanded)
-- =====================================================

-- Enable RLS on new tables
ALTER TABLE public.settlements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendor_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payouts ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist (idempotent migration)
DROP POLICY IF EXISTS "Admins can view all settlements" ON public.settlements;
DROP POLICY IF EXISTS "Admins can manage all settlements" ON public.settlements;
DROP POLICY IF EXISTS "Vendors can view own settlements" ON public.settlements;
DROP POLICY IF EXISTS "Admins can view all vendor ledger" ON public.vendor_ledger;
DROP POLICY IF EXISTS "Vendors can view own ledger" ON public.vendor_ledger;
DROP POLICY IF EXISTS "Admins can view all payouts" ON public.payouts;
DROP POLICY IF EXISTS "Vendors can view own payouts" ON public.payouts;

-- Basic policies (should be expanded in a separate RLS migration)
-- Admins can see all
CREATE POLICY "Admins can view all settlements"
    ON public.settlements FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.users
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

CREATE POLICY "Admins can manage all settlements"
    ON public.settlements FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM public.users
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- Vendors can view their own settlements
CREATE POLICY "Vendors can view own settlements"
    ON public.settlements FOR SELECT
    USING (vendor_id IN (
        SELECT vendor_id FROM public.vendor_members
        WHERE user_id = auth.uid()
    ));

-- Similar policies for vendor_ledger and payouts
CREATE POLICY "Admins can view all vendor ledger"
    ON public.vendor_ledger FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.users
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

CREATE POLICY "Vendors can view own ledger"
    ON public.vendor_ledger FOR SELECT
    USING (vendor_id IN (
        SELECT vendor_id FROM public.vendor_members
        WHERE user_id = auth.uid()
    ));

CREATE POLICY "Admins can view all payouts"
    ON public.payouts FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.users
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

CREATE POLICY "Vendors can view own payouts"
    ON public.payouts FOR SELECT
    USING (vendor_id IN (
        SELECT vendor_id FROM public.vendor_members
        WHERE user_id = auth.uid()
    ));

-- =====================================================
-- Migration Complete
-- =====================================================
