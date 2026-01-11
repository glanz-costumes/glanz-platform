-- Add payment mode and method columns
ALTER TABLE public.payments
ADD COLUMN IF NOT EXISTS payment_mode TEXT, -- 'PRE-PAID', 'POST-PAID'
ADD COLUMN IF NOT EXISTS payment_method TEXT; -- 'CARD', 'UPI', 'cod', etc.

-- Add detailed payment information columns (if not already present from previous migration attempts)
ALTER TABLE public.payments
ADD COLUMN IF NOT EXISTS card_last4 TEXT,
ADD COLUMN IF NOT EXISTS card_brand TEXT,
ADD COLUMN IF NOT EXISTS card_type TEXT,
ADD COLUMN IF NOT EXISTS upi_id TEXT,
ADD COLUMN IF NOT EXISTS bank_name TEXT,
ADD COLUMN IF NOT EXISTS account_last4 TEXT,
ADD COLUMN IF NOT EXISTS ifsc TEXT,
ADD COLUMN IF NOT EXISTS wallet_provider TEXT;
