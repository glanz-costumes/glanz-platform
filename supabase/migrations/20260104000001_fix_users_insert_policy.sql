-- =====================================================
-- Fix Users Table INSERT Policy
-- =====================================================
-- Allow users to insert their own record when signing up
-- This is needed for the customer signup flow

-- Drop existing policy if it exists (to avoid conflicts)
DROP POLICY IF EXISTS "Users can insert own profile" ON public.users;

-- Users can insert their own profile (for signup)
CREATE POLICY "Users can insert own profile"
ON public.users FOR INSERT
WITH CHECK (auth.uid() = id);

