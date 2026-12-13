begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('20000000-0000-4000-8000-000000000001','chirag@shikshaguide.in',now()),
 ('20000000-0000-4000-8000-000000000002','assigned-crm@example.test',now()),
 ('20000000-0000-4000-8000-000000000003','crm-visitor@example.test',now()),
 ('20000000-0000-4000-8000-000000000004','unassigned-crm@example.test',now()),
 ('20000000-0000-4000-8000-000000000005','crm-researcher@example.test',now());

set local role authenticated;
select set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000001',true);
select public.hub_claim_access();
with family as (insert into public.hub_families(label) values ('Test household') returning id)
select set_config('crmtest.family',(select id::text from family),true);
with person as (insert into public.hub_customers(full_name,email,family_id,family_role)
  values ('Test Applicant','crm-visitor@example.test',current_setting('crmtest.family')::uuid,'primary') returning id)
select set_config('crmtest.customer',(select id::text from person),true);

do $$
begin
  begin
    insert into public.hub_customers(full_name,email) values ('test applicant','CRM-VISITOR@EXAMPLE.TEST');
    raise exception 'Duplicate customer profile was accepted';
  exception when unique_violation then null;
  end;
end $$;
insert into public.hub_services(country_code,title,included,consulting_fee,active,public_visible) values
 ('CA','CRM test public service','Test',1250,true,true),('CA','CRM test internal service','Test',null,true,false);
do $$
begin
  if (select count(*) from public.hub_services where title like 'CRM test %') <> 2 then
    raise exception 'Owner cannot see internal and public services';
  end if;
end $$;
select set_config('crmtest.staff_invite',public.hub_create_invitation('assigned-crm@example.test','staff','Staff',null)::text,true);
select set_config('crmtest.other_invite',public.hub_create_invitation('unassigned-crm@example.test','staff','Other staff',null)::text,true);
select set_config('crmtest.research_invite',public.hub_create_invitation('crm-researcher@example.test','researcher','Researcher',null)::text,true);
select set_config('crmtest.manual',public.hub_log_enquiry('Manual','manual-crm@example.test','GB','Tourist / Visitor','Test','phone',true)::text,true);

select set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000003',true);
select set_config('crmtest.lead',public.hub_submit_enquiry('Visitor','GB','Tourist / Visitor','Test',true)::text,true);

select set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000002',true);
select public.hub_claim_access(current_setting('crmtest.staff_invite')::uuid);
select set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000001',true);
update public.enquiries set assigned_to='20000000-0000-4000-8000-000000000002'
  where id in (current_setting('crmtest.lead')::uuid,current_setting('crmtest.manual')::uuid);
select set_config('crmtest.case',public.hub_open_case(current_setting('crmtest.lead')::uuid)::text,true);
select public.hub_link_applicant(current_setting('crmtest.case')::uuid,current_setting('crmtest.customer')::uuid);

select set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000002',true);
update public.visa_cases set stage='documents' where id=current_setting('crmtest.case')::uuid;
insert into public.hub_case_tasks(case_id,title,due_on)
 values(current_setting('crmtest.case')::uuid,'Request checklist',current_date);
insert into public.hub_case_notes(case_id,body)
 values(current_setting('crmtest.case')::uuid,'Internal coordination');
update public.hub_case_tasks set completed_at='2000-01-01' where case_id=current_setting('crmtest.case')::uuid;
do $$
begin
  if not exists(select 1 from public.hub_case_tasks where case_id=current_setting('crmtest.case')::uuid
    and completed_by=auth.uid() and completed_at=now()) then raise exception 'Completion attribution failed'; end if;
  if not exists(select 1 from public.hub_customers where id=current_setting('crmtest.customer')::uuid)
    or exists(select 1 from public.hub_families where id=current_setting('crmtest.family')::uuid)
    then raise exception 'Applicant contact or family permissions are incorrect'; end if;
  if (select count(*) from public.hub_case_activity where case_id=current_setting('crmtest.case')::uuid) <> 3
    then raise exception 'Missing case history'; end if;

  if public.hub_save_application(current_setting('crmtest.case')::uuid,0,
      '{"passport_country":"IN","official_reference":"SG-TEST","readiness":"ready_for_review"}') <> 1
    then raise exception 'Application details were not saved'; end if;
  begin
    perform public.hub_save_application(current_setting('crmtest.case')::uuid,0,'{}');
    raise exception 'Application details accepted a stale version';
  exception when serialization_failure then null;
  end;
  begin
    perform public.hub_save_application(current_setting('crmtest.case')::uuid,1,
      '{"decision_outcome":"approved"}');
    raise exception 'Application accepted an undated decision';
  exception when check_violation then null;
  end;
  if not exists (select 1 from public.hub_case_activity where action='application'
    and case_id=current_setting('crmtest.case')::uuid) then raise exception 'Missing application audit event'; end if;
  insert into public.hub_document_checklist(case_id,title,requirement,source_url,source_checked_on,source_version)
    values(current_setting('crmtest.case')::uuid,'Travel itinerary','mandatory','https://www.gov.uk/standard-visitor',
      (now() at time zone 'Asia/Kolkata')::date,'2026-12-03');
  update public.hub_document_checklist set status='verified' where case_id=current_setting('crmtest.case')::uuid;
  if not exists (select 1 from public.hub_document_checklist where case_id=current_setting('crmtest.case')::uuid
    and status='verified' and reviewed_by=auth.uid()) then raise exception 'Document review attribution failed'; end if;
  if (select count(*) from public.hub_case_activity where action='checklist'
    and case_id=current_setting('crmtest.case')::uuid) <> 2 then raise exception 'Checklist activity is incomplete'; end if;
  begin
    update public.hub_document_checklist set source_version='tampered' where case_id=current_setting('crmtest.case')::uuid;
    raise exception 'Checklist source history was editable';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.hub_services(title,included) values ('Forbidden service','Test');
    raise exception 'Staff could create a service';
  exception when insufficient_privilege then null;
  end;
  update public.enquiries set status='contacted' where id=current_setting('crmtest.manual')::uuid;
  if not found then raise exception 'Assigned staff cannot progress enquiry'; end if;
  update public.enquiries set status='closed' where id=current_setting('crmtest.lead')::uuid;
  if found then raise exception 'Assigned staff edited converted enquiry'; end if;
  begin
    update public.enquiries set assigned_to=null where id=current_setting('crmtest.manual')::uuid;
    raise exception 'Staff changed enquiry assignment';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.hub_log_enquiry('Manual','forbidden@example.test','GB','Tourist / Visitor','Test','phone',true);
    raise exception 'Staff created owner-only enquiry';
  exception when insufficient_privilege then null;
  end;
end $$;

select set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000004',true);
select public.hub_claim_access(current_setting('crmtest.other_invite')::uuid);
select set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000005',true);
select public.hub_claim_access(current_setting('crmtest.research_invite')::uuid);

do $$
declare identity text;
begin
  foreach identity in array array['20000000-0000-4000-8000-000000000003',
     '20000000-0000-4000-8000-000000000004','20000000-0000-4000-8000-000000000005']
  loop
    perform set_config('request.jwt.claim.sub',identity,true);
    if exists(select 1 from public.hub_case_tasks where case_id=current_setting('crmtest.case')::uuid)
      or exists(select 1 from public.hub_case_notes where case_id=current_setting('crmtest.case')::uuid)
      or exists(select 1 from public.hub_case_activity where case_id=current_setting('crmtest.case')::uuid)
    then raise exception 'Case data leaked to an unauthorized role'; end if;

    if exists(select 1 from public.hub_customers where id=current_setting('crmtest.customer')::uuid)
      then raise exception 'Applicant profile disclosed to the wrong role'; end if;
    if exists(select 1 from public.hub_document_checklist where case_id=current_setting('crmtest.case')::uuid)
      then raise exception 'Checklist metadata leaked to an unauthorized role'; end if;
    if exists(select 1 from public.hub_application_details where case_id=current_setting('crmtest.case')::uuid)
      then raise exception 'Application details leaked to an unauthorized role'; end if;
    begin
      perform public.hub_save_application(current_setting('crmtest.case')::uuid,1,'{}');
      raise exception 'An unauthorized role edited application details';
    exception when insufficient_privilege then null;
    end;
    begin
      insert into public.hub_case_notes(case_id,body)
        values(current_setting('crmtest.case')::uuid,'Forbidden');
      raise exception 'An unauthorized account wrote a case note';
    exception when insufficient_privilege then null;
    end;
  end loop;
end $$;

select set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000001',true);
select public.hub_revoke_invitation(current_setting('crmtest.staff_invite')::uuid);
select set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000002',true);
do $$
begin
  if exists(select 1 from public.hub_case_notes where case_id=current_setting('crmtest.case')::uuid)
    then raise exception 'Revoked staff could still read case notes'; end if;
end $$;

set local role anon;
do $$
begin
  if not exists (select 1 from public.hub_services where title='CRM test public service')
    or exists (select 1 from public.hub_services where title='CRM test internal service')
    then raise exception 'Service catalogue visibility failed'; end if;
  if has_table_privilege(current_user,'public.hub_services','insert')
    then raise exception 'Anonymous users can change the catalogue'; end if;
  if has_table_privilege(current_user,'public.hub_case_tasks','select')
    or has_table_privilege(current_user,'public.hub_case_notes','select')
    or has_table_privilege(current_user,'public.hub_case_activity','select')
    or has_table_privilege(current_user,'public.hub_customers','select')
    or has_table_privilege(current_user,'public.hub_document_checklist','select')
    or has_table_privilege(current_user,'public.hub_application_details','select')
    or has_function_privilege(current_user,'public.hub_save_application(uuid,integer,jsonb)','execute')
    or has_function_privilege(current_user,'public.hub_log_enquiry(text,text,text,text,text,text,boolean)','execute')
  then raise exception 'Anonymous CRM privileges detected'; end if;
end $$;
rollback;
