-- =====================================================
-- Update Commission Trigger to Use Settings Table
-- =====================================================
-- Updates the calculate_order_commission function to use
-- the platform_settings table instead of hardcoded values
-- =====================================================

-- Drop and recreate the commission calculation function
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
    
    -- Get payment method from order or default to 'cod'
    payment_method := COALESCE(NEW.payment_method_at_order_time, 'cod');
    
    -- Get commission rate from settings table using helper function
    commission_rate := get_commission_rate(vendor_plan, payment_method);
    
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

COMMENT ON FUNCTION calculate_order_commission IS 'Calculates commission for new orders using rates from platform_settings table';
