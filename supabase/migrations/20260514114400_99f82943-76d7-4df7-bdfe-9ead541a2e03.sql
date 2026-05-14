
-- Reclaim ~3.1 GB: pg_cron logs every job run forever. With process-email-queue running every 5s,
-- cron.job_run_details grows ~17k rows/day. Truncate now and add nightly pruning.

TRUNCATE TABLE cron.job_run_details;

-- Also clear pg_net response cache (small but unbounded).
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'net' AND tablename = '_http_response') THEN
    EXECUTE 'TRUNCATE TABLE net._http_response';
  END IF;
END $$;

-- Schedule nightly cleanup: keep only last 3 days of cron logs and 1 day of http responses.
DO $$
DECLARE
  v_jobid bigint;
BEGIN
  SELECT jobid INTO v_jobid FROM cron.job WHERE jobname = 'prune-system-logs';
  IF v_jobid IS NOT NULL THEN
    PERFORM cron.unschedule(v_jobid);
  END IF;
END $$;

SELECT cron.schedule(
  'prune-system-logs',
  '30 3 * * *',
  $$
  DELETE FROM cron.job_run_details WHERE end_time < now() - interval '3 days';
  DELETE FROM net._http_response WHERE created < now() - interval '1 day';
  $$
);
