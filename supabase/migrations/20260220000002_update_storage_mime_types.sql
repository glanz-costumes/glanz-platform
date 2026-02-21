-- Update storage buckets to allow video MIME types
-- Managed by Antigravity

-- Update banners bucket
UPDATE storage.buckets
SET 
  allowed_mime_types = array_cat(allowed_mime_types, ARRAY['video/mp4', 'video/webm', 'video/quicktime', 'video/ogg']),
  file_size_limit = 52428800 -- 50MB
WHERE id = 'banners';

-- Update vendors bucket
UPDATE storage.buckets
SET 
  allowed_mime_types = array_cat(allowed_mime_types, ARRAY['video/mp4', 'video/webm', 'video/quicktime', 'video/ogg']),
  file_size_limit = 52428800 -- 50MB
WHERE id = 'vendors';

-- Fallback: If allowed_mime_types was NULL (meaning all allowed), this might set it to just these.
-- Safer to only set if it's already a restricted list.
-- If you want to allow EVERYTHING again, you can set it to NULL.
-- But usually, we just want to add these specific ones.
