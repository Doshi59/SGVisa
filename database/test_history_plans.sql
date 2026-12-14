begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('10000000-0000-4000-a000-000000000001','plan@example.test',now()),
 ('10000000-0000-4000-a000-000000000002','otherplan@example.test',now());
insert into auth.sessions select gen_random_uuid(),'10000000-0000-4000-a000-000000000001',now() from generate_series(1,2);
delete from auth.sessions;
do $$begin if (select count(*) from hub_private.signins)<>2 then raise exception 'Sign-in history lost'; end if; end$$;
select set_config('request.jwt.claim.sub','10000000-0000-4000-a000-000000000001',true);
set local role authenticated;
insert into public.hub_study_plans(plan) values('{"goal":"study"}');
update public.hub_study_plans set revision=2 where revision=1;
do $$begin
 if not exists(select from public.hub_study_plans where revision=2) then raise exception 'Cannot save'; end if;
 perform * from public.hub_signin_history(0); raise exception 'History exposed';
exception when insufficient_privilege then null; end$$;
select set_config('request.jwt.claim.sub','10000000-0000-4000-a000-000000000002',true);
do $$begin
 if exists(select from public.hub_study_plans) then raise exception 'Cross-account read'; end if;
 update public.hub_study_plans set revision=3;
 if found then raise exception 'Cross-account write'; end if;
 if has_table_privilege('anon','public.hub_study_plans','select') then raise exception 'Anonymous access'; end if;
end$$;
rollback;
