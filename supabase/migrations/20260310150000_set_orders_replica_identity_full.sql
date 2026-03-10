-- Set replica identity to full for orders table to support realtime filtering by non-PK columns
ALTER TABLE public.orders REPLICA IDENTITY FULL;
