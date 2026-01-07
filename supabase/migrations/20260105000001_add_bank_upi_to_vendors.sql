-- Add bank_upi column to vendors table for UPI payment details
-- Migration: 20260105000001_add_bank_upi_to_vendors.sql

ALTER TABLE public.vendors
ADD COLUMN IF NOT EXISTS bank_upi TEXT;

-- Add comment for documentation
COMMENT ON COLUMN public.vendors.bank_upi IS 'UPI ID for receiving payments (e.g., merchant@paytm, merchant@upi)';

