
-- Restore standard column grants so owner/admin can SELECT everything per RLS
GRANT SELECT ON public.profiles TO authenticated;

-- Tighten the row policy to self + admin only
DROP POLICY IF EXISTS "Authenticated can read profile rows" ON public.profiles;

CREATE POLICY "Owner or admin can read profile"
ON public.profiles
FOR SELECT
TO authenticated
USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'::app_role));

-- Recreate the public view as security definer so it bypasses the restrictive
-- RLS above and serves only the safe columns to all authenticated users.
DROP VIEW IF EXISTS public.public_profiles;

CREATE VIEW public.public_profiles
WITH (security_invoker = false) AS
SELECT
  user_id, full_name, avatar_url, bio, country, username,
  pathway_level, interests, expertise, linkedin_url, portfolio_url,
  created_at, updated_at
FROM public.profiles;

REVOKE ALL ON public.public_profiles FROM PUBLIC, anon;
GRANT SELECT ON public.public_profiles TO authenticated;
