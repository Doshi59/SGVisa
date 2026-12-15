-- Forward migration after approved_catalogue_fields. No checklists or fee lines are published here.
begin;
alter table public.hub_services add column allow_visitor_note boolean not null default false;
grant select(allow_visitor_note) on public.hub_services to anon,authenticated;

-- Preserve existing fallback eligibility only for reviewed service IDs without any fee history.
-- Even a hidden catalogue line must prevent a public fallback.
update public.hub_services s set allow_visitor_note=true
 where s.active and s.public_visible and s.purpose='Tourist / Visitor'
 and exists(select 1 from public.hub_country_visibility c where c.country_code=s.country_code and c.visible)
 and not exists(select 1 from public.hub_fee_lines l where l.service_id=s.id)
 and s.id in (
   '1259d47c-4d68-4195-8c49-cddcf71882e3',
   '9ba60225-a681-4e76-b3c3-2507ba858ea3',
   '7c9de6c2-3052-47cd-8a50-da9c2149fa3f',
   'f888b2b0-5995-4b43-a38e-19b8cd4281d5',
   '6dbeb424-3356-4a63-93aa-95585c655581',
   '29e8d96f-3c13-4d72-9f97-5adf00050af2',
   '54e30c5a-1556-4ae3-9f92-60fb0caf401e',
   'f448a724-2508-4a64-8e0a-dd73492c1c7c',
   'e8f04e8b-c7ed-44f8-b4ea-457a29633d69',
   '0aa0390a-95e9-406a-b765-9257d3baa427',
   '0ca12b77-e2af-418d-b2af-b2b043b809c6',
   'd51e159f-2b3d-4b97-b6a5-20da63e64ee8',
   'b6940030-6503-4c3c-876e-387efb505da9',
   'f1913517-5392-4fe0-aa03-bf999abbf0f9',
   'd07019ec-4f6a-4392-9da9-2a3af95986f1',
   '18e39266-76a1-4ea5-ac16-b493aafc59ab',
   'a4fe6972-1f6e-44db-b156-580403e335d0',
   '282ad192-c62c-433c-9b9a-13030ec14006',
   '76875b29-d431-482a-b3f8-f0e0ae655e53',
   'e7427493-6809-44c4-9845-58081ad420a7',
   'cd411f1a-824b-4209-82f3-6ee88955834d',
   '53f173a9-f899-4195-b943-a7e48188496e',
   '1ee1f011-8879-4fc1-868f-90ae64052f54',
   'b9d9fac6-2905-47b9-94bc-0c3907306e83',
   'bcab8236-df58-4dfe-acc2-cfe410e12baf',
   'dc4692c4-7e9c-4526-8b37-e5740738a8f2',
   '37fc08c4-b19c-4fb6-8fe1-05db70f99550',
   '1c97e9f4-1ab0-4753-957c-c8ffbc8a19ac',
   '120eba73-7362-40c0-ad3a-eea263337a4b',
   '9c372da6-6bfa-49a2-b3fe-677c95b28446',
   '3adaa1da-e23c-4591-926d-12fcb9ae3565',
   '62c120ad-677d-48bb-a319-c2849b4e6d3e',
   'ea774804-0729-47fd-beb8-3b6800b0a426',
   'b789e4dc-a90e-4d74-b041-b135a036e504');

create function hub_private.guard_visitor_note() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if tg_table_name='hub_fee_lines' then
    update public.hub_services set allow_visitor_note=false where id=new.service_id and allow_visitor_note;
  elsif new.allow_visitor_note then
    if (old.title,old.purpose,old.country_code) is distinct from (new.title,new.purpose,new.country_code)
      or exists(select 1 from public.hub_fee_lines l where l.service_id=new.id) then
      new.allow_visitor_note:=false;
    end if;
  end if;
  return new;
end $$;
revoke all on function hub_private.guard_visitor_note() from public,anon,authenticated;
create trigger disable_editorial_fees after insert or update on public.hub_fee_lines
 for each row execute function hub_private.guard_visitor_note();
create trigger guard_editorial_fees before update on public.hub_services
 for each row execute function hub_private.guard_visitor_note();

alter table public.enquiries
 add column queue_kind text not null default 'active' check(queue_kind in ('active','test','fake')),
 add column contact_phone text check(contact_phone ~ '^[+0-9(). -]{5,40}$' and
    length(regexp_replace(contact_phone,'[^0-9]','','g')) between 5 and 15),
 add column enquiry_ref text generated always as (id::text) stored,
 add constraint converted_queue check(status <> 'converted' or queue_kind='active');
alter table public.enquiries add column phone_digits text
 generated always as (regexp_replace(contact_phone,'[^0-9]','','g')) stored;
create index enquiry_queue_date on public.enquiries(queue_kind,created_at desc,id);
grant update(queue_kind,contact_phone) on public.enquiries to authenticated;
create policy owner_only_bin on public.enquiries as restrictive for all to authenticated
 using (queue_kind='active' or (select hub_private.is_owner()))
 with check (queue_kind='active' or (select hub_private.is_owner()));

create function hub_private.guard_queue() returns trigger language plpgsql set search_path='' as $$
begin
  if hub_private.is_owner() is not true then raise insufficient_privilege; end if;
  if new.queue_kind <> 'active' and (old.status='converted' or
      exists(select from public.visa_cases where enquiry_id=new.id)) then
    raise exception 'Linked enquiries cannot enter a test or fake queue' using errcode='22023';
  end if;
  return new;
end $$;
revoke all on function hub_private.guard_queue() from public,anon,authenticated;
create trigger protect_queue before update of queue_kind,contact_phone on public.enquiries
 for each row execute function hub_private.guard_queue();

-- The conversion RPC and direct owner case creation must agree, including concurrent requests.
create function hub_private.require_active_lead() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if new.enquiry_id is not null then
    perform 1 from public.enquiries where id=new.enquiry_id and queue_kind='active' for update;
    if not found then raise exception 'Restore the enquiry before opening a case' using errcode='22023'; end if;
  end if;
  return new;
end $$;
revoke all on function hub_private.require_active_lead() from public,anon,authenticated;
create trigger check_case_queue before insert or update of enquiry_id on public.visa_cases
 for each row execute function hub_private.require_active_lead();
commit;
