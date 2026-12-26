-- Dormant until an owner explicitly subscribes and the separate dispatch job is enabled.
create table vyra.phone (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references auth.users(id) on delete cascade,
  endpoint text unique not null check(length(endpoint) <= 1800),
  subscription jsonb not null check(octet_length(subscription::text) <= 2600)
);
create table vyra.phone_queue (
  id uuid primary key default gen_random_uuid(),
  phone uuid not null references vyra.phone on delete cascade,
  kind text not null check(kind in ('rest','due')),
  due_at timestamptz not null,
  retry_at timestamptz not null,
  attempts int not null default 0,
  daily_zone text,
  unique(phone,kind,due_at)
);
create index phone_queue_ready on vyra.phone_queue(retry_at);
alter table vyra.phone enable row level security;
alter table vyra.phone_queue enable row level security;
revoke all on vyra.phone,vyra.phone_queue from public,anon,authenticated;

-- Only the delivery time and one of two generic signals leave workspace records.
create function vyra.refresh_phone(uid uuid) returns void
language plpgsql security definer set search_path='' as $$
declare
 p public.profiles%rowtype;
 opts jsonb;
begin
 if not exists(select from vyra.phone where owner=uid) then return; end if;
 select * into p from public.profiles where user_id=uid;
 delete from vyra.phone_queue q using vyra.phone d
   where q.phone=d.id and d.owner=uid and (q.due_at>now() or p.reminders is not true);
 if p.reminders is not true then return; end if;
 begin
   opts:=substring(p.notes from E'\n@vyra/preferences/1 ([^\n]+)$')::jsonb;
 exception when invalid_text_representation then opts:='{}'; end;
 if not exists(select from pg_timezone_names where name=p.zone) then return; end if;
 with records as (
   select w.kind, w.data as r, case w.kind when 'tasks' then 'Task' when 'events' then 'Event' when 'workouts' then 'Workout' end as opt,
     substring(w.data->>'tags' from '(?:^| )@vyra:remindAt=([0-9]{13})(?: |$)')::bigint as manual,
     substring(w.data->>'tags' from '(?:^| )@vyra:restUntil=([0-9]{13})(?: |$)')::bigint as rest
   from public.workspace w
   where w.user_id=uid and w.kind<>'profiles'
   and not (coalesce(p.hidden,'{}') && array[case w.kind
     when 'tasks' then 'Planner' when 'checklists' then 'Planner' when 'workouts' then 'Fitness'
     when 'events' then 'Calendar' when 'captures' then 'Inbox' when 'notes' then 'Notes'
     when 'discoveries' then 'Collections' when 'wishes' then 'Shopping' when 'shows' then 'Entertainment'
     when 'inventory' then 'Wardrobe' when 'outfits' then 'Wardrobe'
     when 'transactions' then 'Finance' when 'budgets' then 'Finance' else 'Nutrition' end])
   and coalesce(w.data->>'tags','') !~ '(^| )@vyra:(archive|rest|skipped)='
 ), alerts as (
   select 'rest' signal,to_timestamp(rest/1000.0) at_time,null::text daily
     from records where kind='workouts' and r->>'status'='Active' and rest is not null
   union all
   select 'due', greatest((r->>'snooze')::timestamptz,
     case when manual is not null then to_timestamp(manual/1000.0)
          else ((r->>'day')::date + case when opts->>opt ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
             then (opts->>opt)::time else coalesce((r->>'clock')::time,time '00:00') end) at time zone p.zone end),null
   from records where coalesce(r->>'done','false')<>'true' and coalesce(r->>'dismissed','false')<>'true'
     and coalesce(r->>'status','') not in ('Completed','Archived','Purchased')
     and (manual is not null or (r ? 'day' and coalesce(opts->>opt,'')<>'off'
       and kind not in ('transactions','drinks','budgets') and (kind<>'inventory' or r ? 'garment')
       and coalesce(r->>'status','') not in ('Consumed','Template','Active')))
     and not (kind='workouts' and r->>'status'='Planned' and exists(
       select from public.workouts a where a.user_id=uid and a.day=(r->>'day')::date and
         (a.tags like '%@vyra:rest=%' or (a.status in ('Active','Completed') and a.tags like '%@vyra:plan='||(r->>'id')||'%'))))
   union all
   select 'due', ((now() at time zone p.zone)::date + case when t>(now() at time zone p.zone)::time then 0 else 1 end + t) at time zone p.zone,p.zone
   from (select (opts->>k)::time t from unnest(array['Water','Breakfast','Lunch','Dinner']) k
       where opts->>k ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$') daily
   where not ('Nutrition'=any(coalesce(p.hidden,'{}')))
 )
, cancelled as (
   delete from vyra.phone_queue q using vyra.phone d
   where q.phone=d.id and d.owner=uid and q.due_at<=now() and q.daily_zone is null
     and not exists(select from alerts a where a.signal=q.kind and a.at_time=q.due_at)
 )
 insert into vyra.phone_queue(phone,kind,due_at,retry_at,daily_zone)
 select d.id,a.signal,a.at_time,a.at_time,max(a.daily)
 from alerts a cross join vyra.phone d where d.owner=uid and a.at_time>now()
 group by d.id,a.signal,a.at_time on conflict do nothing;
end $$;
revoke all on function vyra.refresh_phone(uuid) from public,anon,authenticated;

create function public.update_phone(subscription jsonb,disconnect boolean) returns void
language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); url text:=subscription->>'endpoint';
begin
 if uid is null or not exists(select from vyra.members where user_id=uid)
   then raise exception 'Membership required'; end if;
 perform pg_advisory_xact_lock(hashtextextended(uid::text,47));
 if disconnect then
   delete from vyra.phone where owner=uid and endpoint=url;
   return;
 end if;
 if disconnect is not false or length(url)>1800 or url is null or url !~ '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com)/[a-zA-Z0-9_/:.=%-]+$'
   or coalesce(subscription#>>'{keys,p256dh}','') !~ '^[A-Za-z0-9_-]{87}$'
   or coalesce(subscription#>>'{keys,auth}','') !~ '^[A-Za-z0-9_-]{22}$'
   then raise exception 'Unsupported phone subscription'; end if;
 delete from vyra.phone where owner=uid and endpoint=url;
 if (select count(*) from vyra.phone where owner=uid)>=5 then raise exception 'Device limit reached'; end if;
 insert into vyra.phone(owner,endpoint,subscription) values(uid,url,jsonb_build_object('endpoint',url,'keys',jsonb_build_object('auth',subscription#>>'{keys,auth}','p256dh',subscription#>>'{keys,p256dh}')));
 perform vyra.refresh_phone(uid);
end $$;
revoke all on function public.update_phone(jsonb,boolean) from public,anon;
grant execute on function public.update_phone(jsonb,boolean) to authenticated;

create function public.phone_connected(device_endpoint text) returns boolean
language sql stable security definer set search_path='' as $$
 select exists (select from vyra.phone where owner=auth.uid() and endpoint=device_endpoint)
$$;
revoke all on function public.phone_connected(text) from public,anon;
grant execute on function public.phone_connected(text) to authenticated;

create function vyra.recheck_phone() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 perform vyra.refresh_phone(coalesce(new.user_id,old.user_id));
 return null;
end $$;
revoke all on function vyra.recheck_phone() from public,anon,authenticated;
do $$
declare t text;
begin
 foreach t in array array['profiles','tasks','events','workouts','notes','captures','wishes','inventory','outfits','foods','drinks','transactions','budgets','shows','discoveries','checklists']
 loop
   execute format('create trigger sync_phone after insert or update or delete on public.%I for each row execute function vyra.recheck_phone()', t);
 end loop;
end $$;

create function public.claim_phone() returns table(job uuid,details jsonb,signal text)
language sql security definer set search_path='' as $$
 with due as (
   select id from vyra.phone_queue where retry_at<=now() order by retry_at limit 40 for update skip locked
 ), claimed as (
   update vyra.phone_queue q set retry_at=now()+interval '45 seconds',attempts=attempts+1
   from due where q.id=due.id returning q.*
 )
 select c.id,d.subscription,case when c.attempts>3 or c.due_at < now()-
   (case when c.kind='rest' then interval '1 minute' else interval '15 minutes' end)
   then 'expired' else c.kind end from claimed c join vyra.phone d on d.id=c.phone
$$;
create function public.finish_phone(job uuid,expired boolean) returns void
language plpgsql security definer set search_path='' as $$
declare item vyra.phone_queue%rowtype; tomorrow timestamptz;
begin
 delete from vyra.phone_queue where id=job returning * into item;
 if not found then return; end if;
 if expired then delete from vyra.phone where id=item.phone;
 elsif item.daily_zone is not null then
   tomorrow:=(((now() at time zone item.daily_zone)::date+1)+(item.due_at at time zone item.daily_zone)::time) at time zone item.daily_zone;
   insert into vyra.phone_queue(phone,kind,due_at,retry_at,daily_zone)
     values(item.phone,'due',tomorrow,tomorrow,item.daily_zone) on conflict do nothing;
 end if;
end $$;
revoke all on function public.claim_phone(),public.finish_phone(uuid,boolean) from public,anon,authenticated;
grant execute on function public.claim_phone(),public.finish_phone(uuid,boolean) to service_role;
