-- Run this in Supabase SQL Editor to fix "create order not working"
-- https://supabase.com/dashboard/project/dekelkpmdmskcewkwmqb/sql/new

CREATE OR REPLACE FUNCTION public.create_order_for_vendor(
  p_vendor_id       UUID,
  p_customer_email  TEXT,
  p_customer_phone  TEXT,
  p_shipping_addr   JSONB,
  p_items           JSONB,
  p_shipping_amount DECIMAL DEFAULT 0,
  p_discount_amount DECIMAL DEFAULT 0,
  p_customer_name   TEXT DEFAULT NULL,
  p_customer_notes  TEXT DEFAULT NULL,
  p_vendor_notes    TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_customer_id   UUID;
  v_address_id    UUID;
  v_order_id      UUID;
  v_order_number  TEXT;
  v_subtotal      DECIMAL := 0;
  v_tax_amount    DECIMAL;
  v_total_amount  DECIMAL;
  v_item          JSONB;
  v_product_name  TEXT;
  v_variant_name  TEXT;
  v_product_image TEXT;
  v_item_total    DECIMAL;
BEGIN
  IF NOT public.user_has_vendor_access(auth.uid(), p_vendor_id) THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  IF NULLIF(trim(p_customer_email), '') IS NULL THEN
    RAISE EXCEPTION 'Customer email is required';
  END IF;
  IF NULLIF(trim(p_customer_phone), '') IS NULL THEN
    RAISE EXCEPTION 'Customer phone is required';
  END IF;
  IF jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'At least one order item is required';
  END IF;
  IF p_shipping_addr->>'address_line1' IS NULL OR NULLIF(trim(p_shipping_addr->>'address_line1'), '') IS NULL THEN
    RAISE EXCEPTION 'Shipping address line1 is required';
  END IF;
  IF p_shipping_addr->>'city' IS NULL OR NULLIF(trim(p_shipping_addr->>'city'), '') IS NULL THEN
    RAISE EXCEPTION 'Shipping city is required';
  END IF;
  IF p_shipping_addr->>'state' IS NULL OR NULLIF(trim(p_shipping_addr->>'state'), '') IS NULL THEN
    RAISE EXCEPTION 'Shipping state is required';
  END IF;
  IF p_shipping_addr->>'pincode' IS NULL OR NULLIF(trim(p_shipping_addr->>'pincode'), '') IS NULL THEN
    RAISE EXCEPTION 'Shipping pincode is required';
  END IF;

  SELECT id INTO v_customer_id
  FROM public.users
  WHERE email = lower(trim(p_customer_email))
    AND role = 'customer'
  LIMIT 1;

  IF v_customer_id IS NULL THEN
    RAISE EXCEPTION 'Customer not found. Please add the customer first using "Add new customer" in the customer search section.';
  END IF;

  UPDATE public.users
  SET phone = trim(p_customer_phone),
      full_name = COALESCE(NULLIF(trim(COALESCE(p_customer_name, '')), ''), full_name)
  WHERE id = v_customer_id;

  INSERT INTO public.addresses (
    user_id, full_name, phone, address_line1, address_line2, landmark,
    city, state, pincode, country, is_default
  )
  VALUES (
    v_customer_id,
    COALESCE(NULLIF(trim(p_shipping_addr->>'full_name'), ''), p_customer_name, 'Customer'),
    trim(COALESCE(p_shipping_addr->>'phone', p_customer_phone)),
    trim(p_shipping_addr->>'address_line1'),
    NULLIF(trim(p_shipping_addr->>'address_line2'), ''),
    NULLIF(trim(p_shipping_addr->>'landmark'), ''),
    trim(p_shipping_addr->>'city'),
    trim(p_shipping_addr->>'state'),
    trim(p_shipping_addr->>'pincode'),
    COALESCE(NULLIF(trim(p_shipping_addr->>'country'), ''), 'India'),
    false
  )
  RETURNING id INTO v_address_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    IF (v_item->>'product_id') IS NULL OR (v_item->>'quantity')::INT <= 0 OR (v_item->>'unit_price')::DECIMAL < 0 THEN
      RAISE EXCEPTION 'Invalid order item';
    END IF;

    SELECT name, primary_image_url INTO v_product_name, v_product_image
    FROM public.products
    WHERE id = (v_item->>'product_id')::UUID
      AND vendor_id = p_vendor_id;

    IF v_product_name IS NULL THEN
      RAISE EXCEPTION 'Product % not found', v_item->>'product_id';
    END IF;

    v_variant_name := NULL;
    IF v_item->>'variant_id' IS NOT NULL AND trim(v_item->>'variant_id') != '' THEN
      SELECT name, image_url INTO v_variant_name, v_product_image
      FROM public.product_variants
      WHERE id = (v_item->>'variant_id')::UUID
        AND product_id = (v_item->>'product_id')::UUID;
      IF v_product_image IS NULL THEN
        SELECT primary_image_url INTO v_product_image FROM public.products WHERE id = (v_item->>'product_id')::UUID;
      END IF;
    END IF;

    v_item_total := (v_item->>'unit_price')::DECIMAL * (v_item->>'quantity')::INT;
    v_subtotal := v_subtotal + v_item_total;
  END LOOP;

  v_tax_amount := round(v_subtotal * 0.18 * 100) / 100;
  v_total_amount := v_subtotal + COALESCE(p_shipping_amount, 0) + v_tax_amount - COALESCE(p_discount_amount, 0);
  v_order_number := 'ORD-' || to_char(now(), 'YYYYMMDD') || '-' || lpad(floor(random() * 100000)::TEXT, 5, '0');

  INSERT INTO public.orders (
    order_number, customer_id, vendor_id, shipping_address_id,
    status, subtotal, tax_amount, shipping_amount, discount_amount,
    total_amount, commission_amount, customer_notes, vendor_notes
  )
  VALUES (
    v_order_number,
    v_customer_id,
    p_vendor_id,
    v_address_id,
    'pending',
    v_subtotal,
    v_tax_amount,
    COALESCE(p_shipping_amount, 0),
    COALESCE(p_discount_amount, 0),
    v_total_amount,
    0,
    NULLIF(trim(COALESCE(p_customer_notes, '')), ''),
    NULLIF(trim(COALESCE(p_vendor_notes, '')), '')
  )
  RETURNING id INTO v_order_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    SELECT name, primary_image_url INTO v_product_name, v_product_image
    FROM public.products
    WHERE id = (v_item->>'product_id')::UUID AND vendor_id = p_vendor_id;

    v_variant_name := NULL;
    IF v_item->>'variant_id' IS NOT NULL AND trim(v_item->>'variant_id') != '' THEN
      SELECT name, image_url INTO v_variant_name, v_product_image
      FROM public.product_variants
      WHERE id = (v_item->>'variant_id')::UUID AND product_id = (v_item->>'product_id')::UUID;
      IF v_product_image IS NULL THEN
        SELECT primary_image_url INTO v_product_image FROM public.products WHERE id = (v_item->>'product_id')::UUID;
      END IF;
    END IF;

    v_item_total := (v_item->>'unit_price')::DECIMAL * (v_item->>'quantity')::INT;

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
      v_product_image,
      (v_item->>'unit_price')::DECIMAL,
      (v_item->>'quantity')::INT,
      v_item_total
    );
  END LOOP;

  INSERT INTO public.payments (order_id, amount, status, gateway)
  VALUES (v_order_id, v_total_amount, 'pending', 'razorpay');

  RETURN (
    SELECT jsonb_build_object(
      'id', o.id,
      'order_number', o.order_number,
      'status', o.status,
      'total_amount', o.total_amount,
      'subtotal', o.subtotal,
      'tax_amount', o.tax_amount,
      'shipping_amount', o.shipping_amount,
      'discount_amount', o.discount_amount,
      'commission_amount', o.commission_amount,
      'created_at', o.created_at,
      'customer_notes', o.customer_notes,
      'vendor_notes', o.vendor_notes,
      'order_items', COALESCE((
        SELECT jsonb_agg(jsonb_build_object(
          'id', oi.id, 'product_id', oi.product_id, 'variant_id', oi.variant_id,
          'product_name', oi.product_name, 'variant_name', oi.variant_name,
          'unit_price', oi.unit_price, 'quantity', oi.quantity, 'total_price', oi.total_price
        ))
        FROM public.order_items oi WHERE oi.order_id = o.id
      ), '[]'::jsonb),
      'payments', COALESCE((
        SELECT jsonb_agg(jsonb_build_object(
          'id', p.id, 'amount', p.amount, 'status', p.status, 'gateway', p.gateway
        ))
        FROM public.payments p WHERE p.order_id = o.id
      ), '[]'::jsonb),
      'customer', (
        SELECT jsonb_build_object(
          'id', u.id, 'full_name', u.full_name, 'email', u.email, 'phone', u.phone
        )
        FROM public.users u WHERE u.id = o.customer_id
      ),
      'shipping_address', (
        SELECT jsonb_build_object(
          'id', a.id, 'full_name', a.full_name, 'phone', a.phone,
          'address_line1', a.address_line1, 'address_line2', a.address_line2,
          'landmark', a.landmark, 'city', a.city, 'state', a.state,
          'pincode', a.pincode, 'country', a.country
        )
        FROM public.addresses a WHERE a.id = o.shipping_address_id
      )
    )
    FROM public.orders o
    WHERE o.id = v_order_id
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.create_order_for_vendor(UUID, TEXT, TEXT, JSONB, JSONB, DECIMAL, DECIMAL, TEXT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_order_for_vendor(UUID, TEXT, TEXT, JSONB, JSONB, DECIMAL, DECIMAL, TEXT, TEXT, TEXT) TO anon;
