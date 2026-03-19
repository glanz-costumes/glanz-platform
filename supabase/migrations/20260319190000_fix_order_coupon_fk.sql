-- Add foreign key constraint between orders and coupons
-- This is required for PostgREST joins to work correctly in the customer app

BEGIN;

-- 1. Ensure the column exists (it should from the compat migration)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'orders' AND column_name = 'applied_coupon_id'
  ) THEN
    ALTER TABLE public.orders ADD COLUMN applied_coupon_id uuid;
  END IF;
END $$;

-- 2. Add the foreign key constraint
-- We use NOT VALID to avoid a long-running lock if the table is large, 
-- though on local dev it doesn't matter much.
ALTER TABLE public.orders
DROP CONSTRAINT IF EXISTS fk_orders_applied_coupon;

ALTER TABLE public.orders
ADD CONSTRAINT fk_orders_applied_coupon
FOREIGN KEY (applied_coupon_id)
REFERENCES public.coupons (id)
ON DELETE SET NULL;

-- 3. Add index if it doesn't exist
CREATE INDEX IF NOT EXISTS idx_orders_applied_coupon_id ON public.orders(applied_coupon_id);

COMMIT;
