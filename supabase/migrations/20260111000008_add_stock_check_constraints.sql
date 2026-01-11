-- Add check constraints to prevent negative stock
-- This ensures that concurrent orders cannot oversell an item.
-- If an update attempts to set stock < 0, it will fail, rolling back the transaction.

DO $$ 
BEGIN 
    -- Fix existing negative stock for variants (set to 0)
    UPDATE public.product_variants SET stock_quantity = 0 WHERE stock_quantity < 0;

    -- Add check constraint for product variants
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'check_variant_stock_positive'
    ) THEN 
        ALTER TABLE public.product_variants 
        ADD CONSTRAINT check_variant_stock_positive CHECK (stock_quantity >= 0);
    END IF;

    -- Fix existing negative stock for products (set to 0)
    UPDATE public.products SET total_stock = 0 WHERE total_stock < 0;

    -- Add check constraint for products (total stock)
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'check_product_stock_positive'
    ) THEN 
        ALTER TABLE public.products 
        ADD CONSTRAINT check_product_stock_positive CHECK (total_stock >= 0);
    END IF;
END $$;
