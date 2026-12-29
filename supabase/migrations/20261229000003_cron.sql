-- Run housekeeping every minute (auto-reject, expired payments, pauses)
create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule('housekeeping', '* * * * *', $$select public.housekeeping()$$);
