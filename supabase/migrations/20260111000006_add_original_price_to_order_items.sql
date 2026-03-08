-- Add original_price column to order_items to store the compare_at_price at time of order
ALTER TABLE public.order_items
ADD COLUMN original_price DECIMAL(10, 2);

-- Comment
COMMENT ON COLUMN public.order_items.original_price IS 'Snapshot of the product/variant compare_at_price at the time of purchase';
