-- =====================================================
-- Fix Coupon Usage Tracking
-- 1. Decouple usage_count increment from spin log consumption
-- 2. Ensure usage_count tracks for both spin and manual coupons
-- =====================================================

BEGIN;

CREATE OR REPLACE FUNCTION public.consume_reserved_spin_coupon_for_order(
  p_order_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_customer_id UUID;
  v_coupon_id UUID;
  v_coupon_code TEXT;
  v_consumed_spin_id UUID;
  v_coupon_updated BOOLEAN := false;
BEGIN
  -- 1. Get fundamental order info
  SELECT o.customer_id, o.applied_coupon_id
  INTO v_customer_id, v_coupon_id
  FROM public.orders o
  WHERE o.id = p_order_id;

  IF v_customer_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'reason', 'order_not_found');
  END IF;

  -- If no coupon was applied, we are done
  IF v_coupon_id IS NULL THEN
    RETURN jsonb_build_object('success', true, 'consumed', false, 'reason', 'no_coupon');
  END IF;

  -- 2. Resolve Coupon Code (for loose matching in spin log)
  SELECT c.code INTO v_coupon_code
  FROM public.coupons c
  WHERE c.id = v_coupon_id;

  -- 3. Attempt to consume the Spin Log row (if it came from a spin)
  -- This part is optional for the overall usage tracking but critical for rewards lifecycle
  WITH candidate AS (
    SELECT usl.id
    FROM public.user_spins_log usl
    WHERE usl.user_id = v_customer_id
      AND usl.is_used = false
      AND (
        usl.reserved_order_id = p_order_id
        OR (
          (usl.reserved_order_id IS NULL OR usl.reservation_expires_at < NOW())
          AND (
            usl.coupon_id = v_coupon_id 
            OR usl.won_coupon_code = v_coupon_code
            OR usl.won_coupon_code = v_coupon_id::text -- Fallback for UUID in text field
          )
        )
      )
    ORDER BY
      CASE WHEN usl.reserved_order_id = p_order_id THEN 0 ELSE 1 END,
      usl.created_at ASC
    FOR UPDATE SKIP LOCKED
    LIMIT 1
  ),
  marked AS (
    UPDATE public.user_spins_log usl
    SET
      is_used = true,
      reserved_order_id = p_order_id,
      reserved_at = COALESCE(usl.reserved_at, NOW()),
      reservation_expires_at = NULL
    FROM candidate c
    WHERE usl.id = c.id
    RETURNING usl.id
  )
  SELECT id INTO v_consumed_spin_id FROM marked;

  -- 4. ALWAYS increment the global usage_count in public.coupons
  -- Regardless of whether it was a spin reward or a manual coupon
  UPDATE public.coupons
  SET usage_count = usage_count + 1
  WHERE id = v_coupon_id
    AND (total_max_uses IS NULL OR usage_count < total_max_uses);

  v_coupon_updated := FOUND;

  RETURN jsonb_build_object(
    'success', true,
    'consumed_spin_reward', v_consumed_spin_id IS NOT NULL,
    'usage_count_incremented', v_coupon_updated,
    'spin_log_id', v_consumed_spin_id
  );
END;
$$;

COMMIT;
