-- ================================================
-- Cron Job to Expire Pending Orders After 20 Minutes
-- ================================================
-- This migration:
-- 1. Adds 'failed' to order_status enum if not exists
-- 2. Enables the pg_cron extension (requires Supabase Pro plan)
-- 3. Creates a function to expire pending orders
-- 4. Schedules the cron job to run every 5 minutes

-- Step 1: Add 'failed' to order_status enum if not exists
DO $$
BEGIN
    -- Check if 'failed' already exists in order_status enum
    IF NOT EXISTS (
        SELECT 1 FROM pg_enum 
        WHERE enumtypid = 'order_status'::regtype 
        AND enumlabel = 'failed'
    ) THEN
        ALTER TYPE order_status ADD VALUE 'failed';
    END IF;
EXCEPTION WHEN duplicate_object THEN
    -- Value already exists, do nothing
    NULL;
END $$;

-- Step 2: Enable pg_cron extension (Supabase Pro only)
-- If you're on the free plan, this will fail - you'll need to use an external cron service
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Grant usage to postgres (required for pg_cron)
GRANT USAGE ON SCHEMA cron TO postgres;

-- Step 3: Create function to expire pending orders after 20 minutes
CREATE OR REPLACE FUNCTION public.expire_pending_orders()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_expired_order_ids UUID[];
    v_count INTEGER;
BEGIN
    -- Find orders that are pending and older than 20 minutes
    -- Store the IDs for logging
    SELECT ARRAY_AGG(id) INTO v_expired_order_ids
    FROM public.orders 
    WHERE status = 'pending'::order_status 
      AND created_at < NOW() - INTERVAL '20 minutes';
    
    -- If no orders to expire, exit early
    IF v_expired_order_ids IS NULL OR array_length(v_expired_order_ids, 1) IS NULL THEN
        RAISE NOTICE 'No pending orders to expire';
        RETURN;
    END IF;
    
    v_count := array_length(v_expired_order_ids, 1);
    RAISE NOTICE 'Expiring % pending order(s)', v_count;
    
    -- Update orders to 'failed' status
    UPDATE public.orders 
    SET status = 'failed'::order_status
    WHERE id = ANY(v_expired_order_ids);
    
    -- Update corresponding payments to 'failed' status
    UPDATE public.payments 
    SET status = 'failed'::payment_status
    WHERE order_id = ANY(v_expired_order_ids)
      AND status = 'pending'::payment_status;
    
    RAISE NOTICE 'Successfully expired % order(s) and their payments', v_count;
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION public.expire_pending_orders() TO service_role;

-- Step 4: Remove existing cron job if it exists (for re-running migration)
DO $$
BEGIN
    PERFORM cron.unschedule('expire-pending-orders');
EXCEPTION WHEN OTHERS THEN
    -- Job doesn't exist, that's fine
    NULL;
END $$;

-- Step 5: Schedule the cron job to run every 5 minutes
-- Format: minute hour day month day_of_week
-- '*/5 * * * *' means every 5 minutes
SELECT cron.schedule(
    'expire-pending-orders',           -- Job name
    '*/5 * * * *',                     -- Every 5 minutes
    'SELECT public.expire_pending_orders()'
);

-- Add a comment for documentation
COMMENT ON FUNCTION public.expire_pending_orders() IS 
    'Automatically marks pending orders as failed after 20 minutes of inactivity. 
     Scheduled to run every 5 minutes via pg_cron.';
