begin;
select set_config('qa.owner',(select id::text from auth.users where lower(email)='chirag@shikshaguide.in' and email_confirmed_at is not null),true);
insert into auth.users(id,email,email_confirmed_at) values
 ('bb000000-0000-4000-8000-000000000001','guest@example.test',null),
 ('bb000000-0000-4000-8000-000000000002','other@example.test',now());
set local role anon;
select public.hub_submit_public_enquiry('Guest','guest@example.test','CA','Tourist / Visitor','QA',true,'');
select public.hub_submit_public_enquiry('Guest','guest@example.test','CA','Tourist / Visitor','QA',true,'');
do $$begin
  if exists(select from public.hub_services where country_code='AU') then raise exception 'Travel-only service visible'; end if;
end$$;
set local role authenticated;
select set_config('request.jwt.claim.sub',current_setting('qa.owner'),true);
select public.hub_claim_access();
select set_config('qa.case',public.hub_open_case((select id from public.enquiries where email='guest@example.test'))::text,true);
do $$
declare cid uuid:=current_setting('qa.case')::uuid;
begin
  begin
    perform public.hub_link_verified_client(cid,true);
    raise exception 'Unverified account linked';
  exception when invalid_parameter_value then null; end;
end$$;
reset role;
update auth.users set email_confirmed_at=now() where email='guest@example.test';
set local role authenticated;
do $$
declare cid uuid:=current_setting('qa.case')::uuid; sid uuid; vid uuid;
begin
  begin
    perform public.hub_link_verified_client(cid,false);
    raise exception 'Missing identity confirmation';
  exception when invalid_parameter_value then null; end;
  perform public.hub_link_verified_client(cid,true);
  begin
    perform public.hub_link_verified_client(cid,true);
    raise exception 'Relinking allowed';
  exception when invalid_parameter_value then null; end;
  select id into strict sid from public.hub_services where country_code='CA' and title='Student visa';
  vid:=public.hub_save_service_checklist(sid,null,array['QA'],'https://example.test');
  perform public.hub_set_service_checklist(vid,true);
  begin
    perform public.hub_pin_case_checklist(cid,vid);
    raise exception 'Wrong purpose accepted';
  exception when invalid_parameter_value then null; end;
  select id into strict sid from public.hub_services where country_code='CA' and title='Visitor visa';
  vid:=public.hub_save_service_checklist(sid,null,array['QA'],'https://example.test');
  perform set_config('qa.version',vid::text,true);
end$$;
set local role anon;
do $$begin
  if exists(select from public.hub_service_checklist_versions where id=current_setting('qa.version')::uuid) then raise exception 'Draft visible'; end if;
end$$;
set local role authenticated;
select public.hub_set_service_checklist(current_setting('qa.version')::uuid,true);
set local role anon;
do $$begin
  if not exists(select from public.hub_service_checklist_versions where id=current_setting('qa.version')::uuid) then raise exception 'Published list missing'; end if;
end$$;
reset role;
update public.hub_service_checklist_versions set updated_at=now()-interval '91 days' where id=current_setting('qa.version')::uuid;
set local role anon;
do $$begin
  if exists(select from public.hub_service_checklist_versions where id=current_setting('qa.version')::uuid) then raise exception 'Expired list visible'; end if;
end$$;
set local role authenticated;
do $$begin
  begin
    if (public.hub_release_summary()->>'overdue')::int is distinct from 1 then raise exception 'Expired checklist missed'; end if;
    perform public.hub_pin_case_checklist(current_setting('qa.case')::uuid,current_setting('qa.version')::uuid);
    raise exception 'Expired list attached';
  exception when invalid_parameter_value then null; end;
end$$;
reset role;
update public.hub_service_checklist_versions set updated_at=now() where id=current_setting('qa.version')::uuid;
set local role authenticated;
select public.hub_pin_case_checklist(current_setting('qa.case')::uuid,current_setting('qa.version')::uuid);
select set_config('qa.path',current_setting('qa.case')||'/bb000000-0000-4000-8000-000000000003_QA.pdf',true);
insert into storage.objects(bucket_id,name) values('visa-case-files',current_setting('qa.path'));
do $$begin
  if not exists(select from storage.objects where name=current_setting('qa.path')) then raise exception 'Owner cannot see test file'; end if;
end$$;
insert into public.hub_case_appointments(case_id,kind,source,starts_at,ends_at) values(current_setting('qa.case')::uuid,'consultation','team',now()+interval '1 day',now()+interval '25 hours');
select public.hub_save_application(current_setting('qa.case')::uuid,0,'{"official_reference":"PRIVATE"}');
do $$begin
  if exists(select from public.hub_application_details where shared_with is not null) then raise exception 'Shared by default'; end if;
end$$;
select public.hub_save_application(current_setting('qa.case')::uuid,1,'{"share_tracking":true,"tracking_reference":"QA-123","filing_country":"US","status":"Student","tracking_channel":"centre","applicant_login":"client@example.test"}');
select set_config('request.jwt.claim.sub','bb000000-0000-4000-8000-000000000001',true);
do $$begin
  if not exists(select from public.hub_client_tracking() where details->>'tracking_reference'='QA-123' and not details ?| array['readiness','status','filing_country','host','permit']) then raise exception 'Tracking summary missing'; end if;
  if exists(select from storage.objects where name=current_setting('qa.path')) then raise exception 'Client sees private file'; end if;
  if not exists(select from public.hub_client_updates() where checklist->'items'->>0='QA' and appointments->0->>'kind'='consultation') then raise exception 'Client summary missing'; end if;
  if not exists(select from public.visa_cases where id=current_setting('qa.case')::uuid) then raise exception 'Linked account missing case'; end if;
end$$;
select set_config('request.jwt.claim.sub','bb000000-0000-4000-8000-000000000002',true);
do $$begin
  begin perform public.hub_release_summary(); raise exception 'Visitor sees owner overview'; exception when insufficient_privilege then null; end;
  if exists(select from public.hub_client_tracking()) then raise exception 'Tracking leaked'; end if;
  if exists(select from public.hub_client_updates()) then raise exception 'Summary leaked'; end if;
  if exists(select from public.visa_cases where id=current_setting('qa.case')::uuid) then raise exception 'Other account sees case'; end if;
  begin
    perform public.hub_link_verified_client(current_setting('qa.case')::uuid,true);
    raise exception 'Non-owner link allowed';
  exception when insufficient_privilege then null; end;
end$$;
rollback;
