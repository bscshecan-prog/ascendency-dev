
DROP VIEW IF EXISTS public.public_profiles;

CREATE VIEW public.public_profiles
WITH (security_invoker = false) AS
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

GRANT SELECT ON public.public_profiles TO authenticated, anon;
