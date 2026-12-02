begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('10000000-0000-4000-8000-000000000001','chirag@shikshaguide.in',now()),
 ('10000000-0000-4000-8000-000000000002','sg-staff@example.test',now()),
 ('10000000-0000-4000-8000-000000000003','sg-visitor@example.test',now()),
 ('10000000-0000-4000-8000-000000000004','sg-research@example.test',now()),
 ('10000000-0000-4000-8000-000000000005','sg-unverified@example.test',null);

set local role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',true);
do $$
begin
  if public.hub_claim_access() <> 'super_admin' then raise exception 'Owner role not provisioned'; end if;
end $$;
select set_config('hubtest.staff_invite',public.hub_create_invitation('sg-staff@example.test','staff','SG Staff',null)::text,true);
select set_config('hubtest.research_invite',public.hub_create_invitation('sg-research@example.test','researcher','SG Research',null)::text,true);

select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000005',true);
do $$
begin
  begin
    perform public.hub_claim_access();
    raise exception 'Unverified account was treated as verified';
  exception when insufficient_privilege then null;
  end;
end $$;

select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000003',true);
do $$
begin
  if public.hub_claim_access() <> 'visitor' then raise exception 'Visitor gained team access'; end if;
  begin
    perform public.hub_claim_access(current_setting('hubtest.staff_invite')::uuid);
    raise exception 'Wrong-email invitation accepted';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.hub_create_invitation('wrong@example.test','researcher','Wrong',null);
    raise exception 'Visitor could invite staff';
  exception when insufficient_privilege then null;
  end;
end $$;
insert into public.checklists(country_code,purpose,items) values ('GB','Tourist / Visitor','["Passport"]');
select set_config('hubtest.enquiry',public.hub_submit_enquiry('SG QA','GB','Tourist / Visitor','Test request',true)::text,true);

select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000002',true);
do $$
begin
  if public.hub_claim_access(current_setting('hubtest.staff_invite')::uuid) <> 'staff' then raise exception 'Staff invite failed'; end if;
  if exists (select 1 from public.checklists) then raise exception 'Another user''s checklist is visible'; end if;
  if exists (select 1 from public.enquiries where id = current_setting('hubtest.enquiry')::uuid) then
    raise exception 'Unassigned lead visible';
  end if;
end $$;

select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',true);
update public.enquiries set assigned_to = '10000000-0000-4000-8000-000000000002'
  where id = current_setting('hubtest.enquiry')::uuid;
select set_config('hubtest.case',public.hub_open_case(current_setting('hubtest.enquiry')::uuid)::text,true);
do $$
begin
  if public.hub_open_case(current_setting('hubtest.enquiry')::uuid)::text <> current_setting('hubtest.case')
    then raise exception 'Conversion was not idempotent'; end if;
end $$;

select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000002',true);
do $$
begin
  update public.visa_cases set stage='documents' where id=current_setting('hubtest.case')::uuid;
  if not found then raise exception 'Assigned staff may not update case stage'; end if;
  begin
    update public.visa_cases set client_id=null where id=current_setting('hubtest.case')::uuid;
    raise exception 'Staff reassigned a case client';
  exception when insufficient_privilege then null;
  end;
end $$;

select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000003',true);
do $$
begin
  if not exists (select 1 from public.visa_cases where id=current_setting('hubtest.case')::uuid and stage='documents')
    then raise exception 'Client could not see own case'; end if;
end $$;

select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000004',true);
select public.hub_claim_access(current_setting('hubtest.research_invite')::uuid);
insert into public.knowledge(id,country_code,purpose,module,title,content,source_url,status,checked_on)
  values ('10000000-0000-4000-8000-000000000099','GB','Tourist / Visitor','visa','SG QA','Test guidance','https://www.gov.uk/standard-visitor','review',current_date);
do $$
begin
  begin
    perform public.hub_review_knowledge('10000000-0000-4000-8000-000000000099',true);
    raise exception 'Researcher approved guidance';
  exception when insufficient_privilege then null;
  end;
end $$;

set local role anon;
do $$
begin
  if (select count(*) from public.destinations) <> 249 then raise exception 'Directory is incomplete'; end if;
  if exists (select id from public.knowledge where id='10000000-0000-4000-8000-000000000099')
    then raise exception 'Draft was publicly visible'; end if;
  if has_function_privilege(current_user,'public.hub_claim_access(uuid)','execute')
    then raise exception 'Anonymous has access to authenticated RPCs'; end if;
end $$;

set local role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',true);
select public.hub_review_knowledge('10000000-0000-4000-8000-000000000099',true);
select public.hub_revoke_invitation(current_setting('hubtest.staff_invite')::uuid);

set local role anon;
do $$
begin
  if not exists (select id from public.knowledge where id='10000000-0000-4000-8000-000000000099')
    then raise exception 'Approved guidance did not become public'; end if;
end $$;

set local role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000002',true);
do $$
begin
  if public.hub_claim_access() <> 'visitor' or exists (select id from public.visa_cases)
    then raise exception 'Revoked employee still has access'; end if;
end $$;

select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',true);
select public.hub_review_knowledge('10000000-0000-4000-8000-000000000099',false);
set local role anon;
do $$
begin
  if exists (select id from public.knowledge where id='10000000-0000-4000-8000-000000000099')
    then raise exception 'Withdrawn guidance is still public'; end if;
end $$;

rollback;
