-- Record session creation, never tokens, IP addresses, or browser details.
create table hub_private.signins(
 session_id uuid primary key, person uuid not null references auth.users(id) on delete cascade,
 signed_in timestamptz not null
);
alter table hub_private.signins enable row level security;
revoke all on hub_private.signins from public,anon,authenticated;
create index signins_recent on hub_private.signins(signed_in desc,session_id);
create function hub_private.capture_signin() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into hub_private.signins values(new.id,new.user_id,new.created_at) on conflict do nothing;
 return new;
exception when others then
 raise warning 'Unable to record session creation (%)',sqlstate;
 return new;
end $$;
revoke all on function hub_private.capture_signin() from public,anon,authenticated;
create trigger sg_record_signin after insert on auth.sessions for each row execute function hub_private.capture_signin();
insert into hub_private.signins select id,user_id,created_at from auth.sessions where created_at is not null on conflict do nothing;
create function hub_private.signin_history(p_page integer) returns table(account_email text,account_role text,last_login timestamptz)
language plpgsql stable security definer set search_path='' as $$
begin
 if not hub_private.is_owner() then raise exception 'Owner access required' using errcode='42501'; end if;
 return query select u.email::text,coalesce(t.role::text,'visitor'),s.signed_in
 from hub_private.signins s join auth.users u on u.id=s.person left join public.team_members t on t.user_id=u.id and t.active
 where u.deleted_at is null and u.email_confirmed_at is not null
 order by s.signed_in desc,s.session_id limit 26 offset (greatest(0,least(p_page,100000))*25);
end $$;
create function public.hub_signin_history(p_page integer) returns table(account_email text,account_role text,last_login timestamptz)
language sql stable security invoker set search_path='' as $$select * from hub_private.signin_history(p_page)$$;
revoke all on function hub_private.signin_history(integer),public.hub_signin_history(integer) from public,anon;
grant execute on function hub_private.signin_history(integer),public.hub_signin_history(integer) to authenticated;

create table public.hub_study_plans(
 user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
 plan jsonb not null check(jsonb_typeof(plan)='object' and octet_length(plan::text)<=100000),
 revision integer not null default 1 check(revision>0)
);
alter table public.hub_study_plans enable row level security;
revoke all on public.hub_study_plans from anon,authenticated,public;
grant select,insert(plan,user_id),update(plan,revision) on public.hub_study_plans to authenticated;
create policy own_study_plan on public.hub_study_plans for all to authenticated
using (user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
