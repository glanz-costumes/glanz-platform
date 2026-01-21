-- =====================================================
-- Obfuscate Order Number Generation (Random Suffix)
-- =====================================================
-- Updates the order number generation function to use a completely random 6-digit suffix
-- Format: GLZ-YYYYMMDD-XXXXXX (where X is random 0-9)
-- Includes collision detection to ensure uniqueness.
-- =====================================================

CREATE OR REPLACE FUNCTION generate_order_number()
RETURNS TEXT AS $$
DECLARE
    new_order_number TEXT;
    today_prefix TEXT;
    random_suffix INTEGER;
    is_unique BOOLEAN := FALSE;
    max_attempts INTEGER := 10;
    attempt_count INTEGER := 0;
BEGIN
    -- Get today's date prefix
    today_prefix := 'GLZ-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-';
    
    -- Loop to ensure uniqueness
    WHILE NOT is_unique AND attempt_count < max_attempts LOOP
        attempt_count := attempt_count + 1;
        
        -- Generate random 6 digit number (between 100000 and 999999)
        random_suffix := floor(random() * 899999 + 100000)::INTEGER;
        
        -- Format new order number
        new_order_number := today_prefix || random_suffix::TEXT;
        
        -- Check if this order number already exists
        IF NOT EXISTS (SELECT 1 FROM public.orders WHERE order_number = new_order_number) THEN
            is_unique := TRUE;
        END IF;
    END LOOP;
    
    -- Fallback safety: if we couldn't find a unique random number after 10 tries (extremely unlikely),
    -- fall back to a timestamp-based suffix to ensure we return *something* unique.
    IF NOT is_unique THEN
         new_order_number := today_prefix || TO_CHAR(NOW(), 'HH24MISS');
    END IF;
    
    RETURN new_order_number;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION generate_order_number IS 'Generates unique order numbers with date prefix and random 6-digit suffix to completely hide order volume';
