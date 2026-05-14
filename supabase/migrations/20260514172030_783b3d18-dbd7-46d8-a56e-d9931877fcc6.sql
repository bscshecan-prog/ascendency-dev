
-- 1. Revoke column-level SELECT on sensitive profile columns
REVOKE SELECT (email, phone) ON public.profiles FROM authenticated, anon;

-- 2. Revoke column-level SELECT on sensitive mentor_details columns
REVOKE SELECT (meeting_link, hourly_rate) ON public.mentor_details FROM authenticated, anon;

-- 3. Tighten user_roles SELECT policy and add directory RPC
DROP POLICY IF EXISTS "Authenticated users can view role directory" ON public.user_roles;

CREATE POLICY "Users can view own role"
ON public.user_roles
FOR SELECT
TO authenticated
USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'::app_role));

CREATE OR REPLACE FUNCTION public.get_user_ids_with_role(_role app_role)
RETURNS SETOF uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT user_id FROM public.user_roles WHERE role = _role;
$$;

REVOKE EXECUTE ON FUNCTION public.get_user_ids_with_role(app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_user_ids_with_role(app_role) TO authenticated;

-- 4. Tighten pairings INSERT to enforce pending/unapproved on self-inserts
DROP POLICY IF EXISTS "Authenticated can request pairing" ON public.pairings;

CREATE POLICY "Authenticated can request pairing"
ON public.pairings
FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = mentee_id
  AND status = 'pending'::pairing_status
  AND COALESCE(admin_approved, false) = false
  AND COALESCE(matched_by, 'manual') IN ('manual', 'ai')
);
