-- =====================================================
-- Live Delta: Spin reward code-string alignment + create_order_v2 compatibility
-- =====================================================
-- Why:
-- 1) Keep user_spins_log.won_coupon_code as human-readable coupon code.
-- 2) Ensure create_order_v2 validates ownership using coupon_id first,
--    with fallback support for legacy won_coupon_code formats.
--
-- Safe characteristics:
-- - No deletes of business rows.
-- - Idempotent replacements (CREATE OR REPLACE FUNCTION / trigger refresh).

BEGIN;

SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '0';

-- -----------------------------------------------------
-- 1) Normalize won_coupon_code to coupon.code where coupon_id exists
-- -----------------------------------------------------
UPDATE public.user_spins_log usl
SET won_coupon_code = c.code
FROM public.coupons c
WHERE usl.coupon_id = c.id
  AND (usl.won_coupon_code IS NULL OR usl.won_coupon_code <> c.code);

-- -----------------------------------------------------
-- 2) Keep future rows aligned (won_coupon_code stores coupon code string)
-- -----------------------------------------------------
CREATE OR REPLACE FUNCTION public.sync_user_spin_coupon_fields()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_coupon_id uuid;
  v_coupon_code text;
BEGIN
  IF NEW.coupon_id IS NULL AND NEW.won_coupon_code IS NOT NULL THEN
    SELECT id, code INTO v_coupon_id, v_coupon_code
    FROM public.coupons
    WHERE code = NEW.won_coupon_code OR id::text = NEW.won_coupon_code
    LIMIT 1;

    IF v_coupon_id IS NOT NULL THEN
      NEW.coupon_id := v_coupon_id;
      NEW.won_coupon_code := v_coupon_code;
    END IF;
  END IF;

  IF NEW.coupon_id IS NOT NULL THEN
    SELECT code INTO v_coupon_code
    FROM public.coupons
    WHERE id = NEW.coupon_id;

    IF v_coupon_code IS NOT NULL THEN
      NEW.won_coupon_code := v_coupon_code;
    END IF;
  END IF;

  IF NEW.spin_day IS NULL THEN
    NEW.spin_day := COALESCE((NEW.created_at AT TIME ZONE 'UTC')::date, current_date);
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_user_spins_log_sync_coupon_fields ON public.user_spins_log;
CREATE TRIGGER trg_user_spins_log_sync_coupon_fields
BEFORE INSERT OR UPDATE ON public.user_spins_log
FOR EACH ROW
EXECUTE FUNCTION public.sync_user_spin_coupon_fields();

-- -----------------------------------------------------
-- 3) Recreate create_order_v2 with compatible coupon ownership validation
-- -----------------------------------------------------
DROP FUNCTION IF EXISTS public.create_order_v2(uuid, uuid, text, jsonb, text);
DROP FUNCTION IF EXISTS public.create_order_v2(uuid, uuid, text, jsonb);
DROP FUNCTION IF EXISTS public.create_order_v2(uuid, uuid, jsonb, text, jsonb, text, text);
DROP FUNCTION IF EXISTS public.create_order_v2(uuid, uuid, jsonb, text, jsonb, text, text, uuid);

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
BEGIN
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
      WHERE pv.id = (v_item->>'variant_id')::UUID;
    ELSE
      SELECT base_price, total_stock, name, category_id
      INTO v_db_price, v_db_stock, v_product_name, v_product_category_id
      FROM public.products
      WHERE id = (v_item->>'product_id')::UUID;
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
      AND (c.expires_at IS NULL OR c.expires_at > NOW())
      AND c.is_active = true
      AND (c.total_max_uses IS NULL OR c.usage_count < c.total_max_uses)
    LIMIT 1;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Invalid, expired, or already used Spin Wheel Coupon.';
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

    UPDATE public.user_spins_log
    SET is_used = true
    WHERE user_id = p_user_id
      AND (coupon_id = p_coupon_id OR won_coupon_code = v_coupon_record.code)
      AND is_used = false;

    UPDATE public.coupons
    SET usage_count = usage_count + 1
    WHERE id = p_coupon_id;
  END IF;

  v_tax_amount := round((v_subtotal - v_discount_amount) - ((v_subtotal - v_discount_amount) / (1 + (v_gst_rate/100))), 2);
  v_total_amount := v_subtotal - v_discount_amount;

  INSERT INTO public.orders (
    customer_id, vendor_id, shipping_address_id, shipping_address, status,
    total_amount, subtotal, discount_amount, applied_coupon_id, tax_amount, shipping_amount, payment_method_at_order_time
  )
  VALUES (
    p_user_id, v_vendor_id, p_address_id, v_address_snap, 'pending',
    v_total_amount, v_subtotal, v_discount_amount, p_coupon_id, v_tax_amount, 0, p_payment_gateway
  )
  RETURNING id, order_number INTO v_order_id, v_order_num;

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

COMMIT;

-- Quick verification
-- SELECT proname, oidvectortypes(proargtypes) FROM pg_proc WHERE proname = 'create_order_v2';
-- SELECT COUNT(*) FROM public.user_spins_log WHERE coupon_id IS NOT NULL AND won_coupon_code IS NULL;
