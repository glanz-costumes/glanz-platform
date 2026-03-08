-- =====================================================
-- SYNC VARIANT AVAILABILITY WITH STOCK
-- Ensures is_available is true when stock is replenished
-- and false when stock hits 0
-- =====================================================

-- 1. Create function to sync availability
CREATE OR REPLACE FUNCTION public.sync_variant_availability()
RETURNS TRIGGER AS $$
BEGIN
    -- If stock is replenished from 0, automatically make it available
    IF NEW.stock_quantity > 0 AND (OLD.stock_quantity = 0 OR OLD.stock_quantity IS NULL) THEN
        NEW.is_available := true;
    END IF;

    -- If stock is manually set to 0, automatically make it unavailable
    -- (Order-based depletion is already handled by update_product_stock_on_order)
    IF NEW.stock_quantity = 0 AND (OLD.stock_quantity > 0 OR OLD.stock_quantity IS NULL) THEN
        NEW.is_available := false;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 2. Create trigger
DROP TRIGGER IF EXISTS trg_sync_variant_availability ON public.product_variants;
CREATE TRIGGER trg_sync_variant_availability
BEFORE UPDATE OF stock_quantity
ON public.product_variants
FOR EACH ROW
EXECUTE FUNCTION public.sync_variant_availability();

-- 3. Backfill: Fix existing variants where stock > 0 but is_available is false
-- This resolves the "Variant 1 shows No availability with 2 stock" issue
UPDATE public.product_variants
SET is_available = true
WHERE stock_quantity > 0
  AND is_available = false
  AND is_deleted = false;

-- 4. Backfill: Ensure is_available is false if stock is 0
UPDATE public.product_variants
SET is_available = false
WHERE (stock_quantity = 0 OR stock_quantity IS NULL)
  AND is_available = true
  AND is_deleted = false;
