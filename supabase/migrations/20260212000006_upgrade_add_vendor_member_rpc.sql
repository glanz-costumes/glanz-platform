-- =====================================================
-- Upgrade add_vendor_member RPC to handle BOTH existing and new users.
-- Previously it only worked for existing users (USER_NOT_FOUND for new ones).
-- Now it creates auth.users + public.users + auth.identities when the user
-- does not exist, exactly like the web admin API does.
-- =====================================================

-- Ensure pgcrypto is available (for bcrypt password hashing)
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

-- Drop old 2-param version so we can create the new 4-param version
DROP FUNCTION IF EXISTS public.add_vendor_member(TEXT, TEXT);

CREATE OR REPLACE FUNCTION public.add_vendor_member(
  p_email     TEXT,
  p_role      TEXT,
  p_full_name TEXT DEFAULT NULL,
  p_password  TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_caller_id   UUID := auth.uid();
  v_vendor_id   UUID;
  v_user_id     UUID;
  v_member_id   UUID;
  v_email       TEXT := LOWER(TRIM(p_email));
  v_full_name   TEXT;
  v_role        TEXT := LOWER(NULLIF(TRIM(p_role), ''));
  v_is_new_user BOOLEAN := false;
BEGIN
  -- ── validate role ──────────────────────────────────────────────────
  IF v_role NOT IN ('admin', 'basic') THEN
    RAISE EXCEPTION 'Invalid role. Must be admin or basic';
  END IF;

  -- ── caller must be owner ───────────────────────────────────────────
  SELECT vm.vendor_id INTO v_vendor_id
    FROM vendor_members vm
   WHERE vm.user_id = v_caller_id AND vm.role = 'owner'
   LIMIT 1;

  IF v_vendor_id IS NULL THEN
    RAISE EXCEPTION 'Only the owner can add members';
  END IF;

  -- ── look up existing user ─────────────────────────────────────────
  SELECT u.id, u.full_name INTO v_user_id, v_full_name
    FROM users u
   WHERE LOWER(u.email) = v_email
   LIMIT 1;

  IF v_user_id IS NOT NULL THEN
    -- ── existing user: just make sure not already a member ───────────
    IF EXISTS (
      SELECT 1 FROM vendor_members
       WHERE vendor_id = v_vendor_id AND user_id = v_user_id
    ) THEN
      RAISE EXCEPTION 'User is already a team member';
    END IF;

  ELSE
    -- ── new user: create auth + public record ────────────────────────
    IF p_full_name IS NULL OR TRIM(p_full_name) = '' THEN
      RAISE EXCEPTION 'Full name is required when creating a new user account';
    END IF;
    IF p_password IS NULL OR LENGTH(TRIM(p_password)) < 6 THEN
      RAISE EXCEPTION 'Password is required and must be at least 6 characters for new users';
    END IF;

    v_full_name := TRIM(p_full_name);
    v_user_id   := gen_random_uuid();

    -- 1) Insert into auth.users (bcrypt via pgcrypto)
    INSERT INTO auth.users (
      instance_id,
      id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      raw_user_meta_data,
      raw_app_meta_data,
      created_at,
      updated_at,
      confirmation_token,
      recovery_token,
      email_change_token_new,
      email_change
    ) VALUES (
      '00000000-0000-0000-0000-000000000000',
      v_user_id,
      'authenticated',
      'authenticated',
      v_email,
      crypt(TRIM(p_password), gen_salt('bf')),
      NOW(),
      jsonb_build_object('full_name', v_full_name),
      '{"provider":"email","providers":["email"]}'::jsonb,
      NOW(),
      NOW(),
      '', '', '', ''
    );

    -- 2) Insert identity row so the user can sign in with email/password
    INSERT INTO auth.identities (
      id,
      user_id,
      identity_data,
      provider,
      provider_id,
      last_sign_in_at,
      created_at,
      updated_at
    ) VALUES (
      gen_random_uuid(),
      v_user_id,
      jsonb_build_object(
        'sub', v_user_id::text,
        'email', v_email,
        'email_verified', true,
        'phone_verified', false
      ),
      'email',
      v_user_id::text,
      NOW(),
      NOW(),
      NOW()
    );

    -- 3) Create / update public.users record (trigger may have fired, so upsert)
    INSERT INTO users (id, email, role, full_name, is_email_verified, is_phone_verified)
    VALUES (v_user_id, v_email, 'vendor', v_full_name, true, false)
    ON CONFLICT (id) DO UPDATE
      SET role = 'vendor', full_name = EXCLUDED.full_name;

    v_is_new_user := true;
  END IF;

  -- ── add vendor membership ──────────────────────────────────────────
  INSERT INTO vendor_members (vendor_id, user_id, role, permissions)
  VALUES (v_vendor_id, v_user_id, v_role, '{}')
  RETURNING id INTO v_member_id;

  RETURN jsonb_build_object(
    'member', jsonb_build_object(
      'id', v_member_id,
      'role', v_role,
      'user', jsonb_build_object('email', v_email, 'full_name', v_full_name),
      'created_at', NOW()
    ),
    'isNewUser', v_is_new_user
  );
END;
$$;

-- Grant execute to authenticated users (owner check is inside the function)
GRANT EXECUTE ON FUNCTION public.add_vendor_member(TEXT, TEXT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.add_vendor_member(TEXT, TEXT, TEXT, TEXT) TO anon;
