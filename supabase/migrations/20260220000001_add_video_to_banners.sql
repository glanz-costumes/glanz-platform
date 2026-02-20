-- Add video_url column and enforce image XOR video logic
-- Managed by Antigravity

-- Platform Banners
ALTER TABLE public.banners 
ADD COLUMN IF NOT EXISTS video_url TEXT,
ADD COLUMN IF NOT EXISTS object_position TEXT DEFAULT 'center';

-- Make image_url nullable to support video-only banners
ALTER TABLE public.banners 
ALTER COLUMN image_url DROP NOT NULL;

-- Ensure at least one is present and they aren't both set (XOR)
-- Note: Using (image_url IS NOT NULL) != (video_url IS NOT NULL) for boolean XOR
ALTER TABLE public.banners
DROP CONSTRAINT IF EXISTS banners_media_check;

ALTER TABLE public.banners
ADD CONSTRAINT banners_media_check 
CHECK (
    (image_url IS NOT NULL AND video_url IS NULL) OR 
    (image_url IS NULL AND video_url IS NOT NULL)
);


-- Vendor Banners
ALTER TABLE public.vendor_banners 
ADD COLUMN IF NOT EXISTS video_url TEXT,
ADD COLUMN IF NOT EXISTS object_position TEXT DEFAULT 'center';

ALTER TABLE public.vendor_banners 
ALTER COLUMN image_url DROP NOT NULL;

ALTER TABLE public.vendor_banners
DROP CONSTRAINT IF EXISTS vendor_banners_media_check;

ALTER TABLE public.vendor_banners
ADD CONSTRAINT vendor_banners_media_check 
CHECK (
    (image_url IS NOT NULL AND video_url IS NULL) OR 
    (image_url IS NULL AND video_url IS NOT NULL)
);


-- Vendor Store Profile Banner
ALTER TABLE public.vendors 
ADD COLUMN IF NOT EXISTS banner_video_url TEXT,
ADD COLUMN IF NOT EXISTS banner_object_position TEXT DEFAULT 'center';

-- Note: vendors.banner_url is already nullable in many setups, but we ensure XOR if that's the requirement.
-- The user said "if they upload a video they cant able to upload the image".
ALTER TABLE public.vendors
DROP CONSTRAINT IF EXISTS vendors_banner_media_check;

ALTER TABLE public.vendors
ADD CONSTRAINT vendors_banner_media_check 
CHECK (
    (banner_url IS NULL AND banner_video_url IS NULL) OR -- Optional: allow both null? User said "with uploading any of the one they cant able to submit", which implies it's required for Banners. 
    -- For store profile, maybe it's still optional but if provided must be one of them.
    (banner_url IS NOT NULL AND banner_video_url IS NULL) OR 
    (banner_url IS NULL AND banner_video_url IS NOT NULL)
);
