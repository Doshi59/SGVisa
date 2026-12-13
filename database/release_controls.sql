-- Apply after staging_public_enquiry and crm_service_publication. No catalogue seeds required.
begin;
alter table public.hub_services add column if not exists official_source_url text
  check (length(official_source_url)<=1000 and official_source_url ~ '^https://[A-Za-z0-9.-]+([/?#]|$)');

alter policy hub_services_public_read on public.hub_services using (
  active and public_visible and country_code <> 'AU' and exists (
    select 1 from public.hub_country_visibility c where c.country_code=hub_services.country_code and c.visible));
alter policy hub_service_checklists_public on public.hub_service_checklist_versions using (
  state='published' and updated_at >= now()-interval '90 days' and exists (
    select 1 from public.hub_services s join public.hub_country_visibility c on c.country_code=s.country_code
    where s.id=service_id and s.country_code <> 'AU' and s.active and s.public_visible and c.visible));

-- Keep existing case snapshots readable. Validate only new attachments.
create function hub_private.check_case_version() returns trigger language plpgsql set search_path='' as $$
begin
  perform 1 from public.visa_cases c join public.enquiries e on e.id=c.enquiry_id
    join public.hub_services s on s.country_code=e.country_code and s.purpose=e.purpose
    join public.hub_service_checklist_versions v on v.service_id=s.id
    where c.id=new.case_id and v.id=new.version_id and s.active and s.country_code <> 'AU'
      and v.state='published' and v.updated_at >= now()-interval '90 days'
    for share of v,s,e;
  if not found then raise exception 'Choose a current checklist matching the destination and purpose' using errcode='22023'; end if;
  return new;
end $$;
revoke all on function hub_private.check_case_version() from public,anon,authenticated;
create trigger check_case_version before insert or update on public.hub_case_checklist_versions
  for each row execute function hub_private.check_case_version();

create function hub_private.link_verified_client(p_case uuid,p_confirmed boolean)
returns void language plpgsql security definer set search_path='' as $$
declare address text; matches uuid[];
begin
  if hub_private.is_owner() is not true then raise exception 'Owner access required' using errcode='42501'; end if;
  if p_confirmed is not true then raise exception 'Confirm identity and permission first' using errcode='22023'; end if;
  select lower(btrim(e.email)) into address from public.visa_cases c join public.enquiries e on e.id=c.enquiry_id
    where c.id=p_case and c.client_id is null and c.stage <> 'closed' and e.consent
      and e.public_intake and e.submitted_by is null for update of c,e;
  if not found then raise exception 'An open, unlinked guest case is required' using errcode='22023'; end if;
  select array_agg(id) into matches from auth.users
    where lower(email)=address and email_confirmed_at is not null and deleted_at is null;
  if cardinality(matches) is distinct from 1 then
    raise exception 'Exactly one verified account must match the enquiry email' using errcode='22023';
  end if;
  update public.visa_cases set client_id=matches[1] where id=p_case;
end $$;
create function public.hub_link_verified_client(p_case uuid,p_confirmed boolean)
returns void language sql set search_path='' as $$select hub_private.link_verified_client(p_case,p_confirmed)$$;
revoke all on function hub_private.link_verified_client(uuid,boolean),public.hub_link_verified_client(uuid,boolean) from public,anon,authenticated;
grant execute on function hub_private.link_verified_client(uuid,boolean),public.hub_link_verified_client(uuid,boolean) to authenticated;

-- Return only customer-facing fields for the caller's cases. Never return notes, file paths or staff IDs.
create function hub_private.client_updates() returns table(case_id uuid, checklist jsonb, appointments jsonb)
language sql stable security definer set search_path='' as $$
  select c.id,
    (select jsonb_build_object('version',v.version,'items',v.items,'source_url',v.source_url)
      from public.hub_case_checklist_versions p join public.hub_service_checklist_versions v on v.id=p.version_id
      join public.hub_services s on s.id=v.service_id join public.hub_country_visibility d on d.country_code=s.country_code
      where p.case_id=c.id and v.state='published' and v.updated_at >= now()-interval '90 days'
        and s.active and s.public_visible and d.visible and s.country_code<>'AU'),
    (select jsonb_agg(jsonb_build_object('kind',a.kind,'starts_at',a.starts_at,'ends_at',a.ends_at) order by a.starts_at)
      from public.hub_case_appointments a where a.case_id=c.id and a.state='scheduled' and a.ends_at>now())
  from public.visa_cases c where c.client_id=auth.uid() and c.stage<>'closed' and hub_private.verified_email() is not null
$$;
create function public.hub_client_updates() returns table(case_id uuid,checklist jsonb,appointments jsonb)
language sql stable set search_path='' as $$select * from hub_private.client_updates()$$;
revoke all on function hub_private.client_updates(),public.hub_client_updates() from public,anon,authenticated;
grant execute on function hub_private.client_updates(),public.hub_client_updates() to authenticated;

create function public.hub_release_summary() returns jsonb language plpgsql stable set search_path='' as $$
declare summary jsonb;
begin
  if hub_private.is_owner() is not true then raise exception 'Owner access required' using errcode='42501'; end if;
  with offers as (
    select s.country_code, s.title, case when v.id is null then 'Missing'
      when v.updated_at < now()-interval '90 days' then 'Overdue' else 'Current' end as status
    from public.hub_services s join public.hub_country_visibility d on d.country_code=s.country_code
    left join public.hub_service_checklist_versions v on v.service_id=s.id and v.state='published'
    where d.visible and s.active and s.public_visible and s.country_code<>'AU'
  )
  select jsonb_build_object('total',count(*),'current',count(*) filter(where status='Current'),
    'overdue',count(*) filter(where status='Overdue'),'missing',count(*) filter(where status='Missing'),
    'pending',(select count(*) from public.knowledge where status='review'),
    'recheck',(select count(*) from public.knowledge where status='review' and
      (checked_on is null or checked_on < timezone('Asia/Kolkata',now())::date-30)),
    'gaps',coalesce(jsonb_agg(jsonb_build_object('code',country_code,'title',title,'status',status)
      order by country_code not in ('CA','US'), country_code,title) filter(where status<>'Current'),'[]'::jsonb))
    into summary from offers;
  return summary;
end $$;
revoke all on function public.hub_release_summary() from public,anon,authenticated;
grant execute on function public.hub_release_summary() to authenticated;
commit;
