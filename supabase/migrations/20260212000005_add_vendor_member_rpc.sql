-- RPC to add an existing user as a vendor team member (SQL only, no Edge Function).
-- Caller must be owner. Target user must already exist in users table.
-- For new users (not in users table), use the add-vendor-member Edge Function.
CREATE OR REPLACE FUNCTION public.add_vendor_member(p_email TEXT, p_role TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller_id UUID := auth.uid();
  v_vendor_id UUID;
  v_user_id UUID;
  v_member_id UUID;
  v_email TEXT;
  v_full_name TEXT;
  v_role TEXT := LOWER(NULLIF(TRIM(p_role), ''));
BEGIN
  IF v_role NOT IN ('admin', 'basic') THEN
    RAISE EXCEPTION 'Invalid role. Must be admin or basic';
  END IF;

  -- Caller must be owner
  SELECT vm.vendor_id INTO v_vendor_id
  FROM vendor_members vm
  WHERE vm.user_id = v_caller_id AND vm.role = 'owner'
  LIMIT 1;
  IF v_vendor_id IS NULL THEN
    RAISE EXCEPTION 'Only the owner can add members';
  END IF;

  -- Target user must exist
  SELECT u.id, u.email, u.full_name INTO v_user_id, v_email, v_full_name
  FROM users u
  WHERE LOWER(u.email) = LOWER(TRIM(p_email))
  LIMIT 1;
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'USER_NOT_FOUND: User must sign up first, or use Edge Function for new users';
  END IF;

  -- Not already a member
  IF EXISTS (SELECT 1 FROM vendor_members WHERE vendor_id = v_vendor_id AND user_id = v_user_id) THEN
    RAISE EXCEPTION 'User is already a team member';
  END IF;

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
    'isNewUser', false
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.add_vendor_member(TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.add_vendor_member(TEXT, TEXT) TO anon;
