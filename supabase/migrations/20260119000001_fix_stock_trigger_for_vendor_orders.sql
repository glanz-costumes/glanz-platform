-- =====================================================
-- Fix Stock Update Trigger for Vendor-Created Orders
-- =====================================================
-- Updates the trigger function to handle insufficient stock
-- gracefully by setting stock to 0 instead of failing
-- =====================================================

-- Update the function to handle insufficient stock gracefully
CREATE OR REPLACE FUNCTION update_product_stock_on_order()
RETURNS TRIGGER AS $$
DECLARE
    current_stock INTEGER;
    new_stock INTEGER;
BEGIN
    -- Update variant stock if variant exists
    IF NEW.variant_id IS NOT NULL THEN
        -- Get current stock
        SELECT stock_quantity INTO current_stock
        FROM public.product_variants
        WHERE id = NEW.variant_id;
        
        -- Calculate new stock (ensure it doesn't go negative)
        new_stock := GREATEST(0, COALESCE(current_stock, 0) - NEW.quantity);
        
        -- Update variant stock
        UPDATE public.product_variants
        SET stock_quantity = new_stock,
            is_available = CASE WHEN new_stock > 0 THEN true ELSE false END
        WHERE id = NEW.variant_id;
    END IF;
    
    -- Update product total stock
    -- Get current stock
    SELECT total_stock INTO current_stock
    FROM public.products
    WHERE id = NEW.product_id;
    
    -- Calculate new stock (ensure it doesn't go negative)
    new_stock := GREATEST(0, COALESCE(current_stock, 0) - NEW.quantity);
    
    -- Update product total stock
    UPDATE public.products
    SET total_stock = new_stock
    WHERE id = NEW.product_id;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION update_product_stock_on_order IS 'Updates product stock when order items are created. Handles insufficient stock by setting to 0 instead of failing, allowing vendor-created orders to be processed even with insufficient stock.';
