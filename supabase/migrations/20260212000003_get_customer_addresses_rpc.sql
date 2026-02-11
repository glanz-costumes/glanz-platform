-- RPC to fetch addresses for a customer (for create order flow).
-- Addresses table RLS only allows users to see their own addresses.
-- This SECURITY DEFINER function lets vendors read customer addresses
-- when creating an order.

CREATE OR REPLACE FUNCTION public.get_customer_addresses_for_vendor(
  p_vendor_id   UUID,
  p_customer_id UUID
)
RETURNS TABLE (
  id UUID,
  full_name TEXT,
  phone TEXT,
  address_line1 TEXT,
  address_line2 TEXT,
  landmark TEXT,
  city TEXT,
  state TEXT,
  pincode TEXT,
  country TEXT,
  is_default BOOLEAN
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    a.id,
    a.full_name,
    a.phone,
    a.address_line1,
    a.address_line2,
    a.landmark,
    a.city,
    a.state,
    a.pincode,
    COALESCE(a.country, 'India'),
    COALESCE(a.is_default, false)
  FROM public.addresses a
  WHERE a.user_id = p_customer_id
    AND COALESCE(a.is_active, true)
    AND public.user_has_vendor_access(auth.uid(), p_vendor_id)
  ORDER BY a.is_default DESC, a.created_at ASC;
$$;

GRANT EXECUTE ON FUNCTION public.get_customer_addresses_for_vendor(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_customer_addresses_for_vendor(UUID, UUID) TO anon;
