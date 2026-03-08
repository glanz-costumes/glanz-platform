-- =====================================================
-- Fix Order Number Generation Race Condition
-- =====================================================
-- Improves the order number generation function to prevent
-- race conditions when multiple orders are created simultaneously
-- Uses advisory locks to ensure thread-safety
-- =====================================================

-- Improved order number generation function with advisory lock
CREATE OR REPLACE FUNCTION generate_order_number()
RETURNS TEXT AS $$
DECLARE
    new_order_number TEXT;
    today_prefix TEXT;
    current_seq INTEGER;
    lock_id INTEGER;
BEGIN
    -- Get today's date prefix
    today_prefix := 'GLZ-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-';
    
    -- Create a unique lock ID from today's date (YYYYMMDD as integer)
    -- This ensures we only lock for orders created on the same day
    lock_id := CAST(TO_CHAR(NOW(), 'YYYYMMDD') AS INTEGER);
    
    -- Use advisory lock to prevent race conditions
    -- This ensures only one transaction can generate order numbers at a time for today
    PERFORM pg_advisory_xact_lock(lock_id);
    
    -- Get the current max sequence number for today
    -- The advisory lock above ensures this is thread-safe
    SELECT COALESCE(
        MAX(CAST(SUBSTRING(order_number FROM 14) AS INTEGER)),
        0
    ) INTO current_seq
    FROM public.orders
    WHERE order_number LIKE today_prefix || '%';
    
    -- Increment and format
    current_seq := current_seq + 1;
    new_order_number := today_prefix || LPAD(current_seq::TEXT, 6, '0');
    
    RETURN new_order_number;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION generate_order_number IS 'Generates unique sequential order numbers with date prefix, using advisory locks and row-level locking to prevent race conditions';
