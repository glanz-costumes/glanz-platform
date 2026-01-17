-- Add invoice fields to orders table
ALTER TABLE orders 
ADD COLUMN IF NOT EXISTS invoice_number TEXT UNIQUE,
ADD COLUMN IF NOT EXISTS invoice_url TEXT;

-- Create index for invoice number lookups
CREATE INDEX IF NOT EXISTS idx_orders_invoice_number ON orders(invoice_number);

-- Comment
COMMENT ON COLUMN orders.invoice_number IS 'Unique invoice number for paid orders (e.g., INV-000001)';
COMMENT ON COLUMN orders.invoice_url IS 'URL to the generated PDF invoice in Supabase Storage';
