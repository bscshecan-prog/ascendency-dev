DROP FUNCTION IF EXISTS public.get_mentors_last_sign_in();

CREATE FUNCTION public.get_mentors_last_sign_in()
RETURNS TABLE(user_id uuid, last_sign_in_at timestamp with time zone, has_password boolean)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT (SELECT public.has_role(auth.uid(), 'admin'::app_role)) THEN
    RAISE EXCEPTION 'Forbidden: Admin access required';
  END IF;

  RETURN QUERY
  SELECT u.id, u.last_sign_in_at,
         (u.encrypted_password IS NOT NULL AND length(u.encrypted_password) > 0) AS has_password
  FROM auth.users u
  JOIN public.user_roles r ON u.id = r.user_id
  WHERE r.role = 'mentor';
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.get_mentors_last_sign_in() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_mentors_last_sign_in() TO authenticated;