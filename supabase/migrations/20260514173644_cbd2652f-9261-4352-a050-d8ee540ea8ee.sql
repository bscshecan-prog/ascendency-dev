CREATE OR REPLACE FUNCTION public.was_email_invited(check_email text)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Forbidden';
  END IF;

  RETURN EXISTS (
    SELECT 1 FROM public.email_send_log
    WHERE template_name = 'mentor-pool-invite'
      AND lower(recipient_email) = lower(check_email)
      AND status = 'sent'
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.was_email_invited(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.was_email_invited(text) TO authenticated;