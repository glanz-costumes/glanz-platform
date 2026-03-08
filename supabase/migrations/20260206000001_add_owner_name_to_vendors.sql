-- Add owner_name to vendors for My Store section (vendor can enter and edit).
-- Required for: web-vendor My Store → Owner Name field and sidebar display.
-- Run in Supabase: Dashboard → SQL Editor → paste and run, or: supabase db push (after supabase link).
ALTER TABLE public.vendors
ADD COLUMN IF NOT EXISTS owner_name TEXT;

COMMENT ON COLUMN public.vendors.owner_name IS 'Store owner / proprietor name; editable by vendor in My Store.';
