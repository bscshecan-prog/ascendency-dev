
-- Slow the email-queue poller from 5s -> 30s. Cuts cron writes by 6x.
-- Email delivery latency goes from <5s to <30s, which is fine for transactional email.
SELECT cron.alter_job(job_id := 1, schedule := '30 seconds');

-- Prune system logs hourly instead of daily so I/O stays flat throughout the day.
SELECT cron.alter_job(
  job_id := 4,
  schedule := '7 * * * *',
  command := $$
  DELETE FROM cron.job_run_details WHERE end_time < now() - interval '1 day';
  DELETE FROM net._http_response WHERE created < now() - interval '6 hours';
  $$
);

-- Run an immediate prune so the next hour starts clean.
DELETE FROM cron.job_run_details WHERE end_time < now() - interval '1 day';
DELETE FROM net._http_response WHERE created < now() - interval '6 hours';
