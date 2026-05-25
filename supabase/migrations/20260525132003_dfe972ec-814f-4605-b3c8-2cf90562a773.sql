DROP POLICY IF EXISTS "Directory profiles readable by authenticated" ON public.profiles;

CREATE POLICY "Directory profiles readable by authenticated"
ON public.profiles
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.mentor_details md
    WHERE md.user_id = profiles.user_id
      AND md.approval_status = 'approved'
  )
  OR public.has_role(profiles.user_id, 'mentee'::app_role)
);