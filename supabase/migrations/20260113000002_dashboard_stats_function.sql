-- =====================================================
-- Dashboard Stats Function
-- =====================================================
-- Date: 2026-01-13
-- Purpose: Single query to get all dashboard statistics
-- Replaces 4 separate COUNT(*) queries with one optimized function
-- =====================================================

-- Dashboard stats function - returns all stats in one query
CREATE OR REPLACE FUNCTION get_dashboard_stats()
RETURNS JSON AS $$
DECLARE
    v_stats JSON;
BEGIN
    SELECT json_build_object(
        'totalVendors', (
            SELECT COUNT(*)::BIGINT FROM public.vendors
        ),
        'activeVendors', (
            SELECT COUNT(*)::BIGINT FROM public.vendors WHERE status = 'active'
        ),
        'suspendedVendors', (
            SELECT COUNT(*)::BIGINT FROM public.vendors WHERE status = 'suspended'
        ),
        'totalProducts', (
            SELECT COALESCE(reltuples::BIGINT, 0) 
            FROM pg_class 
            WHERE relname = 'products'
        ),
        'totalOrders', (
            SELECT COALESCE(reltuples::BIGINT, 0) 
            FROM pg_class 
            WHERE relname = 'orders'
        ),
        'recentVendors', (
            SELECT COALESCE(json_agg(row_to_json(v)), '[]'::json)
            FROM (
                SELECT 
                    id, 
                    store_name, 
                    business_name, 
                    status, 
                    created_at
                FROM public.vendors 
                ORDER BY created_at DESC 
                LIMIT 5
            ) v
        )
    ) INTO v_stats;
    
    RETURN v_stats;
END;
$$ LANGUAGE plpgsql STABLE;

COMMENT ON FUNCTION get_dashboard_stats IS 
'Returns all dashboard statistics in a single query. Uses table statistics for approximate counts on large tables.';

-- Grant execute to authenticated users
GRANT EXECUTE ON FUNCTION get_dashboard_stats() TO authenticated;
