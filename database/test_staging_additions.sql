begin;
select set_config('stage.owner',(select id::text from auth.users where lower(email)='chirag@shikshaguide.in' and email_confirmed_at is not null),true);
insert into auth.users(id,email,email_confirmed_at) values
 ('b1000000-0000-4000-8000-000000000002','staged-staff@example.test',now()),
 ('b1000000-0000-4000-8000-000000000003','staged-visitor@example.test',now());
set local role authenticated;
select set_config('request.jwt.claim.sub',current_setting('stage.owner'),true);
select public.hub_claim_access();
with v as (insert into public.visa_cases(stage) values('assessment') returning id) select set_config('stage.case',id::text,true) from v;
select set_config('stage.key',current_setting('stage.case')||'/b1000000-0000-4000-8000-000000000021_Document.pdf',true);
insert into public.hub_case_appointments(case_id,kind,source,starts_at,ends_at)
 values (current_setting('stage.case')::uuid,'consultation','team','2026-12-12 10:00+05:30','2026-12-12 10:30+05:30');
insert into public.hub_case_contact_log(case_id,channel,direction,summary,occurred_at)
 values (current_setting('stage.case')::uuid,'phone','incoming','Test contact',now()-interval '1 minute');
with q as (
  insert into public.hub_case_quotes(case_id,title,consultancy,government,third_party)
  values (current_setting('stage.case')::uuid,'Test quote',5000,2000,1000) returning id
) select set_config('stage.quote',id::text,true) from q;
select set_config('stage.invoice',public.hub_issue_case_invoice(current_setting('stage.quote')::uuid)::text,true);
select set_config('stage.receipt',public.hub_record_case_receipt(current_setting('stage.invoice')::uuid,5000,'PAY-QA',current_date)::text,true);
insert into public.hub_staff_records(member_id,kind,starts_on,ends_on,note)
  values (auth.uid(),'training',current_date,current_date,'Staging QA');
with t as (insert into public.hub_workflow_templates(name,version,steps) values ('QA','1',array['Intake','Review']) returning id)
select set_config('stage.workflow',id::text,true) from t;
select public.hub_apply_case_workflow(current_setting('stage.case')::uuid,current_setting('stage.workflow')::uuid);
select public.hub_apply_case_workflow(current_setting('stage.case')::uuid,current_setting('stage.workflow')::uuid);
update public.hub_workflow_templates set active=false where id=current_setting('stage.workflow')::uuid;
do $$
begin
  if (select count(*) from public.hub_case_workflow_steps where case_id=current_setting('stage.case')::uuid) <> 2
    then raise exception 'Applied workflow was duplicated or lost'; end if;
  if public.hub_issue_case_invoice(current_setting('stage.quote')::uuid)::text <> current_setting('stage.invoice') or
     public.hub_record_case_receipt(current_setting('stage.invoice')::uuid,5000,'PAY-QA',current_date)::text <> current_setting('stage.receipt')
  then raise exception 'Invoice or receipt retry created a duplicate'; end if;
  begin
    perform public.hub_record_case_receipt(current_setting('stage.invoice')::uuid,3001,'OVER-QA',current_date);
    raise exception 'Overpayment was accepted';
  exception when invalid_parameter_value then null;
  end;
  if (public.hub_owner_operations_report(now()-interval '7 days',now()+interval '1 day')->>'outstanding')::numeric < 3000
    then raise exception 'Billing was not reflected in the owner report'; end if;
  if not hub_private.case_file_is_allowed(current_setting('stage.key'))
    or hub_private.case_file_is_allowed('invalid.pdf')
    or hub_private.case_file_is_allowed(current_setting('stage.case')||'/nested/file.pdf')
  then raise exception 'Case file path validation failed'; end if;
  begin
    insert into public.hub_case_appointments(case_id,kind,source,starts_at,ends_at)
      values (current_setting('stage.case')::uuid,'interview','external','2026-12-12 10:10+05:30','2026-12-12 10:45+05:30');
    raise exception 'Conflicting appointments were permitted';
  exception when exclusion_violation then null;
  end;
end $$;

select set_config('request.jwt.claim.sub','b1000000-0000-4000-8000-000000000003',true);
do $$
begin
  begin
    perform public.hub_owner_operations_report(now()-interval '7 days',now()+interval '1 day');
    raise exception 'Visitor accessed the owner report';
  exception when insufficient_privilege then null;
  end;
  if hub_private.case_file_is_allowed(current_setting('stage.key'))
    or exists(select 1 from public.hub_staff_records where note='Staging QA')
    or exists(select 1 from public.hub_case_workflow_steps where case_id=current_setting('stage.case')::uuid)
    or exists(select 1 from public.hub_case_quotes where case_id=current_setting('stage.case')::uuid)
    or exists(select 1 from public.hub_case_contact_log where case_id=current_setting('stage.case')::uuid)
    or exists(select 1 from public.hub_case_appointments where case_id=current_setting('stage.case')::uuid)
  then raise exception 'Confidential case data was exposed to a visitor'; end if;
end $$;
reset role;
do $$
begin
  if not exists(select 1 from storage.buckets where id='visa-case-files' and not public and file_size_limit=6291456)
    then raise exception 'Case files are not private'; end if;
end $$;
rollback;
