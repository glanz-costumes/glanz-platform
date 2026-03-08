-- RPC for vendor members list
-- Flutter app uses anon key; users table RLS only allows viewing own profile.
-- A direct vendor_members + users join filters to 1 row (current user).
-- This SECURITY DEFINER function bypasses users RLS for team members.
CREATE OR REPLACE FUNCTION public.get_vendor_members(p_vendor_id UUID)
RETURNS TABLE (
  id UUID,
  role TEXT,
  user_id UUID,
  created_at TIMESTAMPTZ,
  email TEXT,
  full_name TEXT
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    vm.id,
    vm.role,
    vm.user_id,
    vm.created_at,
    u.email,
    u.full_name
  FROM public.vendor_members vm
  INNER JOIN public.users u ON u.id = vm.user_id
  WHERE vm.vendor_id = p_vendor_id
  AND public.user_has_vendor_access(auth.uid(), p_vendor_id);
$$;

-- Grant execute to authenticated users
GRANT EXECUTE ON FUNCTION public.get_vendor_members(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_vendor_members(UUID) TO anon;
