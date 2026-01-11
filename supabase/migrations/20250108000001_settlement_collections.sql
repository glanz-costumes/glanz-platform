-- =====================================================
-- Settlement Collections System
-- MNC-Level Implementation for Manual Collection Tracking
-- Tracks manual collection of amounts from vendors (COD orders)
-- =====================================================
-- 
-- Business Logic:
-- - COD orders: Vendor owes commission to admin
-- - Admin manually collects this amount from vendor
-- - Collections can be partial (multiple collections per vendor)
-- - Each collection records: total, collected, due, payment method, reference
-- - Immutable records for audit trail
-- =====================================================

-- =====================================================
-- STEP 1: Create Settlement Collections Table
-- =====================================================

CREATE TABLE IF NOT EXISTS public.settlement_collections (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Foreign keys
    vendor_id UUID NOT NULL REFERENCES public.vendors(id) ON DELETE RESTRICT,
    settlement_id UUID REFERENCES public.settlements(id) ON DELETE SET NULL,
    
    -- Collection financial details
    total_amount DECIMAL(12, 2) NOT NULL CHECK (total_amount >= 0), -- Total amount due (editable for adjustments)
    collected_amount DECIMAL(12, 2) NOT NULL CHECK (collected_amount > 0), -- Amount being collected now
    due_amount DECIMAL(12, 2) NOT NULL CHECK (due_amount >= 0), -- Remaining due after this collection (calculated)
    
    -- Payment method and reference
    payment_method TEXT NOT NULL CHECK (payment_method IN ('upi', 'cash', 'bank_transfer', 'neft', 'rtgs', 'imps', 'cheque', 'other')),
    reference_id TEXT, -- UPI transaction ID, cheque number, bank reference, etc.
    
    -- Collection metadata
    collection_date DATE NOT NULL DEFAULT CURRENT_DATE,
    notes TEXT, -- Additional notes about collection
    collected_by UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT, -- Admin who collected
    collected_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    
    -- Business constraints
    CONSTRAINT total_greater_than_or_equal_collected CHECK (total_amount >= collected_amount),
    -- Allow small floating point differences (0.01) due to decimal precision
    CONSTRAINT valid_due_calculation CHECK (
      ABS(due_amount - (total_amount - collected_amount)) < 0.01
    )
);

-- =====================================================
-- STEP 2: Add Indexes for Performance
-- =====================================================

-- Vendor lookups (most common query)
CREATE INDEX IF NOT EXISTS idx_settlement_collections_vendor_id 
    ON public.settlement_collections(vendor_id);

-- Settlement linking (optional but useful)
CREATE INDEX IF NOT EXISTS idx_settlement_collections_settlement_id 
    ON public.settlement_collections(settlement_id) 
    WHERE settlement_id IS NOT NULL;

-- Date-based queries (reports, filtering)
CREATE INDEX IF NOT EXISTS idx_settlement_collections_collection_date 
    ON public.settlement_collections(collection_date DESC);

-- Admin who collected (audit queries)
CREATE INDEX IF NOT EXISTS idx_settlement_collections_collected_by 
    ON public.settlement_collections(collected_by);

-- Composite index for vendor financial queries
CREATE INDEX IF NOT EXISTS idx_settlement_collections_vendor_date 
    ON public.settlement_collections(vendor_id, collection_date DESC);

-- Reference ID lookup (for duplicate detection, reconciliation)
CREATE INDEX IF NOT EXISTS idx_settlement_collections_reference_id 
    ON public.settlement_collections(reference_id) 
    WHERE reference_id IS NOT NULL;

-- Payment method filtering (reports)
CREATE INDEX IF NOT EXISTS idx_settlement_collections_payment_method 
    ON public.settlement_collections(payment_method);

-- =====================================================
-- STEP 3: Row Level Security (RLS) Policies
-- =====================================================

ALTER TABLE public.settlement_collections ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist (idempotent migration)
DROP POLICY IF EXISTS "Admins can view all settlement collections" ON public.settlement_collections;
DROP POLICY IF EXISTS "Admins can update settlement collections" ON public.settlement_collections;

-- Admins can view all collection records (full access)
CREATE POLICY "Admins can view all settlement collections"
    ON public.settlement_collections
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.users
            WHERE id = auth.uid() 
            AND role = 'admin'
        )
    );

-- Only admins can insert collections (via service role in API)
-- This is enforced at the API level using service role key
-- We don't create an INSERT policy to ensure only API (service role) can insert

-- Only admins can update collections (rare, for corrections)
CREATE POLICY "Admins can update settlement collections"
    ON public.settlement_collections
    FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM public.users
            WHERE id = auth.uid() 
            AND role = 'admin'
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.users
            WHERE id = auth.uid() 
            AND role = 'admin'
        )
    );

-- No delete policy (immutable records - corrections via new transactions)
-- If delete is needed, it must be done via service role

-- =====================================================
-- STEP 4: Add Comments for Documentation
-- =====================================================

COMMENT ON TABLE public.settlement_collections IS 
    'Manual collection records for COD settlements. Tracks partial/full collections from vendors who owe commission to admin. Immutable audit trail.';

COMMENT ON COLUMN public.settlement_collections.vendor_id IS 
    'Vendor who owes the commission amount (from COD orders)';

COMMENT ON COLUMN public.settlement_collections.settlement_id IS 
    'Optional link to settlement record if collection is part of a formal settlement';

COMMENT ON COLUMN public.settlement_collections.total_amount IS 
    'Total amount due at time of collection (can be adjusted for corrections/adjustments)';

COMMENT ON COLUMN public.settlement_collections.collected_amount IS 
    'Amount being collected in this specific transaction (must be > 0)';

COMMENT ON COLUMN public.settlement_collections.due_amount IS 
    'Remaining due amount after this collection (calculated as total_amount - collected_amount)';

COMMENT ON COLUMN public.settlement_collections.payment_method IS 
    'Method used: upi, cash, bank_transfer, neft, rtgs, imps, cheque, other';

COMMENT ON COLUMN public.settlement_collections.reference_id IS 
    'Transaction reference: UPI ID, cheque number, bank transaction ID, NEFT/RTGS reference, etc.';

COMMENT ON COLUMN public.settlement_collections.collection_date IS 
    'Date when collection occurred (defaults to current date, but can be set for backdated collections)';

COMMENT ON COLUMN public.settlement_collections.collected_by IS 
    'Admin user who recorded this collection (for audit trail)';

COMMENT ON COLUMN public.settlement_collections.collected_at IS 
    'Timestamp when collection was recorded in system (for audit trail)';

-- =====================================================
-- STEP 5: Add Trigger for updated_at
-- =====================================================

-- Drop trigger if it exists (idempotent migration)
DROP TRIGGER IF EXISTS update_settlement_collections_updated_at ON public.settlement_collections;

CREATE TRIGGER update_settlement_collections_updated_at
    BEFORE UPDATE ON public.settlement_collections
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- STEP 6: Create Helper View for Vendor Collection Summary
-- =====================================================

CREATE OR REPLACE VIEW public.vendor_collection_summary AS
SELECT 
    vendor_id,
    COUNT(*) as total_collections,
    SUM(collected_amount) as total_collected,
    MAX(collection_date) as last_collection_date,
    MAX(collected_at) as last_collected_at,
    -- Get latest due amount (from most recent collection)
    (
        SELECT due_amount 
        FROM public.settlement_collections sc2
        WHERE sc2.vendor_id = sc.vendor_id
        ORDER BY collection_date DESC, collected_at DESC
        LIMIT 1
    ) as current_due_amount,
    -- Count by payment method
    COUNT(*) FILTER (WHERE payment_method = 'upi') as upi_count,
    COUNT(*) FILTER (WHERE payment_method = 'cash') as cash_count,
    COUNT(*) FILTER (WHERE payment_method = 'bank_transfer') as bank_transfer_count,
    COUNT(*) FILTER (WHERE payment_method IN ('neft', 'rtgs', 'imps')) as bank_count,
    COUNT(*) FILTER (WHERE payment_method = 'cheque') as cheque_count
FROM public.settlement_collections sc
GROUP BY vendor_id;

COMMENT ON VIEW public.vendor_collection_summary IS 
    'Aggregated collection summary per vendor for quick financial overview';

-- Grant access to admins
GRANT SELECT ON public.vendor_collection_summary TO authenticated;

-- =====================================================
-- STEP 7: Add Index to Audit Logs for Settlement Collections
-- =====================================================

-- This ensures audit logs for collections are easily queryable
CREATE INDEX IF NOT EXISTS idx_audit_logs_settlement_collections
    ON public.audit_logs(resource_type, resource_id)
    WHERE resource_type = 'settlement_collection';

-- =====================================================
-- MIGRATION COMPLETE
-- =====================================================
