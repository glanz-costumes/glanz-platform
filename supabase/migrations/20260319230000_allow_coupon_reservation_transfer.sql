-- =====================================================
-- Allow Coupon Reservation Transfer
-- Improves usability when a user changes their cart items
-- =====================================================

BEGIN;

CREATE OR REPLACE FUNCTION public.reserve_spin_coupon_for_order(
  p_user_id          UUID,
  p_coupon_id        UUID,
  p_order_id         UUID,
  p_hold_minutes     INTEGER DEFAULT 30
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_coupon_code       TEXT;
  v_reserved_spin_id  UUID;
BEGIN
  IF p_coupon_id IS NULL THEN
    RETURN false;
  END IF;

  -- 1. Get coupon code for loose matching
  SELECT code INTO v_coupon_code
  FROM public.coupons
  WHERE id = p_coupon_id
    AND is_active = true
    AND (expires_at IS NULL OR expires_at > NOW())
    AND (starts_at IS NULL OR starts_at <= NOW())
  LIMIT 1;

  IF v_coupon_code IS NULL THEN
    RETURN false;
  END IF;

  -- 2. Find an eligible spin reward row
  -- Eligible if:
  --   a. Not used
  --   b. Belongs to this user
  --   c. Matches this coupon ID or Code
  --   d. NOT reserved OR reserved for THIS order OR reservation expired OR reserved for ANOTHER PENDING order of THIS user
  WITH candidate AS (
    SELECT usl.id
    FROM public.user_spins_log usl
    WHERE usl.user_id = p_user_id
      AND usl.is_used = false
      AND (usl.coupon_id = p_coupon_id OR usl.won_coupon_code = v_coupon_code)
      AND (
        usl.reserved_order_id IS NULL
        OR usl.reserved_order_id = p_order_id
        OR usl.reservation_expires_at IS NULL
        OR usl.reservation_expires_at < NOW()
        -- NEW: Allow stealing from our own pending orders!
        OR EXISTS (
          SELECT 1 FROM public.orders o
          WHERE o.id = usl.reserved_order_id
            AND o.customer_id = p_user_id
            AND o.status = 'pending'
        )
      )
    ORDER BY 
      CASE WHEN usl.reserved_order_id = p_order_id THEN 0 ELSE 1 END,
      usl.created_at ASC
    FOR UPDATE SKIP LOCKED
    LIMIT 1
  ),
  updated AS (
    UPDATE public.user_spins_log usl
    SET
      reserved_order_id = p_order_id,
      reserved_at = NOW(),
      reservation_expires_at = NOW() + make_interval(mins => GREATEST(COALESCE(p_hold_minutes, 30), 1))
    FROM candidate c
    WHERE usl.id = c.id
    RETURNING usl.id
  )
  SELECT id INTO v_reserved_spin_id FROM updated;

  RETURN v_reserved_spin_id IS NOT NULL;
END;
$$;

COMMIT;
