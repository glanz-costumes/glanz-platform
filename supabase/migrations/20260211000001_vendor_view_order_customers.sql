-- Allow vendors to view customer info for their own orders.
-- Required for Flutter app order list/detail (web API uses service role and bypasses RLS).
-- Vendors can see users who are customers of orders belonging to their vendor.
CREATE POLICY "Vendors can view order customers"
ON public.users FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.orders o
    INNER JOIN public.vendor_members vm ON vm.vendor_id = o.vendor_id
    WHERE o.customer_id = users.id
    AND vm.user_id = auth.uid()
  )
  OR EXISTS (
    SELECT 1 FROM public.orders o
    INNER JOIN public.vendors v ON v.id = o.vendor_id
    WHERE o.customer_id = users.id
    AND v.user_id = auth.uid()
  )
);
