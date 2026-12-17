-- Synthetic access check for a hosted database. The transaction must always roll back.
-- No file objects, invoice numbers, email messages or client records are used.
begin;
set local statement_timeout = '10s';
set local lock_timeout = '1s';
select set_config('hand.owner',(select user_id::text from public.team_members where role='super_admin' and active),true);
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
select set_config('hand.path',current_setting('hand.case')||'/'||current_setting('hand.due')||'_Test.pdf',true);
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
  if not hub_private.case_file_is_allowed(current_setting('hand.path')) then raise exception 'File policy denied'; end if;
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
    or not hub_private.case_file_is_allowed(current_setting('hand.path'))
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
      or hub_private.case_file_is_allowed(current_setting('hand.path'))
      or (public.hub_followup_inbox()->>'total')::int<>0
      then raise exception 'Operational access retained by %',id_key; end if;
    if (id_key='hand.client') <> exists(select from public.hub_client_cases() where id=cid and stage='documents')
      then raise exception 'Tracker mismatch for %',id_key; end if;
  end loop;
end$$;
select set_config('request.jwt.claim.sub',current_setting('hand.owner'),true);
do $$declare q uuid; invoice uuid; payment uuid; today date:=(now() at time zone 'Asia/Kolkata')::date;
begin
  insert into public.hub_case_quotes(case_id,title,government,third_party)
    values(current_setting('hand.case')::uuid,'Test only',12000,3100) returning id into q;
  -- A disposable negative number avoids advancing the live invoice sequence.
  reset role;
  insert into public.hub_case_invoices(quote_id,invoice_number,total) overriding system value
    values(q,-9018273645,15100) returning id into invoice;
  set local role authenticated;
  payment:=public.hub_record_case_receipt(invoice,12000,'Test payment',today);
  if public.hub_record_case_receipt(invoice,12000,'Test payment',today)<>payment then raise exception 'Duplicate payment'; end if;
  perform public.hub_record_case_receipt(invoice,-2000,'Test refund',today);
  if (select sum(amount) from public.hub_invoice_receipts where invoice_id=invoice) is distinct from 10000 then raise exception 'Amount mismatch'; end if;
  perform set_config('request.jwt.claim.sub',current_setting('hand.client'),true);
  if exists(select from public.hub_invoice_receipts where invoice_id=invoice) then raise exception 'Private receipts visible'; end if;
end$$;
reset role;
select set_config('request.jwt.claim.sub','',true);
set local role anon;
do $$begin
  begin
    perform public.hub_submit_public_enquiry('QA','qa-probe@example.invalid','CA','Student',null,false,'');
    raise exception 'Consent bypass';
  exception when invalid_parameter_value then null; end;
  perform public.hub_submit_public_enquiry('QA','qa-probe@example.invalid','CA','Student','Test intake',true,'');
  perform public.hub_submit_public_enquiry('QA','qa-probe@example.invalid','CA','Student','Test intake',true,'');
end$$;
reset role;
do $$begin
  if (select count(*) from public.enquiries where email='qa-probe@example.invalid' and created_at>=transaction_timestamp())<>1 then raise exception 'Duplicate or missing public enquiry'; end if;
end$$;
select 'PASS' as crm_test;
rollback;
