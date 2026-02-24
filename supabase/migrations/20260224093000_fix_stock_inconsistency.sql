-- =====================================================
-- FIX STOCK INCONSISTENCY & UNIFY SYNC LOGIC
-- =====================================================

-- 1. Redefine order stock update to avoid manual total_stock sync
-- This function will only update variant stocks. 
-- The trg_sync_product_total_stock trigger on product_variants 
-- will automatically handle the product.total_stock update.

CREATE OR REPLACE FUNCTION public.update_product_stock_on_order()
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
        -- This update will FIRE trg_sync_product_total_stock on product_variants
        UPDATE public.product_variants
        SET stock_quantity = new_stock,
            is_available = CASE WHEN new_stock > 0 THEN true ELSE false END
        WHERE id = NEW.variant_id;
    ELSE
        -- If no variant, update product stock directly (standard mode)
        UPDATE public.products
        SET total_stock = GREATEST(0, COALESCE(total_stock, 0) - NEW.quantity)
        WHERE id = NEW.product_id;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 2. Backfill: Ensure all total_stock values are currently accurate
-- This corrects any discrepancies caused by past race conditions
UPDATE public.products p
SET total_stock = (
    SELECT COALESCE(SUM(stock_quantity), 0)
    FROM public.product_variants v
    WHERE v.product_id = p.id
      AND v.is_deleted = false
)
WHERE is_deleted = false 
  AND EXISTS (SELECT 1 FROM public.product_variants v WHERE v.product_id = p.id AND v.is_deleted = false);
