
-- =====================================================
-- Fix Order Payment Method & Commission Default (v3 FINAL)
-- =====================================================
-- REPAIR: Dropping existing versions to fix function overloading ambiguity (Error PGRST203)
-- =====================================================

-- 1. Drop ALL existing versions of create_order_v2 to clear ambiguity
DROP FUNCTION IF EXISTS public.create_order_v2(uuid, uuid, text, jsonb, text);
DROP FUNCTION IF EXISTS public.create_order_v2(uuid, uuid, jsonb, text, jsonb, text, text);

-- 2. Update calculate_order_commission function
CREATE OR REPLACE FUNCTION public.calculate_order_commission()
RETURNS TRIGGER AS $$
DECLARE
    vendor_plan subscription_plan;
    payment_method TEXT;
    commission_rate DECIMAL(5, 2);
BEGIN
    SELECT subscription_plan INTO vendor_plan FROM public.vendors WHERE id = NEW.vendor_id;
    payment_method := COALESCE(NEW.payment_method_at_order_time, 'razorpay');
    
    -- Safety: COD decommissioned, force Online lookup
    IF payment_method IN ('cod', 'cash_on_delivery') THEN payment_method := 'razorpay'; END IF;
    
    -- FETCH RATE DYNAMICALLY FROM SETTINGS
    commission_rate := get_commission_rate(vendor_plan, payment_method);
    
    NEW.plan_at_order_time := vendor_plan;
    NEW.payment_method_at_order_time := payment_method;
    NEW.commission_rate := commission_rate;
    NEW.commission_amount := (NEW.total_amount * commission_rate / 100);
    NEW.vendor_payable := NEW.total_amount - NEW.commission_amount;
    NEW.settlement_status := 'pending';
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 2. Enhanced create_order_v2 (Universal Order Creation)
-- Rejects COD + Dynamic Tax Calculation
CREATE OR REPLACE FUNCTION public.create_order_v2(
  p_user_id          UUID,
  p_address_id       UUID DEFAULT NULL,
  p_manual_address   JSONB DEFAULT NULL,
  p_payment_gateway  TEXT DEFAULT 'razorpay',
  p_items            JSONB DEFAULT '[]',
  p_idempotency_key  TEXT DEFAULT NULL,
  p_customer_notes   TEXT DEFAULT NULL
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
  v_item          JSONB;
  v_product_name  TEXT;
  v_variant_name  TEXT;
  v_product_img   TEXT;
  v_address_snap  JSONB;
  v_db_price      DECIMAL;
  v_db_stock      INT;
  v_tax_config    JSONB;
  v_gst_rate      DECIMAL;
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

  -- 5. Calculate Subtotal & Stock Check
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items) LOOP
    IF v_item->>'variant_id' IS NOT NULL AND trim(v_item->>'variant_id') != '' THEN
      SELECT pv.price, pv.stock_quantity, p.name INTO v_db_price, v_db_stock, v_product_name
      FROM public.product_variants pv 
      JOIN public.products p ON p.id = pv.product_id 
      WHERE pv.id = (v_item->>'variant_id')::UUID 
      AND pv.is_deleted = false AND p.is_deleted = false;
    ELSE
      SELECT base_price, total_stock, name INTO v_db_price, v_db_stock, v_product_name
      FROM public.products 
      WHERE id = (v_item->>'product_id')::UUID 
      AND is_deleted = false;
    END IF;

    IF v_db_price IS NULL THEN
      RAISE EXCEPTION 'Product or variant not found or has been removed';
    END IF;

    IF v_db_stock < (v_item->>'quantity')::INT THEN RAISE EXCEPTION 'Insufficient stock for %', v_product_name; END IF;
    v_subtotal := v_subtotal + v_db_price * (v_item->>'quantity')::INT;
  END LOOP;

  -- 6. Dynamic Tax Calculation
  v_tax_amount := round(v_subtotal - (v_subtotal / (1 + (v_gst_rate/100))), 2);
  v_total_amount := v_subtotal;

  -- 7. Create Order
  INSERT INTO public.orders (
    customer_id, vendor_id, shipping_address_id, shipping_address, status, 
    total_amount, subtotal, tax_amount, shipping_amount, payment_method_at_order_time
  )
  VALUES (p_user_id, v_vendor_id, p_address_id, v_address_snap, 'pending', v_total_amount, v_subtotal, v_tax_amount, 0, p_payment_gateway)
  RETURNING id, order_number INTO v_order_id, v_order_num;

  -- 8. Create Items
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items) LOOP
    SELECT name, primary_image_url, base_price INTO v_product_name, v_product_img, v_db_price FROM public.products WHERE id = (v_item->>'product_id')::UUID;
    IF v_item->>'variant_id' IS NOT NULL AND trim(v_item->>'variant_id') != '' THEN
      SELECT name, image_url, price INTO v_variant_name, v_product_img, v_db_price FROM public.product_variants WHERE id = (v_item->>'variant_id')::UUID;
    END IF;
    INSERT INTO public.order_items (order_id, product_id, variant_id, product_name, variant_name, product_image_url, unit_price, quantity, total_price)
    VALUES (v_order_id, (v_item->>'product_id')::UUID, (v_item->>'variant_id')::UUID, v_product_name, v_variant_name, v_product_img, v_db_price, (v_item->>'quantity')::INT, (v_db_price * (v_item->>'quantity')::INT));
  END LOOP;

  -- 9. Create Payment Placeholder
  INSERT INTO public.payments (order_id, amount, status, gateway, payment_mode)
  VALUES (v_order_id, v_total_amount, 'pending', p_payment_gateway::payment_gateway, 'PRE-PAID');

  RETURN jsonb_build_object('id', v_order_id, 'order_number', v_order_num, 'status', 'pending', 'total_amount', v_total_amount);
END;
$$;
