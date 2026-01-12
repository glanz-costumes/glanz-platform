-- Add courier partner fields to orders table
-- These fields are used when an order is shipping or about to ship

ALTER TABLE public.orders
ADD COLUMN IF NOT EXISTS courier_partner_name TEXT,
ADD COLUMN IF NOT EXISTS awb_id TEXT,
ADD COLUMN IF NOT EXISTS courier_notes TEXT;

-- Add comment for documentation
COMMENT ON COLUMN public.orders.courier_partner_name IS 'Name of the courier/shipping partner (e.g., FedEx, DHL, India Post)';
COMMENT ON COLUMN public.orders.awb_id IS 'Airway Bill (AWB) ID or tracking number provided by courier';
COMMENT ON COLUMN public.orders.courier_notes IS 'Additional notes about courier/shipping (optional)';
