SELECT cron.unschedule('process-email-queue');
SELECT cron.schedule(
  'process-email-queue',
  '10 seconds',
  $$ SELECT net.http_post(
    url := 'https://jqaqmuvkfqqgncgushng.supabase.co/functions/v1/process-email-queue',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || current_setting('app.service_role_key', true)
    )
  ) $$
);