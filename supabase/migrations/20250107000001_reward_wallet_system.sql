-- =====================================================
-- Glanz Rewards & Wallet System Schema Migration
-- =====================================================
-- Date: 2025-01-07
-- Purpose: Create ledger-based reward points system
-- 
-- Core Principles:
-- 1. Ledger-based: Balance = sum of transactions (never direct updates)
-- 2. Immutable transactions: Never update/delete, only create new entries
-- 3. Admin-controlled: All rules and adjustments via superadmin
-- 4. Secure: All calculations server-side only
-- =====================================================

-- =====================================================
-- STEP 1: Create reward_wallets table
-- =====================================================
-- One wallet per customer only
CREATE TABLE IF NOT EXISTS public.reward_wallets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'blocked')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    -- Ensure one wallet per user
    UNIQUE(user_id)
);

-- Index for fast lookups
CREATE INDEX IF NOT EXISTS idx_reward_wallets_user_id ON public.reward_wallets(user_id);
CREATE INDEX IF NOT EXISTS idx_reward_wallets_status ON public.reward_wallets(status);

-- =====================================================
-- STEP 2: Create reward_transactions table (HEART OF SYSTEM)
-- =====================================================
-- Immutable ledger entries - NEVER update or delete
CREATE TABLE IF NOT EXISTS public.reward_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    wallet_id UUID NOT NULL REFERENCES public.reward_wallets(id) ON DELETE CASCADE,
    order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
    
    -- Transaction type
    type TEXT NOT NULL CHECK (type IN (
        'EARN',              -- Points earned (order delivered, promotional, etc.)
        'REDEEM',            -- Points redeemed (used in checkout)
        'REVERSAL',          -- Reversal of EARN (refund/return)
        'EXPIRY',            -- Points expired
        'ADMIN_ADJUSTMENT'   -- Manual admin adjustment
    )),
    
    -- Points amount (positive for EARN, negative for REDEEM/EXPIRY/ADMIN_DEDUCT)
    points DECIMAL(10, 2) NOT NULL,
    
    -- Reason enum (not free text for security)
    reason TEXT NOT NULL CHECK (reason IN (
        -- EARN reasons
        'ORDER_COMPLETED',
        'FIRST_ORDER',
        'PROMOTIONAL',
        'REFERRAL',
        'ADMIN_CREDIT',
        
        -- REDEEM reasons
        'CHECKOUT_REDEMPTION',
        
        -- REVERSAL reasons
        'ORDER_REFUNDED',
        'ORDER_RETURNED',
        'ORDER_CANCELLED',
        
        -- EXPIRY reasons
        'POINTS_EXPIRED',
        
        -- ADMIN_ADJUSTMENT reasons
        'ADMIN_CREDIT',
        'ADMIN_DEBIT',
        'FRAUD_CORRECTION',
        'GOODWILL_GESTURE'
    )),
    
    -- Reference information
    reference_id TEXT,  -- Order number, refund ID, admin action ID, etc.
    reference_type TEXT, -- 'order', 'refund', 'admin_action', etc.
    
    -- Metadata
    metadata JSONB DEFAULT '{}',  -- Additional context (rule_id, expiry_date, etc.)
    
    -- Audit fields
    created_by TEXT NOT NULL DEFAULT 'system',  -- 'system' or admin user_id
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    -- Expiry tracking (for EARN transactions)
    expiry_at TIMESTAMPTZ,  -- When these points expire (null = no expiry)
    
    -- Immutability marker (for future protection)
    immutable BOOLEAN NOT NULL DEFAULT true
);

-- Indexes for performance (CRITICAL for speed)
CREATE INDEX IF NOT EXISTS idx_reward_transactions_wallet_id ON public.reward_transactions(wallet_id);
CREATE INDEX IF NOT EXISTS idx_reward_transactions_order_id ON public.reward_transactions(order_id);
CREATE INDEX IF NOT EXISTS idx_reward_transactions_type ON public.reward_transactions(type);
CREATE INDEX IF NOT EXISTS idx_reward_transactions_created_at ON public.reward_transactions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reward_transactions_expiry ON public.reward_transactions(expiry_at) WHERE expiry_at IS NOT NULL;
-- Composite index for balance calculation (most common query)
CREATE INDEX IF NOT EXISTS idx_reward_transactions_wallet_expiry ON public.reward_transactions(wallet_id, expiry_at) WHERE expiry_at IS NULL OR expiry_at > NOW();
-- Index for filtering by type and date (for reports)
CREATE INDEX IF NOT EXISTS idx_reward_transactions_type_date ON public.reward_transactions(type, created_at DESC);

-- =====================================================
-- STEP 3: Create reward_rules table (Admin-controlled)
-- =====================================================
-- Defines how points are earned
CREATE TABLE IF NOT EXISTS public.reward_rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Rule identification
    name TEXT NOT NULL,
    description TEXT,
    
    -- When this rule applies
    action_type TEXT NOT NULL CHECK (action_type IN (
        'ORDER_COMPLETED',   -- Points on order delivery
        'FIRST_ORDER',       -- Bonus for first order
        'PROMOTIONAL',       -- Campaign/promotional points
        'REFERRAL'           -- Referral rewards
    )),
    
    -- Calculation method
    calculation_type TEXT NOT NULL CHECK (calculation_type IN ('percentage', 'flat')),
    value DECIMAL(10, 2) NOT NULL,  -- Percentage (e.g., 2.00 for 2%) or flat amount
    
    -- Limits
    max_cap_per_order DECIMAL(10, 2),  -- Max points per order (null = no limit)
    max_cap_per_user DECIMAL(10, 2),   -- Max points per user lifetime (null = no limit)
    max_cap_per_day DECIMAL(10, 2),    -- Max points per day (null = no limit)
    
    -- Expiry
    expiry_days INTEGER,  -- Points expire after N days (null = no expiry)
    
    -- Eligibility
    min_order_value DECIMAL(10, 2),  -- Minimum order value to earn (null = no minimum)
    applicable_to_all_vendors BOOLEAN NOT NULL DEFAULT true,
    vendor_ids UUID[],  -- If applicable_to_all_vendors = false, list specific vendor IDs
    
    -- Status
    active BOOLEAN NOT NULL DEFAULT true,
    priority INTEGER NOT NULL DEFAULT 0,  -- Higher priority rules apply first
    
    -- Audit
    created_by UUID REFERENCES public.users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_by UUID REFERENCES public.users(id)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_reward_rules_action_type ON public.reward_rules(action_type);
CREATE INDEX IF NOT EXISTS idx_reward_rules_active ON public.reward_rules(active) WHERE active = true;
CREATE INDEX IF NOT EXISTS idx_reward_rules_priority ON public.reward_rules(priority DESC, active);
-- Composite index for rule lookup (most common query pattern)
CREATE INDEX IF NOT EXISTS idx_reward_rules_lookup ON public.reward_rules(action_type, active, priority DESC) WHERE active = true;

-- =====================================================
-- STEP 4: Create helper function to calculate wallet balance
-- =====================================================
-- This function calculates balance from transactions (ledger-based)
CREATE OR REPLACE FUNCTION public.get_wallet_balance(wallet_uuid UUID)
RETURNS DECIMAL(10, 2) AS $$
DECLARE
    balance DECIMAL(10, 2);
BEGIN
    SELECT COALESCE(SUM(points), 0)
    INTO balance
    FROM public.reward_transactions
    WHERE wallet_id = wallet_uuid
      AND (expiry_at IS NULL OR expiry_at > NOW());  -- Exclude expired points
    
    RETURN COALESCE(balance, 0);
END;
$$ LANGUAGE plpgsql STABLE;

-- =====================================================
-- STEP 5: Create function to get available points (non-expired)
-- =====================================================
CREATE OR REPLACE FUNCTION public.get_available_points(wallet_uuid UUID)
RETURNS DECIMAL(10, 2) AS $$
DECLARE
    available DECIMAL(10, 2);
BEGIN
    SELECT COALESCE(SUM(points), 0)
    INTO available
    FROM public.reward_transactions
    WHERE wallet_id = wallet_uuid
      AND (expiry_at IS NULL OR expiry_at > NOW())
      AND type IN ('EARN', 'ADMIN_ADJUSTMENT');  -- Only earned points, not redeemed
    
    RETURN COALESCE(available, 0);
END;
$$ LANGUAGE plpgsql STABLE;

-- =====================================================
-- STEP 6: Create function to auto-create wallet on user creation
-- =====================================================
CREATE OR REPLACE FUNCTION public.auto_create_reward_wallet()
RETURNS TRIGGER AS $$
BEGIN
    -- Only create wallet for customers (role = 'customer')
    IF NEW.role = 'customer' THEN
        INSERT INTO public.reward_wallets (user_id, status)
        VALUES (NEW.id, 'active')
        ON CONFLICT (user_id) DO NOTHING;  -- Prevent duplicates
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-create wallet
DROP TRIGGER IF EXISTS trigger_auto_create_reward_wallet ON public.users;
CREATE TRIGGER trigger_auto_create_reward_wallet
    AFTER INSERT ON public.users
    FOR EACH ROW
    EXECUTE FUNCTION public.auto_create_reward_wallet();

-- Also create wallets for existing customers
INSERT INTO public.reward_wallets (user_id, status)
SELECT id, 'active'
FROM public.users
WHERE role = 'customer'
  AND id NOT IN (SELECT user_id FROM public.reward_wallets)
ON CONFLICT (user_id) DO NOTHING;

-- =====================================================
-- STEP 7: RLS Policies (Security) - PRO LEVEL
-- =====================================================

-- Enable RLS on all tables
ALTER TABLE public.reward_wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reward_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reward_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reward_admin_actions ENABLE ROW LEVEL SECURITY;

-- Reward wallets: Users can only see their own wallet
CREATE POLICY "Users can view own wallet"
    ON public.reward_wallets
    FOR SELECT
    USING (auth.uid() = user_id);

-- Reward wallets: Users cannot insert/update/delete (only system can)
-- Admin operations use service role which bypasses RLS

-- Reward transactions: Users can only see their own transactions
CREATE POLICY "Users can view own transactions"
    ON public.reward_transactions
    FOR SELECT
    USING (
        wallet_id IN (
            SELECT id FROM public.reward_wallets WHERE user_id = auth.uid()
        )
    );

-- Reward transactions: No direct inserts from users (only system/admin via service role)
-- This ensures ledger integrity

-- Reward rules: Public read (customers need to see active rules)
CREATE POLICY "Anyone can view active reward rules"
    ON public.reward_rules
    FOR SELECT
    USING (active = true);

-- Reward rules: Only admins can modify (via service role)
-- No user-facing policies needed

-- Reward admin actions: Only admins can view (via service role)
-- No user-facing policies needed

-- IMPORTANT: All write operations (INSERT/UPDATE/DELETE) must use service role
-- This ensures only backend/Edge Functions can modify data

-- =====================================================
-- STEP 8: Create audit log table for admin actions
-- =====================================================
-- Track all admin actions on reward system
CREATE TABLE IF NOT EXISTS public.reward_admin_actions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    admin_id UUID NOT NULL REFERENCES public.users(id),
    action_type TEXT NOT NULL CHECK (action_type IN (
        'RULE_CREATED',
        'RULE_UPDATED',
        'RULE_DELETED',
        'POINTS_ADJUSTED',
        'WALLET_BLOCKED',
        'WALLET_UNBLOCKED'
    )),
    target_type TEXT NOT NULL,  -- 'rule', 'wallet', 'transaction'
    target_id UUID NOT NULL,
    details JSONB DEFAULT '{}',
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reward_admin_actions_admin_id ON public.reward_admin_actions(admin_id);
CREATE INDEX IF NOT EXISTS idx_reward_admin_actions_created_at ON public.reward_admin_actions(created_at DESC);

-- =====================================================
-- STEP 9: Add comments for documentation
-- =====================================================
COMMENT ON TABLE public.reward_wallets IS 'One wallet per customer. Balance calculated from transactions.';
COMMENT ON TABLE public.reward_transactions IS 'Immutable ledger. Never update/delete. Balance = SUM(points).';
COMMENT ON TABLE public.reward_rules IS 'Admin-controlled rules for earning points.';
COMMENT ON FUNCTION public.get_wallet_balance(UUID) IS 'Calculate wallet balance from transactions (excludes expired points)';
COMMENT ON FUNCTION public.get_available_points(UUID) IS 'Get available points (non-expired, non-redeemed)';

-- =====================================================
-- Migration Complete
-- =====================================================
