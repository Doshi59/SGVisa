-- Scope publication without erasing historical research or changing owner privileges.
alter table public.knowledge add constraint guidance_indian_audience check (
  status <> 'published' or (nationality='IN'
  and source_url !~* '^https://([a-z0-9-]+[.])*travel[.]gc[.]ca([/:?#]|$)'
  and source_url !~* '^https://([a-z0-9-]+[.])*gov[.]uk/foreign-travel-advice'
  and title not ilike 'Canadian travel advisory for %'));
alter table public.hub_application_details
  add column filing_country text references public.destinations(code),
  add column status text check (status in ('Citizen','Student','Worker','Permanent resident','Dependent','Visitor','Other')),
  add column host text check (host in ('No invitation','Child studying abroad','Spouse studying abroad','Spouse or partner','Other family or friend','Organisation')),
  add column permit text check (permit in ('None','US','Canada','UK','Schengen area','Other or multiple')),
  add constraint indian_passport_scope check (passport_country is null or passport_country='IN');

-- Preserve the existing staff-only writer and client summary allowlist.
create or replace function hub_private.save_tracking(p_case uuid,p_version integer,p_details jsonb)
returns integer language plpgsql security definer set search_path='' as $$
declare v integer; recipient uuid;
begin
  if p_details ?| array['password','otp','token','recovery_code','shared_with'] then
    raise exception 'Unsupported application field' using errcode='22023';
  end if;
  v := hub_private.crm_save_application(p_case,p_version,p_details);
  if p_details->'share_tracking' = 'true'::jsonb then
    select c.client_id into recipient from public.visa_cases c join auth.users u on u.id=c.client_id
      where c.id=p_case and c.stage<>'closed' and u.email_confirmed_at is not null and u.deleted_at is null;
    if recipient is null then raise exception 'An open case with a verified applicant is required'; end if;
  end if;
  update public.hub_application_details set
    filing_country=case when p_details ? 'filing_country' then nullif(p_details->>'filing_country','') else filing_country end,
    status=case when p_details ? 'status' then nullif(p_details->>'status','') else status end,
    host=case when p_details ? 'host' then nullif(p_details->>'host','') else host end,
    permit=case when p_details ? 'permit' then nullif(p_details->>'permit','') else permit end,
    tracking_reference=nullif(trim(p_details->>'tracking_reference'),''),
    applicant_login=nullif(trim(p_details->>'applicant_login'),''),
    tracking_channel=nullif(trim(p_details->>'tracking_channel'),''),
    shared_with=recipient
  where case_id=p_case;
  return v;
end $$;
