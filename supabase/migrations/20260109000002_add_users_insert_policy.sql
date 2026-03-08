-- Add INSERT policy for users table
-- Migration: 20260109000002_add_users_insert_policy.sql

-- Enable users to insert their own profile
-- This is required when a user signs up (or logs in first time) and needs to create their public profile
CREATE POLICY "Users can insert own profile"
ON public.users FOR INSERT
WITH CHECK (auth.uid() = id);

-- Ensure authenticated users can insert (role 'authenticated' is default for RLS policies if not specified TO)
-- The policy above implicitly allows it for any role that matches the USING/CHECK expression, 
-- but we rely on auth.uid() so it must be authenticated.
