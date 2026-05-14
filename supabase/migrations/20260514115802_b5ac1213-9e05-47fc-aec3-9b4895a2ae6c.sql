
SELECT cron.unschedule('process-email-queue');
SELECT cron.schedule(
  'process-email-queue',
  '* * * * *',
  $$
  SELECT net.http_post(
    url := 'https://jqaqmuvkfqqgncgushng.supabase.co/functions/v1/process-email-queue',
    headers := jsonb_build_object(
      'Content-Type','application/json',
      'Authorization','Bearer ' || current_setting('app.service_role_key', true)
    ),
    body := '{}'::jsonb
  );
  $$
);

SELECT cron.unschedule('prune-system-logs');
SELECT cron.schedule(
  'prune-system-logs',
  '*/15 * * * *',
  $$
  DELETE FROM cron.job_run_details WHERE end_time < now() - interval '1 day';
  DELETE FROM net._http_response  WHERE created  < now() - interval '2 hours';
  DELETE FROM public.email_send_log WHERE created_at < now() - interval '14 days';
  $$
);

DELETE FROM cron.job_run_details WHERE end_time < now() - interval '1 day';
DELETE FROM net._http_response  WHERE created  < now() - interval '2 hours';
DELETE FROM public.email_send_log WHERE created_at < now() - interval '14 days';
