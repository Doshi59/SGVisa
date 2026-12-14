begin;
alter table auth.users add column last_sign_in_at timestamptz;
insert into auth.users(id,email,email_confirmed_at,last_sign_in_at) values ('11111111-aaaa-aaaa-aaaa-111111111111','visitor@example.test',now(),now());
update auth.users set last_sign_in_at=now() where email='chirag@shikshaguide.in';
insert into public.team_members(user_id,role,active,display_name,login_email) select id,'super_admin',true,'Owner',email from auth.users where email='chirag@shikshaguide.in' on conflict(user_id) do nothing;
select set_config('request.jwt.claim.sub','11111111-aaaa-aaaa-aaaa-111111111111',true);
set local role authenticated;
do $$ begin
  perform * from public.hub_account_access(0);
  raise exception 'Visitor could access logins';
exception when insufficient_privilege then null;
end $$;
reset role;
select set_config('request.jwt.claim.sub',(select id::text from auth.users where email='chirag@shikshaguide.in' limit 1),true);
set local role authenticated;
do $$ begin
  if not exists(select from public.hub_account_access(0) where account_email='visitor@example.test') then raise exception 'Missing visitor'; end if;
  if has_function_privilege('anon','public.hub_account_access(integer)','execute') then raise exception 'Anonymous access'; end if;
end $$;
rollback;
