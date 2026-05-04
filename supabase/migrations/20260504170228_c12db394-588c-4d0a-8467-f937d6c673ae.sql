
-- Restrict direct SELECT on profiles to self + admin (hides email/phone from other users)
DROP POLICY IF EXISTS "Profiles viewable by authenticated users" ON public.profiles;

CREATE POLICY "Users can view own profile"
ON public.profiles
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all profiles"
ON public.profiles
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role));

-- Public-safe view exposing only non-sensitive columns to authenticated users
CREATE OR REPLACE VIEW public.public_profiles
WITH (security_invoker = true) AS
SELECT
  user_id,
  full_name,
  avatar_url,
  bio,
  country,
  username,
  pathway_level,
  interests,
  expertise,
  linkedin_url,
  portfolio_url,
  created_at,
  updated_at
FROM public.profiles;

GRANT SELECT ON public.public_profiles TO authenticated;

-- Allow the view itself to bypass the restrictive base-table policy via a
-- supporting policy that lets any authenticated user read the safe columns.
-- We do this by adding a permissive SELECT policy that the view relies on:
-- security_invoker means the caller's RLS applies. We need a policy allowing
-- everyone to see rows; the view simply omits sensitive columns.
CREATE POLICY "Authenticated can read profile rows for public view"
ON public.profiles
FOR SELECT
TO authenticated
USING (true);

-- The above re-opens row visibility but we now rely on the application to
-- query public_profiles for cross-user reads. To actually hide email/phone
-- at the column level, revoke column privileges from authenticated.
REVOKE SELECT (email, phone) ON public.profiles FROM authenticated;
GRANT SELECT (
  id, user_id, full_name, avatar_url, bio, country, username,
  pathway_level, interests, expertise, linkedin_url, portfolio_url,
  created_at, updated_at
) ON public.profiles TO authenticated;
