-- Operator step after review only. Requires pg_cron, pg_net and Vault.
-- Set the two Vault entries out of band. Do not paste secret values into this file.
create or replace function vyra.dispatch_pending() returns void
language plpgsql security definer set search_path='' as $$
declare base text; token text;
begin
 if not exists(select from vyra.phone_queue where retry_at<=now()) then return; end if;
 select decrypted_secret into base from vault.decrypted_secrets where name='yourverse_project_url';
 select decrypted_secret into token from vault.decrypted_secrets where name='yourverse_phone_secret';
 if base is null or base !~ '^https://[a-z0-9]+[.]supabase[.]co$' or coalesce(length(token),0)<32 then return; end if;
 perform net.http_post(url:=base||'/functions/v1/yourverse-push',
   headers:=jsonb_build_object('Content-Type','application/json','x-dispatch-key',token),body:='{}'::jsonb,
   timeout_milliseconds:=30000);
end $$;
revoke all on function vyra.dispatch_pending() from public,anon,authenticated;
select cron.schedule('yourverse-phone-alerts','10 seconds','select vyra.dispatch_pending()');
