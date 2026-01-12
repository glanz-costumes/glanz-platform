-- =====================================================
-- Performance Optimizations for Superadmin Panel
-- =====================================================
-- Date: 2026-01-13
-- Purpose: Optimize queries for Orders, Vendors, and Financial Summary
-- Goals: Keyset pagination indexes, optimized views, financial summary function
-- =====================================================

-- =====================================================
-- STEP 1: Additional Indexes for Keyset Pagination
-- =====================================================
-- Composite indexes for efficient cursor-based pagination
-- Using (created_at DESC, id DESC) for consistent ordering

-- Orders: Primary pagination index (most common query pattern)
CREATE INDEX IF NOT EXISTS idx_orders_created_at_id_desc 
ON public.orders(created_at DESC, id DESC);

-- Orders: Filtered by vendor with pagination
CREATE INDEX IF NOT EXISTS idx_orders_vendor_created_at_id_desc 
ON public.orders(vendor_id, created_at DESC, id DESC) 
WHERE vendor_id IS NOT NULL;

-- Orders: Filtered by status with pagination
CREATE INDEX IF NOT EXISTS idx_orders_status_created_at_id_desc 
ON public.orders(status, created_at DESC, id DESC);

-- Orders: Filtered by settlement_status with pagination
CREATE INDEX IF NOT EXISTS idx_orders_settlement_status_created_at_id_desc 
ON public.orders(settlement_status, created_at DESC, id DESC) 
WHERE settlement_status IS NOT NULL;

-- Orders: Filtered by payment_method_at_order_time (for financial queries)
CREATE INDEX IF NOT EXISTS idx_orders_payment_method_created_at_id_desc 
ON public.orders(payment_method_at_order_time, created_at DESC, id DESC) 
WHERE payment_method_at_order_time IS NOT NULL;

-- Orders: Composite for vendor + status + date range queries
CREATE INDEX IF NOT EXISTS idx_orders_vendor_status_created_at_id_desc 
ON public.orders(vendor_id, status, created_at DESC, id DESC);

-- Orders: For order_number searches (already has unique index, but add for ILIKE)
CREATE INDEX IF NOT EXISTS idx_orders_order_number_pattern 
ON public.orders USING gin(order_number gin_trgm_ops);

-- Vendors: Primary pagination index
CREATE INDEX IF NOT EXISTS idx_vendors_created_at_id_desc 
ON public.vendors(created_at DESC, id DESC);

-- Vendors: Status + pagination
CREATE INDEX IF NOT EXISTS idx_vendors_status_created_at_id_desc 
ON public.vendors(status, created_at DESC, id DESC);

-- Order items: Count aggregation optimization
CREATE INDEX IF NOT EXISTS idx_order_items_order_id_count 
ON public.order_items(order_id) 
INCLUDE (id);

-- =====================================================
-- STEP 2: Optimized Orders List View
-- =====================================================
-- Read-optimized view with only columns needed for list display
-- Includes denormalized vendor/customer names to avoid joins

CREATE OR REPLACE VIEW public.orders_list_view AS
SELECT 
    o.id,
    o.order_number,
    o.created_at,
    o.updated_at,
    o.status,
    o.total_amount,
    o.commission_amount,
    o.vendor_payable,
    o.settlement_id,
    o.settlement_status,
    o.payment_method_at_order_time,
    o.plan_at_order_time,
    -- Denormalized vendor info (lightweight)
    v.id AS vendor_id,
    v.store_name AS vendor_store_name,
    v.email AS vendor_email,
    -- Denormalized customer info (lightweight)
    u.id AS customer_id,
    u.full_name AS customer_full_name,
    u.email AS customer_email,
    u.phone AS customer_phone,
    -- Payment status (from first payment)
    COALESCE(
        (SELECT p.status FROM public.payments p 
         WHERE p.order_id = o.id 
         ORDER BY p.created_at ASC 
         LIMIT 1),
        'pending'
    ) AS payment_status,
    -- Items count (pre-computed)
    COALESCE(
        (SELECT COUNT(*)::INTEGER FROM public.order_items oi WHERE oi.order_id = o.id),
        0
    ) AS items_count
FROM public.orders o
LEFT JOIN public.vendors v ON o.vendor_id = v.id
LEFT JOIN public.users u ON o.customer_id = u.id;

COMMENT ON VIEW public.orders_list_view IS 
'Optimized view for orders list page. Includes only essential columns and denormalized vendor/customer names to avoid N+1 queries.';

-- Grant access to authenticated users (admin role)
GRANT SELECT ON public.orders_list_view TO authenticated;

-- =====================================================
-- STEP 3: Financial Summary Function
-- =====================================================
-- Computes financial aggregates for a vendor efficiently
-- Uses indexed filters and returns compact result

CREATE OR REPLACE FUNCTION public.get_vendor_financial_summary(
    p_vendor_id UUID,
    p_date_from TIMESTAMPTZ DEFAULT NULL,
    p_date_to TIMESTAMPTZ DEFAULT NULL
)
RETURNS TABLE (
    -- Pending orders (delivered, not settled)
    pending_vendor_owes NUMERIC,
    pending_admin_owes NUMERIC,
    pending_orders_count BIGINT,
    pending_net_amount NUMERIC,
    
    -- Collections (COD commission collected)
    total_collected NUMERIC,
    current_due NUMERIC,
    transactions_count BIGINT,
    
    -- Settlements
    total_paid_to_vendor NUMERIC,
    total_collected_from_vendor NUMERIC,
    completed_settlements_count BIGINT,
    
    -- Totals
    vendor_owes_total NUMERIC,
    admin_owes_total NUMERIC,
    net_balance NUMERIC
) AS $$
BEGIN
    RETURN QUERY
    WITH pending_orders AS (
        SELECT 
            COALESCE(SUM(CASE 
                WHEN o.payment_method_at_order_time IN ('cod', 'cash_on_delivery') 
                THEN o.commission_amount ELSE 0 END), 0) AS vendor_owes,
            COALESCE(SUM(CASE 
                WHEN o.payment_method_at_order_time NOT IN ('cod', 'cash_on_delivery') 
                THEN o.vendor_payable ELSE 0 END), 0) AS admin_owes,
            COUNT(*) AS orders_count
        FROM public.orders o
        WHERE o.vendor_id = p_vendor_id
            AND o.status = 'delivered'
            AND o.settlement_id IS NULL
            AND (p_date_from IS NULL OR o.created_at >= p_date_from)
            AND (p_date_to IS NULL OR o.created_at <= p_date_to)
    ),
    collections AS (
        SELECT 
            COALESCE(SUM(c.amount), 0) AS total_collected,
            COALESCE(SUM(c.current_due), 0) AS current_due,
            COUNT(*) AS transactions_count
        FROM public.collections c
        WHERE c.vendor_id = p_vendor_id
            AND (p_date_from IS NULL OR c.created_at >= p_date_from)
            AND (p_date_to IS NULL OR c.created_at <= p_date_to)
    ),
    settlements AS (
        SELECT 
            COALESCE(SUM(CASE 
                WHEN s.settlement_status = 'completed' 
                THEN s.net_settlement_amount ELSE 0 END), 0) AS paid_to_vendor,
            COALESCE(SUM(CASE 
                WHEN s.settlement_status = 'completed' AND s.net_settlement_amount < 0
                THEN ABS(s.net_settlement_amount) ELSE 0 END), 0) AS collected_from_vendor,
            COUNT(*) FILTER (WHERE s.settlement_status = 'completed') AS completed_count
        FROM public.settlements s
        WHERE s.vendor_id = p_vendor_id
            AND (p_date_from IS NULL OR s.created_at >= p_date_from)
            AND (p_date_to IS NULL OR s.created_at <= p_date_to)
    )
    SELECT 
        po.vendor_owes::NUMERIC,
        po.admin_owes::NUMERIC,
        po.orders_count,
        (po.admin_owes - po.vendor_owes)::NUMERIC AS pending_net_amount,
        c.total_collected::NUMERIC,
        c.current_due::NUMERIC,
        c.transactions_count,
        s.paid_to_vendor::NUMERIC,
        s.collected_from_vendor::NUMERIC,
        s.completed_count,
        (po.vendor_owes + s.collected_from_vendor)::NUMERIC AS vendor_owes_total,
        (po.admin_owes + s.paid_to_vendor)::NUMERIC AS admin_owes_total,
        ((po.admin_owes + s.paid_to_vendor) - (po.vendor_owes + s.collected_from_vendor))::NUMERIC AS net_balance
    FROM pending_orders po
    CROSS JOIN collections c
    CROSS JOIN settlements s;
END;
$$ LANGUAGE plpgsql STABLE;

COMMENT ON FUNCTION public.get_vendor_financial_summary IS 
'Computes financial summary for a vendor efficiently using indexed queries. Returns pending orders, collections, settlements, and net balance.';

-- Grant execute to authenticated users
GRANT EXECUTE ON FUNCTION public.get_vendor_financial_summary(UUID, TIMESTAMPTZ, TIMESTAMPTZ) TO authenticated;

-- =====================================================
-- STEP 4: Orders Count Function (Avoid COUNT(*) on large tables)
-- =====================================================
-- For paginated lists, we can estimate or cache counts
-- This function provides a fast approximate count using table statistics

CREATE OR REPLACE FUNCTION public.get_orders_approximate_count(
    p_vendor_id UUID DEFAULT NULL,
    p_status TEXT DEFAULT NULL,
    p_settlement_status TEXT DEFAULT NULL
)
RETURNS BIGINT AS $$
DECLARE
    v_count BIGINT;
BEGIN
    -- Use table statistics for fast approximate count when no filters
    IF p_vendor_id IS NULL AND p_status IS NULL AND p_settlement_status IS NULL THEN
        -- Use pg_class reltuples for very fast approximate count
        SELECT reltuples::BIGINT INTO v_count
        FROM pg_class
        WHERE relname = 'orders';
        
        RETURN COALESCE(v_count, 0);
    END IF;
    
    -- For filtered queries, do actual count (but with indexes it's fast)
    SELECT COUNT(*) INTO v_count
    FROM public.orders o
    WHERE (p_vendor_id IS NULL OR o.vendor_id = p_vendor_id)
        AND (p_status IS NULL OR o.status::TEXT = p_status)
        AND (p_settlement_status IS NULL OR o.settlement_status = p_settlement_status);
    
    RETURN v_count;
END;
$$ LANGUAGE plpgsql STABLE;

COMMENT ON FUNCTION public.get_orders_approximate_count IS 
'Returns approximate count for orders list (uses table stats when no filters, actual count when filtered).';

GRANT EXECUTE ON FUNCTION public.get_orders_approximate_count(UUID, TEXT, TEXT) TO authenticated;

-- =====================================================
-- Migration Complete
-- =====================================================
