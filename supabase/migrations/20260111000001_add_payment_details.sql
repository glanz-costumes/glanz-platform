-- Add detailed payment information columns to payments table
ALTER TABLE public.payments
ADD COLUMN IF NOT EXISTS card_last4 TEXT,
ADD COLUMN IF NOT EXISTS card_brand TEXT,
ADD COLUMN IF NOT EXISTS card_type TEXT,
ADD COLUMN IF NOT EXISTS upi_id TEXT,
ADD COLUMN IF NOT EXISTS bank_name TEXT,
ADD COLUMN IF NOT EXISTS account_last4 TEXT,
ADD COLUMN IF NOT EXISTS ifsc TEXT,
ADD COLUMN IF NOT EXISTS wallet_provider TEXT;

-- Add index for specific payment lookups if needed (optional)
-- CREATE INDEX IF NOT EXISTS idx_payments_upi_id ON public.payments(upi_id);
