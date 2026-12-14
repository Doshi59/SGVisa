-- Apply after release_controls. No existing record is shared automatically.
alter table public.hub_application_details
  add column tracking_reference text check(length(tracking_reference) between 1 and 100),
  add column applicant_login text check(length(applicant_login) between 1 and 160),
  add column tracking_channel text check(tracking_channel in ('portal','centre','consulate','sponsor','permit','manual')),
  add column shared_with uuid references auth.users(id) on delete set null;

-- Preserve the staff access, row lock, optimistic version check and activity log.
create function hub_private.save_tracking(p_case uuid,p_version integer,p_details jsonb)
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
    tracking_reference=nullif(trim(p_details->>'tracking_reference'),''),
    applicant_login=nullif(trim(p_details->>'applicant_login'),''),
    tracking_channel=nullif(trim(p_details->>'tracking_channel'),''),
    shared_with=recipient
  where case_id=p_case;
  return v;
end $$;
revoke all on function hub_private.save_tracking(uuid,integer,jsonb) from public,anon,authenticated;
grant execute on function hub_private.save_tracking(uuid,integer,jsonb) to authenticated;

create or replace function public.hub_save_application(p_case uuid,p_version integer,p_details jsonb)
returns integer language sql set search_path='' as $$
  select hub_private.save_tracking(p_case,p_version,p_details)
$$;

create function hub_private.client_tracking() returns table(case_id uuid, details jsonb)
language sql stable security definer set search_path='' as $$
  select c.id,jsonb_strip_nulls(jsonb_build_object(
    'destination',d.name,'application_type',a.application_type,
    'submitted_on',a.submitted_on,'official_reference',a.official_reference,
    'tracking_reference',a.tracking_reference,'tracking_channel',a.tracking_channel,
    'applicant_login',a.applicant_login,'biometrics_on',a.biometrics_on,
    'interview_on',a.interview_on,'decision_on',a.decision_on,
    'decision_outcome',a.decision_outcome,'passport_returned_on',a.passport_returned_on,
    'updated_at',a.updated_at))
  from public.visa_cases c join public.hub_application_details a on a.case_id=c.id
  left join public.enquiries q on q.id=c.enquiry_id left join public.destinations d on d.code=q.country_code
  where c.client_id=auth.uid() and a.shared_with=auth.uid() and c.stage<>'closed'
    and hub_private.verified_email() is not null
$$;
create function public.hub_client_tracking() returns table(case_id uuid,details jsonb)
language sql stable set search_path='' as $$ select * from hub_private.client_tracking() $$;
revoke all on function public.hub_client_tracking(),hub_private.client_tracking() from public,anon,authenticated;
grant execute on function public.hub_client_tracking(),hub_private.client_tracking() to authenticated;
