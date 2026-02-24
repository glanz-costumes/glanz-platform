-- Function to safely get the customer email for an order
-- This is SECURITY DEFINER to allow checking the email even if the current user doesn't have RLS access to the order yet
CREATE OR REPLACE FUNCTION public.get_order_customer_email(p_order_id UUID)
RETURNS TEXT AS $$
DECLARE
  v_customer_email TEXT;
BEGIN
  SELECT u.email INTO v_customer_email
  FROM public.orders o
  JOIN public.users u ON o.customer_id = u.id
  WHERE o.id = p_order_id;
  
  RETURN v_customer_email;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

-- Grant access to authenticated and anon users
GRANT EXECUTE ON FUNCTION public.get_order_customer_email(UUID) TO authenticated, anon;
