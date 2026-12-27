-- Run only after reviewing 008, 009 and the yourverse-push deployment.
-- Bind the existing project URL in the deployment step. This file contains no credentials.
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

create or replace function vyra.dispatch_pending() returns void
language plpgsql security definer set search_path='' as $$
declare base text; token text;
begin
 delete from vyra.dispatch_tickets where expires_at<=now();
 if exists(select from vyra.dispatch_tickets) then return; end if;
 select project_url into base from vyra.phone_server where singleton;
 if base is null or base !~ '^https://[a-z0-9]+[.]supabase[.]co$' then return; end if;
 if not exists(select from vyra.phone_queue where retry_at<=now())
   and (public.phone_key() is not null or exists(select from vyra.phone_server
     where singleton and initialized)) then return; end if;
 update vyra.phone_server set initialized=true where singleton and not initialized;
 token:=encode(extensions.gen_random_bytes(32),'hex');
 insert into vyra.dispatch_tickets values(token,now()+interval '35 seconds');
 perform net.http_post(url:=base||'/functions/v1/yourverse-push',
   headers:=jsonb_build_object('Content-Type','application/json','x-dispatch-ticket',token),body:='{}'::jsonb,
   timeout_milliseconds:=30000);
end $$;
revoke all on function vyra.dispatch_pending() from public, anon, authenticated;
select cron.schedule('yourverse-phone-alerts','10 seconds','select vyra.dispatch_pending()');

-- The ten-second schedule produces 8,640 run summaries each day.
-- Retain a week of scheduler diagnostics for these two jobs only.
select cron.schedule('yourverse-phone-history','17 3 * * *',$history$
  delete from cron.job_run_details
  where jobid in (
    select jobid from cron.job where jobname in ('yourverse-phone-alerts','yourverse-phone-history')
  ) and end_time < now() - interval '7 days'
$history$);
