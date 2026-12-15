-- Synthetic identities only. Run in the disposable test harness after crm_handover.
begin;
select set_config('hand.owner',(select id::text from auth.users where email='chirag@shikshaguide.in'),true);
insert into auth.users(id,email,email_confirmed_at)
  select ('aa000000-0000-4000-8000-00000000000'||i)::uuid,'handover'||i||'@example.test',now()
    from generate_series(1,5) i;
select set_config('hand.first','aa000000-0000-4000-8000-000000000001',true),
       set_config('hand.second','aa000000-0000-4000-8000-000000000002',true),
       set_config('hand.research','aa000000-0000-4000-8000-000000000003',true),
       set_config('hand.client','aa000000-0000-4000-8000-000000000004',true),
       set_config('hand.other','aa000000-0000-4000-8000-000000000005',true);
set local role authenticated;
select set_config('request.jwt.claim.sub',current_setting('hand.owner'),true);
select public.hub_claim_access();
do $$declare i int; invitation uuid;
begin
  for i in 1..3 loop
    invitation:=public.hub_create_invitation('handover'||i||'@example.test',
      case when i=3 then 'researcher' else 'staff' end,'Sample '||i,null);
    if i=2 then perform set_config('hand.invite',invitation::text,true); end if;
    perform set_config('request.jwt.claim.sub','aa000000-0000-4000-8000-00000000000'||i,true);
    perform public.hub_claim_access(invitation);
    perform set_config('request.jwt.claim.sub',current_setting('hand.owner'),true);
  end loop;
end$$;
select set_config('request.jwt.claim.sub',current_setting('hand.client'),true);
select set_config('hand.lead',public.hub_submit_enquiry('Test','CA','Student','Synthetic enquiry',true)::text,true);
select set_config('request.jwt.claim.sub',current_setting('hand.owner'),true);
do $$declare lead uuid:=current_setting('hand.lead')::uuid; cid uuid; today date:=(now() at time zone 'Asia/Kolkata')::date;
begin
  begin
    update public.enquiries set assigned_to=current_setting('hand.research')::uuid where id=lead;
    raise exception 'Researcher assignment accepted';
  exception when invalid_parameter_value then null; end;
  update public.enquiries set status='closed' where id=lead;
  begin
    perform public.hub_open_case(lead);
    raise exception 'Closed enquiry converted';
  exception when invalid_parameter_value then null; end;
  update public.enquiries set status='contacted',assigned_to=current_setting('hand.first')::uuid where id=lead;
  cid:=public.hub_open_case(lead);
  if public.hub_open_case(lead)<>cid then raise exception 'Conversion duplicated'; end if;
  perform set_config('hand.case',cid::text,true);
  insert into public.hub_case_tasks(case_id,title,due_on) values
    (cid,'Due',today),(cid,'Late',today-1),(cid,'Future',today+1);
  perform set_config('hand.due',(select id::text from public.hub_case_tasks where case_id=cid and title='Due'),true);
  insert into public.hub_case_notes(case_id,body) values(cid,'Test only');
end$$;

select set_config('request.jwt.claim.sub',current_setting('hand.first'),true);
insert into storage.objects(bucket_id,name) values('visa-case-files',current_setting('hand.case')||'/'||current_setting('hand.due')||'_Test.pdf');
do $$declare inbox jsonb:=public.hub_followup_inbox(); tid uuid:=current_setting('hand.due')::uuid;
begin
  if (inbox->>'total')::int<>2 or inbox#>>'{items,0,title}'<>'Late' then raise exception 'Due queue incorrect'; end if;
  perform public.hub_read_reminder(tid);
  perform public.hub_read_reminder(tid);
  if (public.hub_followup_inbox()->>'total')::int<>1 or not exists(select from public.hub_case_tasks where id=tid and completed_at is null)
    then raise exception 'Acknowledgement changed task or duplicated'; end if;
  begin
    perform public.hub_read_reminder((select id from public.hub_case_tasks where title='Future'));
    raise exception 'Read future task';
  exception when insufficient_privilege then null; end;
  delete from storage.objects where bucket_id='visa-case-files';
  if found then raise exception 'Staff deleted case file'; end if;
  begin
    update public.visa_cases set assigned_to=current_setting('hand.second')::uuid where id=current_setting('hand.case')::uuid;
    raise exception 'Staff reassigned case';
  exception when insufficient_privilege then null; end;
end$$;
select set_config('request.jwt.claim.sub',current_setting('hand.owner'),true);
update public.visa_cases set assigned_to=current_setting('hand.second')::uuid,stage='documents' where id=current_setting('hand.case')::uuid;
do $$declare cid uuid:=current_setting('hand.case')::uuid;
begin
  if not exists(select from public.hub_case_activity where case_id=cid and action='assignment'
    and previous_staff=current_setting('hand.first')::uuid and next_staff=current_setting('hand.second')::uuid and actor_id=auth.uid())
    then raise exception 'Incomplete audit'; end if;
  begin
    update public.enquiries set assigned_to=null where id=current_setting('hand.lead')::uuid;
    raise exception 'Linked enquiry drift';
  exception when invalid_parameter_value then null; end;
end$$;
select set_config('request.jwt.claim.sub',current_setting('hand.second'),true);
do $$begin
  if not exists(select from public.enquiries where id=current_setting('hand.lead')::uuid and status='converted')
    or not exists(select from storage.objects where bucket_id='visa-case-files')
    or not exists(select from public.hub_case_notes where case_id=current_setting('hand.case')::uuid)
    or (public.hub_followup_inbox()->>'total')::int<>2 then raise exception 'Handover failed'; end if;
  update public.hub_case_tasks set completed_at=now() where id=current_setting('hand.due')::uuid;
  if (public.hub_followup_inbox()->>'total')::int<>1 then raise exception 'Completed task reminder remained'; end if;
end$$;
select set_config('request.jwt.claim.sub',current_setting('hand.owner'),true);
select public.hub_revoke_invitation(current_setting('hand.invite')::uuid);
do $$declare id_key text; cid uuid:=current_setting('hand.case')::uuid;
begin
  foreach id_key in array array['hand.first','hand.second','hand.research','hand.other','hand.client'] loop
    perform set_config('request.jwt.claim.sub',current_setting(id_key),true);
    if exists(select from public.enquiries where id=current_setting('hand.lead')::uuid)
      or exists(select from public.visa_cases where id=cid)
      or exists(select from public.hub_case_notes where case_id=cid)
      or exists(select from public.hub_case_activity where case_id=cid)
      or exists(select from public.hub_reminder_reads)
      or exists(select from storage.objects where bucket_id='visa-case-files')
      or (public.hub_followup_inbox()->>'total')::int<>0
      then raise exception 'Operational access retained by %',id_key; end if;
    if (id_key='hand.client') <> exists(select from public.hub_client_cases() where id=cid and stage='documents')
      then raise exception 'Tracker mismatch for %',id_key; end if;
    begin
      insert into storage.objects(bucket_id,name) values('visa-case-files',cid||'/'||gen_random_uuid()||'_Test.pdf');
      raise exception 'Unexpected file upload by %',id_key;
    exception when insufficient_privilege then null; end;
  end loop;
end$$;

select set_config('request.jwt.claim.sub',current_setting('hand.owner'),true);
do $$declare q uuid; inv uuid; pay uuid; base jsonb; after_pay jsonb;
  today date:=(now() at time zone 'Asia/Kolkata')::date;
  start_at timestamptz:=today::timestamp at time zone 'Asia/Kolkata';
begin
  base:=public.hub_owner_operations_report(start_at,start_at+interval '1 day');
  insert into public.hub_case_quotes(case_id,title,government,third_party)
    values(current_setting('hand.case')::uuid,'Sample fees',12000,3100) returning id into q;
  inv:=public.hub_issue_case_invoice(q);
  if public.hub_issue_case_invoice(q)<>inv then raise exception 'Duplicate invoice'; end if;
  pay:=public.hub_record_case_receipt(inv,12000,'A',today);
  if public.hub_record_case_receipt(inv,12000,'A',today)<>pay then raise exception 'Duplicate payment'; end if;
  perform public.hub_record_case_receipt(inv,-2000,'B',today);
  begin
    perform public.hub_record_case_receipt(inv,5101,'C',today);
    raise exception 'Overpayment accepted';
  exception when invalid_parameter_value then null; end;
  after_pay:=public.hub_owner_operations_report(start_at,start_at+interval '1 day');
  if (after_pay->>'received')::numeric-(base->>'received')::numeric<>10000 or
    (after_pay->>'outstanding')::numeric-(base->>'outstanding')::numeric<>5100 then raise exception 'Report mismatch'; end if;
  perform set_config('request.jwt.claim.sub',current_setting('hand.client'),true);
  if exists(select from public.hub_invoice_receipts where invoice_id=inv) then raise exception 'Internal billing visible'; end if;
end$$;
-- Initial and extension cards can share a destination and a purpose. Pin the exact version.
select set_config('request.jwt.claim.sub',current_setting('hand.owner'),true);
do $$declare cid uuid:=current_setting('hand.case')::uuid; sid uuid; v uuid; other uuid;
begin
  select id into strict sid from public.hub_services where country_code='CA' and purpose='Student' and title='Student visa';
  select id into strict v from public.hub_service_checklist_versions where service_id=sid and state='published';
  perform public.hub_pin_case_checklist(cid,v);
  perform set_config('hand.version',v::text,true);
  insert into public.hub_services(country_code,title,purpose,included,active,public_visible)
    values('CA','Test second service','Student','QA',true,true) returning id into sid;
  other:=public.hub_save_service_checklist(sid,null,array['Test'],'https://example.test');
  perform public.hub_set_service_checklist(other,true);
  begin
    perform public.hub_pin_case_checklist(cid,other);
    raise exception 'Pinned checklist replaced';
  exception when invalid_parameter_value then null; end;
  perform public.hub_save_application(cid,0,'{"tracking_reference":"Sample","share_tracking":true}');
end$$;
select set_config('request.jwt.claim.sub',current_setting('hand.client'),true);
do $$begin
  if not exists(select from public.hub_client_updates() where checklist is not null)
    or not exists(select from public.hub_client_tracking() where details->>'tracking_reference'='Sample')
    then raise exception 'Verified customer missing update'; end if;
end$$;
reset role;
update public.hub_service_checklist_versions set updated_at=now()-interval '91 days' where id=current_setting('hand.version')::uuid;
set local role authenticated;
do $$begin
  if exists(select from public.hub_client_updates() where checklist is not null) then raise exception 'Stale update visible'; end if;
end$$;
select set_config('request.jwt.claim.sub',current_setting('hand.owner'),true);
do $$begin
  if not exists(select from public.hub_case_checklist_versions where version_id=current_setting('hand.version')::uuid)
    then raise exception 'Case history lost'; end if;
end$$;
update public.visa_cases set stage='closed' where id=current_setting('hand.case')::uuid;
select set_config('request.jwt.claim.sub',current_setting('hand.client'),true);
do $$begin
  if exists(select from public.hub_client_tracking()) or exists(select from public.hub_client_updates())
    or not exists(select from public.hub_client_cases() where stage='closed') then raise exception 'Closed tracker mismatch'; end if;
end$$;
reset role;
update auth.users set email_confirmed_at=null where id=current_setting('hand.client')::uuid;
set local role authenticated;
do $$begin
  if exists(select from public.hub_client_cases()) then raise exception 'Unverified client received tracker'; end if;
end$$;
rollback;
