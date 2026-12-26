-- No long-lived scheduler or VAPID credentials in browser configuration, schedules or git.
create table vyra.phone_server (
  singleton boolean primary key default true check(singleton),
  project_url text check(project_url ~ '^https://[a-z0-9]+[.]supabase[.]co$'),
  public_key text check(public_key ~ '^[A-Za-z0-9_-]{87}$'),
  key_id uuid,
  initialized boolean not null default false,
  check ((public_key is null) = (key_id is null))
);
insert into vyra.phone_server default values;
create table vyra.dispatch_tickets (
  value text primary key check(value ~ '^[a-f0-9]{64}$'),
  expires_at timestamptz not null
);
alter table vyra.phone_server enable row level security;
alter table vyra.dispatch_tickets enable row level security;
revoke all on vyra.phone_server,vyra.dispatch_tickets from public,anon,authenticated;

create function public.phone_key() returns text
language sql stable security definer set search_path='' as $$
 select public_key from vyra.phone_server where singleton
$$;
revoke all on function public.phone_key() from public,anon;
grant execute on function public.phone_key() to authenticated;

create function public.bind_phone_signer(pub text,priv text) returns void
language plpgsql security definer set search_path='' as $$
declare key_ref uuid;
begin
 if pub is null or pub !~ '^[A-Za-z0-9_-]{87}$' or priv is null or priv !~ '^[A-Za-z0-9_-]{43}$'
 then raise exception 'Invalid signing keys'; end if;
 perform 1 from vyra.phone_server where singleton and key_id is null for update;
 if not found then return; end if;
 key_ref:=vault.create_secret(priv,'yourverse_phone_signer');
 update vyra.phone_server set key_id=key_ref,public_key=pub where singleton;
end $$;

create function public.redeem_phone_dispatch(ticket text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare config vyra.phone_server%rowtype; secret text;
begin
 delete from vyra.dispatch_tickets where value=ticket and expires_at>now();
 if not found then return null; end if;
 select * into strict config from vyra.phone_server where singleton;
 if config.key_id is null then return '{}'::jsonb; end if;
 select decrypted_secret into strict secret from vault.decrypted_secrets where id=config.key_id;
 return jsonb_build_object('publicKey',config.public_key,'privateKey',secret);
end $$;
revoke all on function public.bind_phone_signer(text,text),public.redeem_phone_dispatch(text) from public,anon,authenticated;
grant execute on function public.bind_phone_signer(text,text),public.redeem_phone_dispatch(text) to service_role;
