-- Create a function to handle order creation in a transaction
CREATE OR REPLACE FUNCTION create_order_transaction(
    p_customer_id UUID,
    p_vendor_id UUID,
    p_order_number TEXT,
    p_status TEXT,
    p_total_amount NUMERIC,
    p_subtotal NUMERIC,
    p_tax_amount NUMERIC,
    p_shipping_amount NUMERIC,
    p_discount_amount NUMERIC,
    p_commission_amount NUMERIC,
    p_shipping_address_id UUID,
    p_shipping_address JSONB,
    p_billing_address_id UUID,
    p_payment_status TEXT,
    p_payment_method TEXT,
    p_currency TEXT,
    p_notes TEXT,
    p_items JSONB,
    p_payment_input JSONB
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_order_id UUID;
    v_order_number TEXT;
    v_item JSONB;
    v_payment_id UUID;
BEGIN
    -- Insert Order
    INSERT INTO orders (
        customer_id, vendor_id, order_number, status, total_amount, subtotal, 
        tax_amount, shipping_amount, discount_amount, commission_amount,
        shipping_address_id, shipping_address, customer_notes
    ) VALUES (
        p_customer_id, p_vendor_id, p_order_number, p_status::order_status, p_total_amount, p_subtotal,
        p_tax_amount, p_shipping_amount, p_discount_amount, p_commission_amount,
        p_shipping_address_id, p_shipping_address, p_notes
    ) RETURNING id, order_number INTO v_order_id, v_order_number;

    -- Insert Order Items
    FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
    LOOP
        INSERT INTO order_items (
            order_id, product_id, variant_id, quantity, unit_price, total_price,
            product_name, variant_name, product_image_url, original_price
        ) VALUES (
            v_order_id,
            (v_item->>'product_id')::UUID,
            (v_item->>'variant_id')::UUID,
            (v_item->>'quantity')::INTEGER,
            (v_item->>'unit_price')::NUMERIC,
            (v_item->>'total_price')::NUMERIC,
            v_item->>'product_name',
            v_item->>'variant_name',
            v_item->>'product_image_url',
            (v_item->>'original_price')::NUMERIC
        );
    END LOOP;

    -- Insert Payment Record
    INSERT INTO payments (
        order_id, amount, status, gateway, 
        payment_method, payment_mode
    ) VALUES (
        v_order_id,
        (p_payment_input->>'amount')::NUMERIC,
        (p_payment_input->>'status')::payment_status,
        (p_payment_input->>'gateway')::payment_gateway,
        p_payment_input->>'payment_method',
        p_payment_input->>'payment_mode'
    ) RETURNING id INTO v_payment_id;

    RETURN jsonb_build_object(
        'order_id', v_order_id,
        'order_number', v_order_number,
        'payment_id', v_payment_id
    );
EXCEPTION WHEN OTHERS THEN
    RAISE;
END;
$$;
