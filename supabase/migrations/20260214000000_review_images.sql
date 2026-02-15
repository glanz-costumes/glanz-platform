-- Add images column to reviews table
ALTER TABLE public.reviews 
ADD COLUMN IF NOT EXISTS images TEXT[] DEFAULT '{}';

-- Create review-images bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public)
VALUES ('review-images', 'review-images', true)
ON CONFLICT (id) DO NOTHING;

-- Set up storage policies for review-images
-- 1. Allow public to view review images
CREATE POLICY "Public Access"
ON storage.objects FOR SELECT
USING ( bucket_id = 'review-images' );

-- 2. Allow authenticated users to upload review images
CREATE POLICY "Authenticated users can upload review images"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
    bucket_id = 'review-images' AND
    (storage.foldername(name))[1] = 'reviews'
);

-- 3. Allow users to update/delete their own review images
CREATE POLICY "Users can manage their own review images"
ON storage.objects FOR ALL
TO authenticated
USING (
    bucket_id = 'review-images' AND
    (storage.foldername(name))[2] = (select auth.uid()::text)
);
