
DROP POLICY IF EXISTS "Authenticated can create bookings" ON public.bookings;

CREATE POLICY "Authenticated can create bookings"
ON public.bookings
FOR INSERT
TO authenticated
WITH CHECK (
  booker_id = auth.uid()
  AND mentor_id <> auth.uid()
  AND booking_date >= CURRENT_DATE
  AND end_time > start_time
  AND EXISTS (
    SELECT 1 FROM public.mentor_details md
    WHERE md.user_id = bookings.mentor_id
      AND md.approval_status = 'approved'::approval_status
  )
  AND NOT EXISTS (
    SELECT 1 FROM public.mentor_blocked_dates bd
    WHERE bd.mentor_id = bookings.mentor_id
      AND bd.blocked_date = bookings.booking_date
  )
);
