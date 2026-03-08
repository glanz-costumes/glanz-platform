-- Add logistics fields to orders table
ALTER TABLE public.orders
ADD COLUMN IF NOT EXISTS weight DECIMAL(10, 3),
ADD COLUMN IF NOT EXISTS delivery_station TEXT,
ADD COLUMN IF NOT EXISTS sector TEXT,
ADD COLUMN IF NOT EXISTS sort_zone TEXT,
ADD COLUMN IF NOT EXISTS label_size TEXT DEFAULT 'LARGE';

-- Add comments for documentation
COMMENT ON COLUMN public.orders.weight IS 'Weight of the package in kgs';
COMMENT ON COLUMN public.orders.delivery_station IS 'Carrier delivery station code (e.g., MUMV)';
COMMENT ON COLUMN public.orders.sector IS 'Carrier sector code (e.g., S-20)';
COMMENT ON COLUMN public.orders.sort_zone IS 'Carrier sort zone code';
COMMENT ON COLUMN public.orders.label_size IS 'Label size (e.g., LARGE, MEDIUM, SMALL)';
