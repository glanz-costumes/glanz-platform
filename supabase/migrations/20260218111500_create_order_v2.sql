-- =====================================================
-- Create Order V2 RPC
-- =====================================================
-- Handles atomic order creation for the customer app.
-- Calculates totals, taxes, and shipping on the fly.
-- =====================================================

CREATE OR REPLACE FUNCTION public.create_order_v2(
  p_user_id          UUID,
  p_address_id       UUID,
  p_payment_gateway  TEXT,
  p_items            JSONB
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
BEGIN
  -- Basic validation
  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'User ID is required';
  END IF;
  
  v_item_count := jsonb_array_length(p_items);
  IF v_item_count = 0 THEN
    RAISE EXCEPTION 'At least one item is required';
  END IF;

  -- Get address snapshot for the order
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

  -- Get vendor ID from the first product (assuming single vendor per order for now)
  SELECT vendor_id INTO v_vendor_id
  FROM public.products
  WHERE id = (p_items->0->>'product_id')::UUID;

  IF v_vendor_id IS NULL THEN
    RAISE EXCEPTION 'Product vendor not found';
  END IF;

  -- Calculate totals and validate items
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_subtotal := v_subtotal + (v_item->>'price')::DECIMAL * (v_item->>'quantity')::INT;
  END LOOP;

  -- Tax 18% inclusive logic (mirroring route.ts logic)
  v_tax_amount := round(v_subtotal - (v_subtotal / 1.18), 2);
  
  -- Shipping: Free > 1999, else 99
  IF v_subtotal > 1999 THEN
    v_shipping_amt := 0;
  ELSE
    v_shipping_amt := 99;
  END IF;

  -- Total amount
  v_total_amount := v_subtotal + v_shipping_amt;

  -- Insert Order
  -- We leave order_number as NULL to let the DB trigger call generate_order_number()
  INSERT INTO public.orders (
    customer_id, vendor_id, shipping_address_id, shipping_address,
    status, total_amount, subtotal, tax_amount, shipping_amount,
    commission_amount
  )
  VALUES (
    p_user_id, v_vendor_id, p_address_id, v_address_snap,
    'pending', v_total_amount, v_subtotal, v_tax_amount, v_shipping_amt,
    0 -- Trigger will handle commission calculation
  )
  RETURNING id, order_number INTO v_order_id, v_order_num;

  -- Insert Order Items
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    -- Fetch product details for the item record
    SELECT name, primary_image_url 
    INTO v_product_name, v_product_img
    FROM public.products 
    WHERE id = (v_item->>'product_id')::UUID;

    v_variant_name := NULL;
    IF v_item->>'variant_id' IS NOT NULL AND trim(v_item->>'variant_id') != '' THEN
      SELECT name, image_url INTO v_variant_name, v_product_img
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
      (v_item->>'price')::DECIMAL,
      (v_item->>'quantity')::INT,
      ((v_item->>'price')::DECIMAL * (v_item->>'quantity')::INT)
    );
  END LOOP;

  -- Insert Payment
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
GRANT EXECUTE ON FUNCTION public.create_order_v2(UUID, UUID, TEXT, JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_order_v2(UUID, UUID, TEXT, JSONB) TO anon;
