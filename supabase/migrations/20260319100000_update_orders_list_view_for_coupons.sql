-- Update orders_list_view to include applied_coupon_id
-- This allows the admin and vendor dashboards to show coupon indicators in the order list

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
    o.applied_coupon_id, -- Added for coupon visibility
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
'Optimized view for orders list page. Updated to include applied_coupon_id for reward visibility.';
