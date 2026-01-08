-- Create products storage bucket for vendor product images
-- Run this in Supabase Dashboard > SQL Editor

-- Create the bucket (if not already created via API)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types) 
VALUES (
    'products', 
    'products', 
    true,
    5242880,  -- 5MB
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO UPDATE SET 
    public = true,
    file_size_limit = 5242880,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

-- Drop existing policies if any
DROP POLICY IF EXISTS "Allow authenticated uploads to products" ON storage.objects;
DROP POLICY IF EXISTS "Allow public read on products" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated delete on products" ON storage.objects;

-- Allow authenticated users to upload to products bucket
CREATE POLICY "Allow authenticated uploads to products"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'products');

-- Allow anyone to view product images (public bucket)
CREATE POLICY "Allow public read on products"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'products');

-- Allow authenticated users to delete their uploads
CREATE POLICY "Allow authenticated delete on products"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'products');

-- Allow authenticated users to update their uploads
CREATE POLICY "Allow authenticated update on products"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'products');
