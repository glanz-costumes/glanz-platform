-- Add is_featured column to vendors table to support the "Featured Stores" section on the homepage.
-- This migration adds the column and provides a snippet for seeding/setting featured vendors.

ALTER TABLE public.vendors
ADD COLUMN IF NOT EXISTS is_featured BOOLEAN DEFAULT false;

COMMENT ON COLUMN public.vendors.is_featured IS 'Whether the vendor store should be highlighted as "Featured" on the homepage.';

-- Seed: Set at least one active vendor as featured (if any exist)
-- This ensures the section isn't empty after the fix.
UPDATE public.vendors
SET is_featured = true
WHERE id IN (
    SELECT id FROM public.vendors 
    WHERE status = 'active' 
    LIMIT 1
);
