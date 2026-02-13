-- =====================================================
-- FIX PRODUCT STOCK SYNCHRONIZATION
-- Fixes discrepancy where total_stock included deleted variants
-- =====================================================

-- 1. Fix the sync function to exclude deleted variants
CREATE OR REPLACE FUNCTION public.sync_product_total_stock()
RETURNS TRIGGER AS $$
DECLARE
    target_product_id UUID;
BEGIN
    -- Determine which product ID to update (handle Insert, Update, Delete)
    target_product_id := COALESCE(NEW.product_id, OLD.product_id);
    
    UPDATE public.products
    SET total_stock = (
        SELECT COALESCE(SUM(stock_quantity), 0)
        FROM public.product_variants
        WHERE product_id = target_product_id
          AND is_deleted = false -- CRITICAL FIX: Only count active variants
    )
    WHERE id = target_product_id;
    
    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- 2. Update the trigger to fire on is_deleted changes
DROP TRIGGER IF EXISTS trg_sync_product_total_stock ON public.product_variants;

CREATE TRIGGER trg_sync_product_total_stock
AFTER INSERT OR UPDATE OF stock_quantity, is_deleted OR DELETE
ON public.product_variants
FOR EACH ROW
EXECUTE FUNCTION public.sync_product_total_stock();

-- 3. Backfill: Synchronize all products currently out of sync
UPDATE public.products p
SET total_stock = (
    SELECT COALESCE(SUM(stock_quantity), 0)
    FROM public.product_variants v
    WHERE v.product_id = p.id
      AND v.is_deleted = false
)
WHERE is_deleted = false;
