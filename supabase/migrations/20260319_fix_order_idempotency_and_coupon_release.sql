-- =====================================================
-- Fix Order Idempotency and Coupon Release Logic
-- 1. Update create_order_v2 to handle idempotency
-- 2. Release reserved coupons if order is cancelled/failed
-- =====================================================

BEGIN;

-- 1. Update create_order_v2 for Idempotency
CREATE OR REPLACE FUNCTION public.create_order_v2(
  p_user_id          UUID,
  p_address_id       UUID DEFAULT NULL,
  p_manual_address   JSONB DEFAULT NULL,
  p_payment_gateway  TEXT DEFAULT 'razorpay',
  p_items            JSONB DEFAULT '[]',
  p_idempotency_key  TEXT DEFAULT NULL,
  p_customer_notes   TEXT DEFAULT NULL,
  p_coupon_id        UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order_id      UUID;
  v_order_num     TEXT;
  v_vendor_id     UUID;
  v_subtotal      DECIMAL := 0;
  v_tax_amount    DECIMAL;
  v_total_amount  DECIMAL;
  v_discount_amount DECIMAL := 0;
  v_item          JSONB;
  v_product_name  TEXT;
  v_variant_name  TEXT;
  v_product_img   TEXT;
  v_address_snap  JSONB;
  v_db_price      DECIMAL;
  v_db_stock      INT;
  v_tax_config    JSONB;
  v_gst_rate      DECIMAL;
  v_coupon_record RECORD;
  v_applicable_amount DECIMAL := 0;
  v_item_is_applicable BOOLEAN;
  v_product_category_id UUID;
  v_coupon_reserved BOOLEAN := false;
BEGIN
  -- Idempotency Check: If an order with same key exists for this user, return it.
  IF p_idempotency_key IS NOT NULL AND p_idempotency_key != '' THEN
    SELECT id, order_number, total_amount, status
    INTO v_order_id, v_order_num, v_total_amount, v_db_price -- reusing v_db_price as status string for brevity
    FROM public.orders
    WHERE customer_id = p_user_id 
      AND idempotency_key = p_idempotency_key
    LIMIT 1;

    IF v_order_id IS NOT NULL THEN
      -- If it's cancelled/failed, we allow "re-submitting" by creating a new order (new idempotency key recommended but we handle it)
      -- Actually, if it exists, we return it. If the status is 'pending', the user can pay it.
      RETURN jsonb_build_object(
        'id', v_order_id,
        'order_number', v_order_num,
        'status', v_db_price,
        'total_amount', v_total_amount,
        'idempotent_match', true,
        'message', 'Existing order found for this checkout session.'
      );
    END IF;
  END IF;

  IF p_payment_gateway IN ('cod', 'cash_on_delivery') THEN
    RAISE EXCEPTION 'COD is no longer supported.';
  END IF;

  SELECT setting_value INTO v_tax_config
  FROM public.platform_settings
  WHERE setting_key = 'tax_configuration' AND is_active = true;

  v_gst_rate := COALESCE((v_tax_config->>'default_gst_rate')::DECIMAL, 18.0);

  IF p_address_id IS NOT NULL THEN
    SELECT jsonb_build_object(
      'full_name', full_name, 'phone', phone,
      'address_line1', address_line1, 'city', city,
      'state', state, 'pincode', pincode
    ) INTO v_address_snap
    FROM public.addresses
    WHERE id = p_address_id AND user_id = p_user_id;
  ELSE
    v_address_snap := p_manual_address;
  END IF;

  IF v_address_snap IS NULL THEN
    RAISE EXCEPTION 'Shipping address is required';
  END IF;

  SELECT vendor_id INTO v_vendor_id
  FROM public.products
  WHERE id = (p_items->0->>'product_id')::UUID;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items) LOOP
    IF v_item->>'variant_id' IS NOT NULL AND trim(v_item->>'variant_id') != '' THEN
      SELECT pv.price, pv.stock_quantity, p.name, p.category_id
      INTO v_db_price, v_db_stock, v_product_name, v_product_category_id
      FROM public.product_variants pv
      JOIN public.products p ON p.id = pv.product_id
      WHERE pv.id = (v_item->>'variant_id')::UUID
        AND pv.is_deleted = false AND p.is_deleted = false AND p.is_active = true;
    ELSE
      SELECT base_price, total_stock, name, category_id
      INTO v_db_price, v_db_stock, v_product_name, v_product_category_id
      FROM public.products
      WHERE id = (v_item->>'product_id')::UUID
        AND is_deleted = false AND is_active = true;
    END IF;

    IF v_db_price IS NULL THEN
      RAISE EXCEPTION 'Product or variant not found or has been removed';
    END IF;

    IF v_db_stock < (v_item->>'quantity')::INT THEN
      RAISE EXCEPTION 'Insufficient stock for %', v_product_name;
    END IF;

    v_subtotal := v_subtotal + (v_db_price * (v_item->>'quantity')::INT);
  END LOOP;

  IF p_coupon_id IS NOT NULL THEN
    SELECT c.* INTO v_coupon_record
    FROM public.coupons c
    JOIN public.user_spins_log usl ON (
      usl.coupon_id = c.id
      OR usl.won_coupon_code = c.code
      OR usl.won_coupon_code = c.id::text
    )
    WHERE c.id = p_coupon_id
      AND usl.user_id = p_user_id
      AND usl.is_used = false
      AND (
        usl.reserved_order_id IS NULL
        OR usl.reservation_expires_at IS NULL
        OR usl.reservation_expires_at < NOW()
      )
      AND (c.expires_at IS NULL OR c.expires_at > NOW())
      AND c.is_active = true
      AND (c.total_max_uses IS NULL OR c.usage_count < c.total_max_uses)
    LIMIT 1;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Invalid, expired, already used, or currently reserved Spin Wheel Coupon.';
    END IF;

    IF v_subtotal < v_coupon_record.min_order_amount THEN
      RAISE EXCEPTION 'Order subtotal does not meet the minimum requirement of % for this coupon.', v_coupon_record.min_order_amount;
    END IF;

    FOR v_item IN SELECT * FROM jsonb_array_elements(p_items) LOOP
      SELECT category_id, vendor_id, base_price
      INTO v_product_category_id, v_vendor_id, v_db_price
      FROM public.products
      WHERE id = (v_item->>'product_id')::UUID;

      IF v_item->>'variant_id' IS NOT NULL AND trim(v_item->>'variant_id') != '' THEN
        SELECT price INTO v_db_price
        FROM public.product_variants
        WHERE id = (v_item->>'variant_id')::UUID;
      END IF;

      v_item_is_applicable := true;

      IF array_length(v_coupon_record.applicable_product_ids, 1) > 0 THEN
        IF NOT (v_item->>'product_id')::UUID = ANY(v_coupon_record.applicable_product_ids) THEN
          v_item_is_applicable := false;
        END IF;
      END IF;

      IF array_length(v_coupon_record.applicable_category_ids, 1) > 0 THEN
        IF NOT v_product_category_id = ANY(v_coupon_record.applicable_category_ids) THEN
          v_item_is_applicable := false;
        END IF;
      END IF;

      IF array_length(v_coupon_record.applicable_vendor_ids, 1) > 0 THEN
        IF NOT v_vendor_id = ANY(v_coupon_record.applicable_vendor_ids) THEN
          v_item_is_applicable := false;
        END IF;
      END IF;

      IF v_item_is_applicable THEN
        v_applicable_amount := v_applicable_amount + (v_db_price * (v_item->>'quantity')::INT);
      END IF;
    END LOOP;

    IF v_applicable_amount > 0 THEN
      IF v_coupon_record.discount_type = 'percentage' THEN
        v_discount_amount := v_applicable_amount * (v_coupon_record.discount_value / 100);
      ELSIF v_coupon_record.discount_type = 'fixed_amount' THEN
        v_discount_amount := v_coupon_record.discount_value;
      END IF;

      IF v_coupon_record.max_discount_amount IS NOT NULL
         AND v_discount_amount > v_coupon_record.max_discount_amount THEN
        v_discount_amount := v_coupon_record.max_discount_amount;
      END IF;

      IF v_discount_amount > v_applicable_amount THEN
        v_discount_amount := v_applicable_amount;
      END IF;
    END IF;
  END IF;

  v_tax_amount := round((v_subtotal - v_discount_amount) - ((v_subtotal - v_discount_amount) / (1 + (v_gst_rate/100))), 2);
  v_total_amount := v_subtotal - v_discount_amount;

  INSERT INTO public.orders (
    customer_id, vendor_id, shipping_address_id, shipping_address, status,
    total_amount, subtotal, discount_amount, applied_coupon_id, tax_amount, shipping_amount, 
    payment_method_at_order_time, idempotency_key
  )
  VALUES (
    p_user_id, v_vendor_id, p_address_id, v_address_snap, 'pending',
    v_total_amount, v_subtotal, v_discount_amount, p_coupon_id, v_tax_amount, 0, 
    p_payment_gateway, p_idempotency_key
  )
  RETURNING id, order_number INTO v_order_id, v_order_num;

  IF p_coupon_id IS NOT NULL THEN
    SELECT public.reserve_spin_coupon_for_order(p_user_id, p_coupon_id, v_order_id, 30)
    INTO v_coupon_reserved;

    IF NOT v_coupon_reserved THEN
      RAISE EXCEPTION 'Selected reward could not be reserved. Please refresh and try another coupon.';
    END IF;
  END IF;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items) LOOP
    SELECT name, primary_image_url, base_price
    INTO v_product_name, v_product_img, v_db_price
    FROM public.products
    WHERE id = (v_item->>'product_id')::UUID;

    IF v_item->>'variant_id' IS NOT NULL AND trim(v_item->>'variant_id') != '' THEN
      SELECT name, image_url, price
      INTO v_variant_name, v_product_img, v_db_price
      FROM public.product_variants
      WHERE id = (v_item->>'variant_id')::UUID;
    END IF;

    INSERT INTO public.order_items (
      order_id, product_id, variant_id, product_name, variant_name,
      product_image_url, unit_price, quantity, total_price
    )
    VALUES (
      v_order_id,
      (v_item->>'product_id')::UUID,
      (v_item->>'variant_id')::UUID,
      v_product_name,
      v_variant_name,
      v_product_img,
      v_db_price,
      (v_item->>'quantity')::INT,
      (v_db_price * (v_item->>'quantity')::INT)
    );
  END LOOP;

  INSERT INTO public.payments (order_id, amount, status, gateway, payment_mode)
  VALUES (v_order_id, v_total_amount, 'pending', p_payment_gateway::payment_gateway, 'PRE-PAID');

  RETURN jsonb_build_object(
    'id', v_order_id,
    'order_number', v_order_num,
    'status', 'pending',
    'total_amount', v_total_amount
  );
END;
$$;


-- 2. Release Coupon Reservation Trigger
CREATE OR REPLACE FUNCTION public.handle_order_coupon_release()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- If order is cancelled or failed, release any associated reserved coupon
  IF (NEW.status = 'cancelled' OR NEW.status = 'failed') AND OLD.status != 'cancelled' AND OLD.status != 'failed' THEN
    UPDATE public.user_spins_log
    SET 
      reserved_order_id = NULL,
      reserved_at = NULL,
      reservation_expires_at = NULL
    WHERE reserved_order_id = NEW.id
      AND is_used = false;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS tr_release_coupon_on_order_status_change ON public.orders;
CREATE TRIGGER tr_release_coupon_on_order_status_change
  AFTER UPDATE OF status ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_order_coupon_release();

COMMIT;
