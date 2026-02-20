-- Make banner title optional
-- Managed by Antigravity

-- Platform Banners
ALTER TABLE public.banners 
ALTER COLUMN title DROP NOT NULL;

-- Vendor Banners
ALTER TABLE public.vendor_banners 
ALTER COLUMN title DROP NOT NULL;
