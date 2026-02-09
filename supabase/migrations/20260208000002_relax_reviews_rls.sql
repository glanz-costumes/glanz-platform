-- Relax reviews RLS to allow authenticated users to post reviews without a mandatory order_id
-- This allows "open reviews" while maintaining "verified purchase" status for those with orders

DROP POLICY IF EXISTS "Customers can create reviews" ON public.reviews;

CREATE POLICY "Customers can create reviews"
ON public.reviews FOR INSERT
WITH CHECK (
    customer_id = auth.uid()
);

-- Ensure upsert works for reviews without orders by creating a partial unique index
CREATE UNIQUE INDEX IF NOT EXISTS idx_reviews_product_customer_unique 
ON public.reviews (product_id, customer_id) 
WHERE (order_id IS NULL);

-- Note: The logic for is_verified_purchase should be handled in the application layer 
-- or via a trigger that checks if an order exists for this product/customer.
