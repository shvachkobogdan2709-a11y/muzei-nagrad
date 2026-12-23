-- Apply only before enabling the model. Global hard limits, no visitor data stored.
create schema if not exists museum_ai_private;
revoke all on schema museum_ai_private from public, anon, authenticated;
grant usage on schema museum_ai_private to service_role;
create table if not exists museum_ai_private.quota (
  bucket text primary key, requests integer not null check (requests >= 0)
);
alter table museum_ai_private.quota enable row level security;
revoke all on museum_ai_private.quota from public, anon, authenticated;
grant select,insert,update,delete on museum_ai_private.quota to service_role;
create or replace function public.museum_ai_take_quota() returns boolean
language plpgsql security invoker set search_path = '' as $$
declare d text := 'd:'||to_char(now() at time zone 'UTC','YYYY-MM-DD');
 m text := 'm:'||to_char(now() at time zone 'UTC','YYYY-MM-DD HH24:MI');
 n integer; k integer;
begin
 perform pg_advisory_xact_lock(827403);
 delete from museum_ai_private.quota where bucket not in(d,m);
 select requests into n from museum_ai_private.quota where bucket=d;
 select requests into k from museum_ai_private.quota where bucket=m;
 if coalesce(n,0)>=50 or coalesce(k,0)>=5 then return false; end if;
 insert into museum_ai_private.quota values(d,1),(m,1)
 on conflict(bucket) do update set requests=quota.requests+1;
 return true;
end; $$;
revoke execute on function public.museum_ai_take_quota() from public, anon, authenticated;
grant execute on function public.museum_ai_take_quota() to service_role;