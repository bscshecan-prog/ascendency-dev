
DROP POLICY IF EXISTS "Authenticated can read profile rows for public view" ON public.profiles;

-- Restore column privileges so admins (role: authenticated + has_role admin) can still SELECT *
GRANT SELECT ON public.profiles TO authenticated;
