-- =====================================================
-- Restore Stock on Order Cancellation or Return
-- =====================================================
-- Automatically increments stock when an order's status
-- is changed to 'cancelled' or 'returned'
-- =====================================================

-- 1. Create the function to restore stock
CREATE OR REPLACE FUNCTION public.restore_product_stock_on_cancel()
RETURNS TRIGGER AS $$
DECLARE
    v_item RECORD;
BEGIN
    -- Check if status changed TO cancelled or returned
    -- We only restore stock once (from non-cancelled to cancelled, or non-returned to returned)
    IF (NEW.status = 'cancelled' AND OLD.status != 'cancelled') OR 
       (NEW.status = 'returned' AND OLD.status != 'returned') THEN
        
        -- Loop through all items in the order
        FOR v_item IN 
            SELECT product_id, variant_id, quantity 
            FROM public.order_items 
            WHERE order_id = NEW.id
        LOOP
            -- 1. Restore Variant Stock if variant exists
            IF v_item.variant_id IS NOT NULL THEN
                UPDATE public.product_variants
                SET stock_quantity = stock_quantity + v_item.quantity,
                    is_available = true -- Mark as available since stock increased
                WHERE id = v_item.variant_id;
            END IF;
            
            -- 2. Restore Product Total Stock
            UPDATE public.products
            SET total_stock = total_stock + v_item.quantity
            WHERE id = v_item.product_id;
        END LOOP;
        
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 2. Create the trigger on orders table
DROP TRIGGER IF EXISTS restore_stock_on_order_cancel_trigger ON public.orders;
CREATE TRIGGER restore_stock_on_order_cancel_trigger
    AFTER UPDATE OF status ON public.orders
    FOR EACH ROW
    EXECUTE FUNCTION public.restore_product_stock_on_cancel();

COMMENT ON FUNCTION public.restore_product_stock_on_cancel IS 'Increments product and variant stock when an order is marked as cancelled or returned.';
