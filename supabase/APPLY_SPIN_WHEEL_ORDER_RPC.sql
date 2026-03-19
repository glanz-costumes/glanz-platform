-- =====================================================
-- Spin Wheel Checkout Integration (create_order_v2)
-- =====================================================

ALTER TABLE public.user_spins_log
ADD COLUMN IF NOT EXISTS reserved_order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL;

ALTER TABLE public.user_spins_log
ADD COLUMN IF NOT EXISTS reserved_at TIMESTAMPTZ;

ALTER TABLE public.user_spins_log
ADD COLUMN IF NOT EXISTS reservation_expires_at TIMESTAMPTZ;

CREATE OR REPLACE FUNCTION public.reserve_spin_coupon_for_order(
  p_user_id UUID,
  p_coupon_id UUID,
  p_order_id UUID,
  p_hold_minutes INTEGER DEFAULT 30
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_coupon_code TEXT;
  v_reserved_spin_id UUID;
BEGIN
  IF p_coupon_id IS NULL THEN
    RETURN false;
  END IF;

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
      )
    ORDER BY usl.created_at ASC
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
  SELECT o.customer_id, o.applied_coupon_id
  INTO v_customer_id, v_coupon_id
  FROM public.orders o
  WHERE o.id = p_order_id;

  IF v_customer_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'reason', 'order_not_found');
  END IF;

  IF v_coupon_id IS NULL THEN
    RETURN jsonb_build_object('success', true, 'consumed', false, 'reason', 'no_coupon');
  END IF;

  SELECT c.code INTO v_coupon_code
  FROM public.coupons c
  WHERE c.id = v_coupon_id;

  WITH candidate AS (
    SELECT usl.id
    FROM public.user_spins_log usl
    WHERE usl.user_id = v_customer_id
      AND usl.is_used = false
      AND (
        usl.reserved_order_id = p_order_id
        OR (
          (usl.reserved_order_id IS NULL OR usl.reservation_expires_at < NOW())
          AND (usl.coupon_id = v_coupon_id OR usl.won_coupon_code = v_coupon_code)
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

  IF v_consumed_spin_id IS NULL THEN
    RETURN jsonb_build_object('success', true, 'consumed', false, 'reason', 'no_eligible_spin_row');
  END IF;

  UPDATE public.coupons
  SET usage_count = usage_count + 1
  WHERE id = v_coupon_id
    AND (total_max_uses IS NULL OR usage_count < total_max_uses);

  v_coupon_updated := FOUND;

  RETURN jsonb_build_object(
    'success', true,
    'consumed', true,
    'spin_log_id', v_consumed_spin_id,
    'coupon_usage_incremented', v_coupon_updated
  );
END;
$$;

-- 1. Drop existing functions to prevent signature clashing
DROP FUNCTION IF EXISTS public.create_order_v2(uuid, uuid, text, jsonb, text);
DROP FUNCTION IF EXISTS public.create_order_v2(uuid, uuid, text, jsonb);
DROP FUNCTION IF EXISTS public.create_order_v2(uuid, uuid, jsonb, text, jsonb, text, text);

-- 2. Enhanced create_order_v2 (Universal Order Creation with Spin Wheel Coupons)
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
  -- 1. Rejects COD
  IF p_payment_gateway IN ('cod', 'cash_on_delivery') THEN 
    RAISE EXCEPTION 'COD is no longer supported.'; 
  END IF;

  -- 2. FETCH DYNAMIC TAX RATE (No hardcoding)
  SELECT setting_value INTO v_tax_config
  FROM public.platform_settings
  WHERE setting_key = 'tax_configuration' AND is_active = true;
  v_gst_rate := COALESCE((v_tax_config->>'default_gst_rate')::DECIMAL, 18.0);

  -- 3. Address Logic
  IF p_address_id IS NOT NULL THEN
      SELECT jsonb_build_object(
        'full_name', full_name, 'phone', phone, 
        'address_line1', address_line1, 'city', city, 
        'state', state, 'pincode', pincode
      ) INTO v_address_snap 
      FROM public.addresses WHERE id = p_address_id AND user_id = p_user_id;
  ELSE v_address_snap := p_manual_address; END IF;

  IF v_address_snap IS NULL THEN RAISE EXCEPTION 'Shipping address is required'; END IF;

  -- 4. Get vendor ID
  SELECT vendor_id INTO v_vendor_id
  FROM public.products WHERE id = (p_items->0->>'product_id')::UUID;

  -- 5. Calculate Subtotal, Stock Check, & Coupon Applicability Amount
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items) LOOP
    IF v_item->>'variant_id' IS NOT NULL AND trim(v_item->>'variant_id') != '' THEN
      SELECT pv.price, pv.stock_quantity, p.name, p.category_id INTO v_db_price, v_db_stock, v_product_name, v_product_category_id
      FROM public.product_variants pv 
      JOIN public.products p ON p.id = pv.product_id 
      WHERE pv.id = (v_item->>'variant_id')::UUID 
      AND pv.is_deleted = false AND p.is_deleted = false;
    ELSE
      SELECT base_price, total_stock, name, category_id INTO v_db_price, v_db_stock, v_product_name, v_product_category_id
      FROM public.products 
      WHERE id = (v_item->>'product_id')::UUID 
      AND is_deleted = false;
    END IF;

    IF v_db_price IS NULL THEN
      RAISE EXCEPTION 'Product or variant not found or has been removed';
    END IF;

    IF v_db_stock < (v_item->>'quantity')::INT THEN RAISE EXCEPTION 'Insufficient stock for %', v_product_name; END IF;
    
    v_subtotal := v_subtotal + (v_db_price * (v_item->>'quantity')::INT);

    -- Keep track of item details for coupon validation later
    -- To keep it simple, we don't store temp tables, we just rely on the coupon evaluation loop if a coupon exists
  END LOOP;

  -- 6. Spin Wheel Coupon Validation & Discount Calculation
  IF p_coupon_id IS NOT NULL THEN
    -- Check if it's a valid, active coupon the user actually won and hasn't used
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

    -- Minimum Order Check
    IF v_subtotal < v_coupon_record.min_order_amount THEN
      RAISE EXCEPTION 'Order subtotal does not meet the minimum requirement of % for this coupon.', v_coupon_record.min_order_amount;
    END IF;

    -- Calculate Applicability Amount (Only apply discount to eligible items)
    FOR v_item IN SELECT * FROM jsonb_array_elements(p_items) LOOP
      SELECT category_id, vendor_id, base_price INTO v_product_category_id, v_vendor_id, v_db_price 
      FROM public.products WHERE id = (v_item->>'product_id')::UUID;
      
      IF v_item->>'variant_id' IS NOT NULL AND trim(v_item->>'variant_id') != '' THEN
        SELECT price INTO v_db_price FROM public.product_variants WHERE id = (v_item->>'variant_id')::UUID;
      END IF;

      v_item_is_applicable := true;

      -- Check product applicability
      IF array_length(v_coupon_record.applicable_product_ids, 1) > 0 THEN
         IF NOT (v_item->>'product_id')::UUID = ANY(v_coupon_record.applicable_product_ids) THEN
            v_item_is_applicable := false;
         END IF;
      END IF;

      -- Check category applicability
      IF array_length(v_coupon_record.applicable_category_ids, 1) > 0 THEN
         IF NOT v_product_category_id = ANY(v_coupon_record.applicable_category_ids) THEN
            v_item_is_applicable := false;
         END IF;
      END IF;

      -- Check vendor applicability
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
        -- Calculate Discount
        IF v_coupon_record.discount_type = 'percentage' THEN
            v_discount_amount := v_applicable_amount * (v_coupon_record.discount_value / 100);
        ELSIF v_coupon_record.discount_type = 'fixed_amount' THEN
            v_discount_amount := v_coupon_record.discount_value;
        END IF;

        -- Apply Maximum Discount Cap
        IF v_coupon_record.max_discount_amount IS NOT NULL AND v_discount_amount > v_coupon_record.max_discount_amount THEN
            v_discount_amount := v_coupon_record.max_discount_amount;
        END IF;
        
        -- Discount cannot exceed applicable amount
        IF v_discount_amount > v_applicable_amount THEN
           v_discount_amount := v_applicable_amount;
        END IF;
    END IF;
    
  END IF;

  -- 7. Dynamic Tax Calculation (Post-Discount subtotal)
  v_tax_amount := round((v_subtotal - v_discount_amount) - ((v_subtotal - v_discount_amount) / (1 + (v_gst_rate/100))), 2);
  v_total_amount := v_subtotal - v_discount_amount;

  -- 8. Create Order
  INSERT INTO public.orders (
    customer_id, vendor_id, shipping_address_id, shipping_address, status, 
    total_amount, subtotal, discount_amount, applied_coupon_id, tax_amount, shipping_amount, payment_method_at_order_time
  )
  VALUES (
    p_user_id, v_vendor_id, p_address_id, v_address_snap, 'pending', 
    v_total_amount, v_subtotal, v_discount_amount, p_coupon_id, v_tax_amount, 0, p_payment_gateway
  )
  RETURNING id, order_number INTO v_order_id, v_order_num;

  IF p_coupon_id IS NOT NULL THEN
    SELECT public.reserve_spin_coupon_for_order(p_user_id, p_coupon_id, v_order_id, 30)
    INTO v_coupon_reserved;

    IF NOT v_coupon_reserved THEN
      RAISE EXCEPTION 'Selected reward could not be reserved. Please refresh and try another coupon.';
    END IF;
  END IF;

  -- 9. Create Items
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items) LOOP
    SELECT name, primary_image_url, base_price INTO v_product_name, v_product_img, v_db_price FROM public.products WHERE id = (v_item->>'product_id')::UUID;
    IF v_item->>'variant_id' IS NOT NULL AND trim(v_item->>'variant_id') != '' THEN
      SELECT name, image_url, price INTO v_variant_name, v_product_img, v_db_price FROM public.product_variants WHERE id = (v_item->>'variant_id')::UUID;
    END IF;
    INSERT INTO public.order_items (order_id, product_id, variant_id, product_name, variant_name, product_image_url, unit_price, quantity, total_price)
    VALUES (v_order_id, (v_item->>'product_id')::UUID, (v_item->>'variant_id')::UUID, v_product_name, v_variant_name, v_product_img, v_db_price, (v_item->>'quantity')::INT, (v_db_price * (v_item->>'quantity')::INT));
  END LOOP;

  -- 10. Create Payment Placeholder
  INSERT INTO public.payments (order_id, amount, status, gateway, payment_mode)
  VALUES (v_order_id, v_total_amount, 'pending', p_payment_gateway::payment_gateway, 'PRE-PAID');

  RETURN jsonb_build_object('id', v_order_id, 'order_number', v_order_num, 'status', 'pending', 'total_amount', v_total_amount);
END;
$$;
