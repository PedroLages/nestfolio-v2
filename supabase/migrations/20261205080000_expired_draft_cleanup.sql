create extension if not exists pg_cron;
select cron.schedule('nestfolio-expired-import-drafts','0 * * * *',
  $$delete from public.import_drafts where created_at <= now()-interval '24 hours'$$);
