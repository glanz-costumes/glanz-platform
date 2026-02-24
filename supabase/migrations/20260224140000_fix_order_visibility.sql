-- Migration to fix order visibility based on email matching
-- This addresses cases where admin-created customer IDs don't match auth IDs but emails match.
-- SECURITY DEFINER functions are used to break recursion cycles between orders and users tables.

-- 1. Helper function to check if a user can view an order by ID or email
-- This function is SECURITY DEFINER to bypass RLS recursion
CREATE OR REPLACE FUNCTION public.can_view_order(order_customer_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
  auth_uid UUID := auth.uid();
  auth_email TEXT := (auth.jwt() ->> 'email');
BEGIN
  -- 1. Case: User is the direct owner (ID match)
  IF order_customer_id = auth_uid THEN
    RETURN TRUE;
  END IF;
  
  -- 2. Case: User signed up with the same email as the admin-created customer
  -- We query the users table safely here because SECURITY DEFINER bypasses RLS
  IF auth_email IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.users 
    WHERE id = order_customer_id AND email = auth_email
  ) THEN
    RETURN TRUE;
  END IF;
  
  RETURN FALSE;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

-- 2. Update Orders SELECT policy
DROP POLICY IF EXISTS "Customers can view orders by ID or email" ON public.orders;
DROP POLICY IF EXISTS "Customers can view own orders" ON public.orders;

CREATE POLICY "Customers can view orders by ID or email"
ON public.orders FOR SELECT
USING ( public.can_view_order(customer_id) );

-- 3. Update Order Items SELECT policy
DROP POLICY IF EXISTS "Customers can view items of own orders" ON public.order_items;
DROP POLICY IF EXISTS "Customers can view own order items" ON public.order_items;

CREATE POLICY "Customers can view items of own orders"
ON public.order_items FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.orders
        WHERE orders.id = order_items.order_id
        AND public.can_view_order(orders.customer_id)
    )
);

-- 4. Update Payments SELECT policy
DROP POLICY IF EXISTS "Customers can view own payments" ON public.payments;

CREATE POLICY "Customers can view own payments"
ON public.payments FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.orders
        WHERE orders.id = payments.order_id
        AND public.can_view_order(orders.customer_id)
    )
);
