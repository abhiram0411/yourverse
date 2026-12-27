-- Keep privileged code outside the Data API, following migration 003.
alter function public.phone_key() set schema vyra;
alter function public.phone_connected(text) set schema vyra;
alter function public.update_phone(jsonb,boolean) set schema vyra;

create function public.phone_key() returns text
 language sql stable security invoker set search_path='' as $$ select vyra.phone_key() $$;
create function public.phone_connected(device_endpoint text) returns boolean
 language sql stable security invoker set search_path='' as $$ select vyra.phone_connected(device_endpoint) $$;
create function public.update_phone(subscription jsonb,disconnect boolean) returns void
 language sql security invoker set search_path='' as $$ select vyra.update_phone(subscription,disconnect) $$;

revoke all on function public.phone_key(),public.phone_connected(text),public.update_phone(jsonb,boolean)
 from public,anon;
grant execute on function public.phone_key(),public.phone_connected(text),public.update_phone(jsonb,boolean)
 to authenticated;
