-- =====================================================
-- RPC functions for customer management from vendor app.
-- =====================================================
-- The Flutter app uses anon/authenticated keys; users table RLS only allows
-- vendors to see customers who already have orders with them.
-- For the "create order" flow we need to search ALL customers and create new
-- ones, so these SECURITY DEFINER functions bypass users RLS.
-- Access is gated: the calling user must be a vendor member.

-- ---------------------------------------------------------
-- 1. Get all customers (role='customer') for search/select
-- ---------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_customers_for_vendor(p_vendor_id UUID)
RETURNS TABLE (
  id UUID,
  email TEXT,
  phone TEXT,
  full_name TEXT
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    u.id,
    u.email,
    u.phone,
    u.full_name
  FROM public.users u
  WHERE u.role = 'customer'
    AND public.user_has_vendor_access(auth.uid(), p_vendor_id)
  ORDER BY u.created_at DESC
  LIMIT 500;
$$;

GRANT EXECUTE ON FUNCTION public.get_customers_for_vendor(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_customers_for_vendor(UUID) TO anon;

-- ---------------------------------------------------------
-- 2. Add (or find existing) customer – for create order flow
-- ---------------------------------------------------------
CREATE OR REPLACE FUNCTION public.add_customer_for_vendor(
  p_vendor_id UUID,
  p_email     TEXT,
  p_phone     TEXT,
  p_name      TEXT DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_customer public.users%ROWTYPE;
  v_existing BOOLEAN := false;
BEGIN
  -- Auth check
  IF NOT public.user_has_vendor_access(auth.uid(), p_vendor_id) THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  -- Check if customer already exists by email
  SELECT * INTO v_customer
  FROM public.users
  WHERE email = lower(trim(p_email))
    AND role = 'customer'
  LIMIT 1;

  IF FOUND THEN
    v_existing := true;
  ELSE
    -- Create new customer
    INSERT INTO public.users (email, phone, full_name, role)
    VALUES (lower(trim(p_email)), trim(p_phone), trim(p_name), 'customer')
    RETURNING * INTO v_customer;
  END IF;

  RETURN json_build_object(
    'id', v_customer.id,
    'email', v_customer.email,
    'phone', v_customer.phone,
    'full_name', v_customer.full_name,
    'existing', v_existing
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.add_customer_for_vendor(UUID, TEXT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.add_customer_for_vendor(UUID, TEXT, TEXT, TEXT) TO anon;
