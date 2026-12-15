-- Run after study_launch and approved_catalogue_fields on the disposable test database only.
begin;
select set_config('review.owner',(select id::text from auth.users where email='chirag@shikshaguide.in'),true);
insert into auth.users(id,email,email_confirmed_at) values
 ('b1000000-0000-4000-8100-000000000002','review-staff@example.test',now());
set local role authenticated;
select set_config('request.jwt.claim.sub',current_setting('review.owner'),true);
select public.hub_claim_access();
select set_config('review.invite',public.hub_create_invitation('review-staff@example.test','staff','Review staff',null)::text,true);
select set_config('request.jwt.claim.sub','b1000000-0000-4000-8100-000000000002',true);
select public.hub_claim_access(current_setting('review.invite')::uuid);
select set_config('request.jwt.claim.sub',current_setting('review.owner'),true);
select set_config('review.id',public.hub_log_enquiry('Review','review@example.test','AU','Student','QA','phone',true)::text,true);
update public.enquiries set queue_kind='test',contact_phone='+91 12345 67890',assigned_to='b1000000-0000-4000-8100-000000000002'
 where id=current_setting('review.id')::uuid;
do $$begin
 if not exists(select from public.enquiries where enquiry_ref=current_setting('review.id') and phone_digits='911234567890' and queue_kind='test') then raise exception 'Search keys missing'; end if;
 begin
  perform public.hub_open_case(current_setting('review.id')::uuid);
  raise exception 'Test lead converted';
 exception when sqlstate '22023' then null; end;
end$$;
select set_config('request.jwt.claim.sub','b1000000-0000-4000-8100-000000000002',true);
do $$begin
 if exists(select from public.enquiries where id=current_setting('review.id')::uuid) then raise exception 'Staff could see test lead'; end if;
end$$;
select set_config('request.jwt.claim.sub',current_setting('review.owner'),true);
update public.enquiries set queue_kind='active' where id=current_setting('review.id')::uuid;
select set_config('request.jwt.claim.sub','b1000000-0000-4000-8100-000000000002',true);
do $$begin
 update public.enquiries set status='contacted' where id=current_setting('review.id')::uuid;
 if not found then raise exception 'Assigned staff lost restored lead'; end if;
 begin
  update public.enquiries set queue_kind='fake' where id=current_setting('review.id')::uuid;
  raise exception 'Staff changed lead queue';
 exception when insufficient_privilege then null; end;
end$$;
select set_config('request.jwt.claim.sub',current_setting('review.owner'),true);
select public.hub_open_case(current_setting('review.id')::uuid);
do $$begin
 begin
  update public.enquiries set queue_kind='fake' where id=current_setting('review.id')::uuid;
  raise exception 'Converted lead moved';
 exception when sqlstate '22023' then null; end;
end$$;
insert into public.hub_services(id,country_code,title,purpose,included,active,public_visible,allow_visitor_note) values
 ('b1000000-0000-4000-8100-000000000003','CA','Test note','Tourist / Visitor','Test',true,true,true),
 ('b1000000-0000-4000-8100-000000000004','AU','Test visitor','Tourist / Visitor','Test',true,true,false);
insert into public.hub_fee_lines(service_id,kind,conditions,status,public_visible)
 values('b1000000-0000-4000-8100-000000000003','government','QA','draft',false);
update public.hub_services set allow_visitor_note=true where id='b1000000-0000-4000-8100-000000000003';
select set_config('request.jwt.claim.sub','',true);
set local role anon;
do $$begin
 if not exists(select from public.hub_services where country_code='AU' and purpose='Student') then raise exception 'Missing AU study'; end if;
 if exists(select from public.hub_services where country_code='AU' and purpose is distinct from 'Student') then raise exception 'AU visitor offered'; end if;
 if not exists(select from public.hub_services s join public.hub_service_checklist_versions v on v.service_id=s.id where s.country_code='AU' and s.purpose='Student') then raise exception 'Missing AU checklist'; end if;
 if not exists(select from public.hub_services where id='b1000000-0000-4000-8100-000000000003' and not allow_visitor_note) then raise exception 'Hidden fee permitted fallback'; end if;
end$$;
rollback;
