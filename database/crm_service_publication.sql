create table public.hub_country_visibility (
  country_code text primary key references public.destinations(code),
  visible boolean not null default false
);
alter table public.hub_country_visibility enable row level security;
revoke all on public.hub_country_visibility from public, anon, authenticated;
grant select on public.hub_country_visibility to anon, authenticated;
grant insert,update on public.hub_country_visibility to authenticated;
create policy hub_country_public on public.hub_country_visibility for select to anon,authenticated using (visible);
create policy hub_country_owner_read on public.hub_country_visibility for select to authenticated using ((select hub_private.is_owner()));
create policy hub_country_owner_add on public.hub_country_visibility for insert to authenticated with check ((select hub_private.is_owner()));
create policy hub_country_owner_update on public.hub_country_visibility for update to authenticated
  using ((select hub_private.is_owner())) with check ((select hub_private.is_owner()));

insert into public.hub_country_visibility(country_code,visible)
select distinct country_code,true from public.hub_services where country_code is not null and active and public_visible
on conflict do nothing;

drop policy hub_services_public_read on public.hub_services;
create policy hub_services_public_read on public.hub_services for select to anon,authenticated
  using (active and public_visible and exists (
    select 1 from public.hub_country_visibility c where c.country_code=hub_services.country_code and c.visible
  ));

create table public.hub_service_checklist_versions (
  id uuid primary key default gen_random_uuid(),
  service_id uuid not null references public.hub_services(id),
  version integer not null,
  items text[] not null check (cardinality(items) between 1 and 50),
  source_url text not null check (length(source_url)<=1000 and source_url ~ '^https://[A-Za-z0-9.-]+([/?#]|$)'),
  state text not null default 'draft' check (state in ('draft','published','archived')),
  updated_at timestamptz not null default now(),
  unique(service_id,version)
);
create unique index hub_service_one_published_list on public.hub_service_checklist_versions(service_id) where state='published';
create table public.hub_case_checklist_versions (
  case_id uuid primary key references public.visa_cases(id),
  version_id uuid not null references public.hub_service_checklist_versions(id)
);
alter table public.hub_service_checklist_versions enable row level security;
alter table public.hub_case_checklist_versions enable row level security;
revoke all on public.hub_service_checklist_versions,public.hub_case_checklist_versions from public,anon,authenticated;
grant select on public.hub_service_checklist_versions to anon,authenticated;
grant select on public.hub_case_checklist_versions to authenticated;
create policy hub_service_checklists_public on public.hub_service_checklist_versions for select to anon,authenticated
  using (state='published' and exists(select 1 from public.hub_services s
    join public.hub_country_visibility c on c.country_code=s.country_code
    where s.id=service_id and s.active and s.public_visible and c.visible));
create policy hub_service_checklists_owner on public.hub_service_checklist_versions for select to authenticated
  using ((select hub_private.is_owner()));
create policy hub_case_checklist_version_read on public.hub_case_checklist_versions for select to authenticated
  using (hub_private.crm_case_access(case_id));
create policy hub_service_checklists_case on public.hub_service_checklist_versions for select to authenticated
  using (exists(select 1 from public.hub_case_checklist_versions pin where pin.version_id=hub_service_checklist_versions.id));

create function hub_private.save_service_checklist(p_service uuid,p_draft uuid,p_items text[],p_source text)
returns uuid language plpgsql security definer set search_path='' as $$
declare new_id uuid;
begin
  if not hub_private.is_owner() then raise exception 'Owner access required' using errcode='42501'; end if;
  if exists(select 1 from unnest(p_items) as t(item) where item is null or length(btrim(item)) not between 1 and 240)
  then raise exception 'Each checklist item must have 1–240 characters' using errcode='22023'; end if;
  perform 1 from public.hub_services where id=p_service for update;
  if not found then raise exception 'Service unavailable' using errcode='22023'; end if;
  if p_draft is null then
    insert into public.hub_service_checklist_versions(service_id,version,items,source_url)
      select p_service,coalesce(max(version),0)+1,p_items,p_source from public.hub_service_checklist_versions where service_id=p_service
      returning id into new_id;
    return new_id;
  end if;
  update public.hub_service_checklist_versions set items=p_items,source_url=p_source,updated_at=now()
    where id=p_draft and service_id=p_service and state='draft' returning id into new_id;
  if not found then raise exception 'Only an existing draft can be edited' using errcode='22023'; end if;
  return new_id;
end $$;
create function hub_private.set_service_checklist(p_version uuid,p_publish boolean)
returns void language plpgsql security definer set search_path='' as $$
declare s uuid;
begin
  if not hub_private.is_owner() then raise exception 'Owner access required' using errcode='42501'; end if;
  select service_id into s from public.hub_service_checklist_versions where id=p_version;
  perform 1 from public.hub_services where id=s for update;
  if not found then raise exception 'Checklist unavailable' using errcode='22023'; end if;
  if p_publish then
    if not exists(select 1 from public.hub_service_checklist_versions where id=p_version and state='draft') then
      raise exception 'Choose a draft version' using errcode='22023';
    end if;
    update public.hub_service_checklist_versions set state='archived' where service_id=s and state='published';
    update public.hub_service_checklist_versions set state='published',updated_at=now() where id=p_version;
  else
    update public.hub_service_checklist_versions set state='archived',updated_at=now() where id=p_version;
  end if;
end $$;
create function hub_private.pin_case_checklist(p_case uuid,p_version uuid)
returns uuid language plpgsql security definer set search_path='' as $$
declare selected uuid; case_country text;
begin
  if not hub_private.crm_case_access(p_case) then raise exception 'Case access required' using errcode='42501'; end if;
  perform 1 from public.visa_cases where id=p_case for update;
  if not hub_private.crm_case_access(p_case) then raise exception 'Case access required' using errcode='42501'; end if;
  select version_id into selected from public.hub_case_checklist_versions where case_id=p_case;
  if found then
    if selected=p_version then return selected; end if;
    raise exception 'This case already has a checklist version' using errcode='22023';
  end if;
  select e.country_code into case_country from public.visa_cases c join public.enquiries e on e.id=c.enquiry_id where c.id=p_case;
  if not exists(select 1 from public.hub_service_checklist_versions v join public.hub_services s on s.id=v.service_id
    where v.id=p_version and v.state='published' and s.country_code=case_country) then
    raise exception 'Choose a published checklist for the case destination' using errcode='22023';
  end if;
  insert into public.hub_case_checklist_versions(case_id,version_id) values(p_case,p_version);
  return p_version;
end $$;

create function public.hub_save_service_checklist(p_service uuid,p_draft uuid,p_items text[],p_source text)
returns uuid language sql set search_path='' as $$select hub_private.save_service_checklist(p_service,p_draft,p_items,p_source)$$;
create function public.hub_set_service_checklist(p_version uuid,p_publish boolean)
returns void language sql set search_path='' as $$select hub_private.set_service_checklist(p_version,p_publish)$$;
create function public.hub_pin_case_checklist(p_case uuid,p_version uuid)
returns uuid language sql set search_path='' as $$select hub_private.pin_case_checklist(p_case,p_version)$$;
revoke all on function hub_private.save_service_checklist(uuid,uuid,text[],text),hub_private.set_service_checklist(uuid,boolean),
  hub_private.pin_case_checklist(uuid,uuid),public.hub_save_service_checklist(uuid,uuid,text[],text),
  public.hub_set_service_checklist(uuid,boolean),public.hub_pin_case_checklist(uuid,uuid) from public,anon,authenticated;
grant execute on function hub_private.save_service_checklist(uuid,uuid,text[],text),hub_private.set_service_checklist(uuid,boolean),
  hub_private.pin_case_checklist(uuid,uuid),public.hub_save_service_checklist(uuid,uuid,text[],text),
  public.hub_set_service_checklist(uuid,boolean),public.hub_pin_case_checklist(uuid,uuid) to authenticated;

-- The user-confirmed offers and country-specific Collegepond partner referrals.
insert into public.hub_country_visibility(country_code,visible) values
  ('CA',true),('US',true),('CN',true),('AE',true),('AU',true),('FI',true),('FR',true),('DE',true),('IE',true)
on conflict do nothing;
insert into public.hub_services(country_code,title,purpose,included,active,public_visible)
select country,title,purpose,'Shiksha Guide can help with application preparation and document guidance for this service.',true,true
from (values
  ('CA','Student visa','Student'),('CA','Visitor visa','Tourist / Visitor'),
  ('CA','Dependent visa','Family / Dependent'),('CA','Open work permit','Work'),
  ('CA','Post-graduation work permit','Work'),('CA','Study permit extension','Student'),
  ('US','B1/B2 visitor visa','Tourist / Visitor'),('US','F-1 student visa','Student'),
  ('CN','Visitor visa','Tourist / Visitor'),('AE','Dubai visitor visa','Tourist / Visitor'),
  ('AU','Student visa','Student'),('FI','Student visa','Student'),('FR','Student visa','Student'),
  ('DE','Student visa','Student'),('IE','Student visa','Student')
) as offer(country,title,purpose) on conflict do nothing;
