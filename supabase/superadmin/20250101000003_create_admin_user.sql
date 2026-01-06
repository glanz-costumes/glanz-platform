/**
 * Create default admin user
 * 
 * This migration creates the default admin user in auth.users
 * and links it to public.users with ADMIN role
 * 
 * Note: The actual auth user should be created via Supabase Auth UI
 * or through the sign-up flow. This migration only ensures the public.users
 * record exists when the auth user is created.
 * 
 * To create the auth user manually:
 * 1. Go to Supabase Dashboard > Authentication > Users
 * 2. Add user with email: info@glanzcostumes.com
 * 3. Set password: admin123
 * 4. The trigger will automatically create the public.users record
 */

-- Function to create admin user in public.users when auth user is created
-- This is handled by the existing trigger, but we can also create manually if needed

-- Note: This is a placeholder. The actual user creation should happen through:
-- 1. Supabase Auth (sign up flow)
-- 2. Supabase Dashboard > Authentication
-- 3. Or the application's sign-up process

-- The trigger in initial_schema.sql will handle creating the public.users record
-- when an auth user signs up. We just need to ensure the auth user exists.

