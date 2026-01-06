-- =====================================================
-- Auto-create User Record Trigger
-- =====================================================
-- Automatically creates a user record in public.users when an auth user is created
-- This avoids RLS policy issues during signup

-- Function to handle new user creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    -- Only create if user doesn't already exist
    INSERT INTO public.users (id, email, role, full_name, is_email_verified, is_phone_verified)
    VALUES (
        NEW.id,
        NEW.email,
        'customer', -- Default role for new signups
        COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
        COALESCE(NEW.email_confirmed_at IS NOT NULL, false),
        false
    )
    ON CONFLICT (id) DO NOTHING; -- Don't error if user already exists
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to call the function when a new auth user is created
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_new_user();

