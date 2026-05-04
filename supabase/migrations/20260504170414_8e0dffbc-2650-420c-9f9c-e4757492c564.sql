
-- Reset state
DROP VIEW IF EXISTS public.public_profiles;
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;

-- Permissive read at the row level; column grants enforce field-level privacy
CREATE POLICY "Authenticated can read profile rows"
ON public.profiles
FOR SELECT
TO authenticated
USING (true);

-- Block email/phone column reads for ordinary authenticated users
REVOKE SELECT ON public.profiles FROM authenticated;
GRANT SELECT (
  id, user_id, full_name, avatar_url, bio, country, username,
  pathway_level, interests, expertise, linkedin_url, portfolio_url,
  created_at, updated_at
) ON public.profiles TO authenticated;

-- Safe directory view (security_invoker so the caller's RLS applies)
CREATE VIEW public.public_profiles
WITH (security_invoker = true) AS
SELECT
  user_id, full_name, avatar_url, bio, country, username,
  pathway_level, interests, expertise, linkedin_url, portfolio_url,
  created_at, updated_at
FROM public.profiles;

GRANT SELECT ON public.public_profiles TO authenticated;

-- Admin helper to fetch profiles with email/phone (used by admin screens)
CREATE OR REPLACE FUNCTION public.admin_get_profile_contacts(_user_ids uuid[])
RETURNS TABLE (
  user_id uuid,
  full_name text,
  email text,
  phone text
)
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;
  RETURN QUERY
  SELECT p.user_id, p.full_name, p.email, p.phone
  FROM public.profiles p
  WHERE _user_ids IS NULL OR p.user_id = ANY(_user_ids);
END;
$$;

REVOKE ALL ON FUNCTION public.admin_get_profile_contacts(uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_get_profile_contacts(uuid[]) TO authenticated;
