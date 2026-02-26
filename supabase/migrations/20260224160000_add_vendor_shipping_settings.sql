-- Add shipping configuration columns to vendors table
-- Default shipping charge: 99
-- Default free shipping threshold: 1999

ALTER TABLE vendors 
ADD COLUMN IF NOT EXISTS shipping_charge NUMERIC(10, 2) DEFAULT 99.00,
ADD COLUMN IF NOT EXISTS free_shipping_threshold NUMERIC(10, 2) DEFAULT 1999.00;

-- Comment on columns for clarity
COMMENT ON COLUMN vendors.shipping_charge IS 'Default shipping charge for this vendor''s products';
COMMENT ON COLUMN vendors.free_shipping_threshold IS 'Minimum order amount for free shipping from this vendor';
