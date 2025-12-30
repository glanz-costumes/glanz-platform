-- Ensure categories bucket is public
UPDATE storage.buckets SET public = true WHERE id = 'categories';

-- Drop potentially conflicting generic policies if they exist (from previous attempt)
DROP POLICY IF EXISTS "Public Access" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can update images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete images" ON storage.objects;

-- Create specific policies for categories bucket
-- Use DO block to handle policy existence safely (Postgres 10+ supports IF NOT EXISTS for policies but standard SQL often uses drop/create)
-- We dropped generic ones, now we creating specific ones.

-- 1. Public Read Access
CREATE POLICY "Public Access Categories"
ON storage.objects FOR SELECT
USING ( bucket_id = 'categories' );

-- 2. Authenticated Upload
CREATE POLICY "Authenticated Upload Categories"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK ( bucket_id = 'categories' );

-- 3. Authenticated Update
CREATE POLICY "Authenticated Update Categories"
ON storage.objects FOR UPDATE
TO authenticated
USING ( bucket_id = 'categories' );

-- 4. Authenticated Delete
CREATE POLICY "Authenticated Delete Categories"
ON storage.objects FOR DELETE
TO authenticated
USING ( bucket_id = 'categories' );
