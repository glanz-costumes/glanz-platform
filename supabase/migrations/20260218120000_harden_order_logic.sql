-- =====================================================
-- Harden Order Logic & Security
-- =====================================================
-- Adds idempotency support and refactors create_order_v2
-- to handle strict server-side validation.
-- =====================================================

-- 1. Add idempotency_key to orders table
ALTER TABLE public.orders 
ADD COLUMN IF NOT EXISTS idempotency_key TEXT UNIQUE;

COMMENT ON COLUMN public.orders.idempotency_key IS 'Unique key to prevent duplicate order creation from retries or concurrent requests';

-- 2. Refactor create_order_v2 with best practices
CREATE OR REPLACE FUNCTION public.create_order_v2(
  p_user_id          UUID,
  p_address_id       UUID,
  p_payment_gateway  TEXT,
  p_items            JSONB,
  p_idempotency_key  TEXT DEFAULT NULL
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
  v_shipping_amt  DECIMAL := 0;
  v_total_amount  DECIMAL;
  v_item          JSONB;
  v_product_name  TEXT;
  v_variant_name  TEXT;
  v_product_img   TEXT;
  v_address_snap  JSONB;
  v_item_count    INT;
  v_db_price      DECIMAL;
  v_db_stock      INT;
  v_tax_config    JSONB;
  v_gst_rate      DECIMAL;
  v_vendor_plan   subscription_plan;
  v_comm_rate     DECIMAL;
BEGIN
  -- Check Idempotency
  IF p_idempotency_key IS NOT NULL THEN
    SELECT id, order_number, status, total_amount INTO v_order_id, v_order_num, v_item, v_total_amount -- reusing v_item for status
    FROM public.orders 
    WHERE idempotency_key = p_idempotency_key;
    
    IF FOUND THEN
      RETURN jsonb_build_object(
        'id', v_order_id,
        'order_number', v_order_num,
        'status', v_item,
        'total_amount', v_total_amount,
        'is_duplicate', true
      );
    END IF;
  END IF;

  -- Basic validation
  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'User ID is required';
  END IF;
  
  v_item_count := jsonb_array_length(p_items);
  IF v_item_count = 0 THEN
    RAISE EXCEPTION 'At least one item is required';
  END IF;

  -- Fetch Tax Configuration
  SELECT setting_value INTO v_tax_config
  FROM public.platform_settings
  WHERE setting_key = 'tax_configuration' AND is_active = true;
  
  v_gst_rate := COALESCE((v_tax_config->>'default_gst_rate')::DECIMAL, 18.0);

  -- Get address snapshot
  SELECT jsonb_build_object(
    'full_name', full_name,
    'phone', phone,
    'address_line1', address_line1,
    'address_line2', address_line2,
    'landmark', landmark,
    'city', city,
    'state', state,
    'pincode', pincode,
    'country', country
  ) INTO v_address_snap
  FROM public.addresses
  WHERE id = p_address_id AND user_id = p_user_id;

  IF v_address_snap IS NULL THEN
    RAISE EXCEPTION 'Shipping address not found';
  END IF;

  -- Get vendor ID from the first product
  SELECT vendor_id, subscription_plan INTO v_vendor_id, v_vendor_plan
  FROM public.products p
  JOIN public.vendors v ON v.id = p.vendor_id
  WHERE p.id = (p_items->0->>'product_id')::UUID;

  IF v_vendor_id IS NULL THEN
    RAISE EXCEPTION 'Product vendor not found';
  END IF;

  -- Calculate Commission Rate
  v_comm_rate := public.get_commission_rate(v_vendor_plan, p_payment_gateway);

  -- Calculate totals and validate items (Strict Server-Side Price & Stock Check)
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_db_price := 0;
    v_db_stock := 0;
    v_product_name := '';

    -- 1. Fetch Price & Stock for Variant or Product
    IF v_item->>'variant_id' IS NOT NULL AND trim(v_item->>'variant_id') != '' THEN
      SELECT pv.price, pv.stock_quantity, p.name 
      INTO v_db_price, v_db_stock, v_product_name
      FROM public.product_variants pv
      JOIN public.products p ON p.id = pv.product_id
      WHERE pv.id = (v_item->>'variant_id')::UUID;
    ELSE
      SELECT base_price, total_stock, name 
      INTO v_db_price, v_db_stock, v_product_name
      FROM public.products
      WHERE id = (v_item->>'product_id')::UUID;
    END IF;

    -- 2. Stock Guard
    IF v_db_stock < (v_item->>'quantity')::INT THEN
      RAISE EXCEPTION 'Insufficient stock for % (Available: %, Requested: %)', 
        v_product_name, v_db_stock, v_item->>'quantity';
    END IF;

    -- 3. Accumulate Subtotal
    v_subtotal := v_subtotal + v_db_price * (v_item->>'quantity')::INT;
  END LOOP;

  -- Tax Calculation (Inclusive)
  v_tax_amount := round(v_subtotal - (v_subtotal / (1 + (v_gst_rate/100))), 2);
  
  -- Shipping: Free > 1999, else 99
  IF v_subtotal > 1999 THEN
    v_shipping_amt := 0;
  ELSE
    v_shipping_amt := 99;
  END IF;

  -- Total amount
  v_total_amount := v_subtotal + v_shipping_amt;

  -- Insert Order
  INSERT INTO public.orders (
    customer_id, vendor_id, shipping_address_id, shipping_address,
    status, total_amount, subtotal, tax_amount, shipping_amount,
    idempotency_key, commission_amount, commission_rate
  )
  VALUES (
    p_user_id, v_vendor_id, p_address_id, v_address_snap,
    'pending', v_total_amount, v_subtotal, v_tax_amount, v_shipping_amt,
    p_idempotency_key, (v_total_amount * v_comm_rate / 100), v_comm_rate
  )
  RETURNING id, order_number INTO v_order_id, v_order_num;

  -- Insert Order Items
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    -- Fetch details again for item record
    SELECT name, primary_image_url, base_price
    INTO v_product_name, v_product_img, v_db_price
    FROM public.products 
    WHERE id = (v_item->>'product_id')::UUID;

    v_variant_name := NULL;
    IF v_item->>'variant_id' IS NOT NULL AND trim(v_item->>'variant_id') != '' THEN
      SELECT name, image_url, price INTO v_variant_name, v_product_img, v_db_price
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
      CASE WHEN v_item->>'variant_id' IS NOT NULL AND trim(v_item->>'variant_id') != '' 
           THEN (v_item->>'variant_id')::UUID ELSE NULL END,
      v_product_name,
      v_variant_name,
      v_product_img,
      v_db_price,
      (v_item->>'quantity')::INT,
      (v_db_price * (v_item->>'quantity')::INT)
    );
  END LOOP;

  -- Insert Payment (Atomic with order)
  INSERT INTO public.payments (
    order_id, amount, status, gateway, payment_mode
  )
  VALUES (
    v_order_id, v_total_amount, 'pending', p_payment_gateway::payment_gateway, 'PRE-PAID'
  );

  -- Return the created order
  RETURN jsonb_build_object(
    'id', v_order_id,
    'order_number', v_order_num,
    'status', 'pending',
    'total_amount', v_total_amount
  );
END;
$$;

-- Permissions
GRANT EXECUTE ON FUNCTION public.create_order_v2(UUID, UUID, TEXT, JSONB, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_order_v2(UUID, UUID, TEXT, JSONB, TEXT) TO anon;
