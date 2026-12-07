-- Apply after crm_operations.sql. Client-visible case stages stay in visa_cases.
create table public.hub_application_details (
  case_id uuid primary key references public.visa_cases(id) on delete restrict,
  passport_country text references public.destinations(code),
  residence_country text references public.destinations(code),
  application_type text check (length(application_type) between 1 and 100),
  official_reference text check (length(official_reference) between 1 and 100),
  expected_travel_on date,
  submitted_on date,
  biometrics_on date,
  interview_on date,
  decision_on date,
  decision_outcome text check (decision_outcome in ('approved','refused','withdrawn')),
  passport_returned_on date,
  readiness text not null default 'assessment' check (readiness in ('assessment','information_required','ready_for_review','reviewed')),
  version integer not null default 1,
  updated_at timestamptz not null default now(),
  check (decision_outcome is null or decision_on is not null),
  check (decision_on is null or submitted_on is null or decision_on >= submitted_on)
);
alter table public.hub_application_details enable row level security;
revoke all on public.hub_application_details from public, anon, authenticated;
grant select on public.hub_application_details to authenticated;
create policy hub_application_details_read on public.hub_application_details for select to authenticated
  using (hub_private.crm_case_access(case_id));

alter table public.hub_case_activity drop constraint hub_case_activity_action_check;
alter table public.hub_case_activity add constraint hub_case_activity_action_check
  check (action in ('opened','stage','assignment','application'));

create function hub_private.crm_save_application(p_case uuid, p_version integer, p_details jsonb)
returns integer language plpgsql security definer set search_path = '' as $$
declare
  v_details public.hub_application_details;
  v_version integer;
begin
  if not hub_private.crm_case_access(p_case) then raise exception 'Case access required' using errcode = '42501'; end if;
  perform 1 from public.visa_cases where id = p_case for update;
  if not hub_private.crm_case_access(p_case) then raise exception 'Case access required' using errcode = '42501'; end if;
  if jsonb_typeof(p_details) is distinct from 'object' then
    raise exception 'Application details must be provided' using errcode = '22023';
  end if;
  select version into v_version from public.hub_application_details where case_id = p_case;
  if coalesce(v_version, 0) is distinct from p_version then
    raise exception 'Another team member updated this application. Reload the case and review the changes.' using errcode = '40001';
  end if;
  select * into v_details from jsonb_populate_record(null::public.hub_application_details, p_details);
  insert into public.hub_application_details as prior (
    case_id,passport_country,residence_country,application_type,official_reference,expected_travel_on,submitted_on,
    biometrics_on,interview_on,decision_on,decision_outcome,passport_returned_on,readiness
  ) values (
    p_case,v_details.passport_country,v_details.residence_country,nullif(btrim(v_details.application_type),''),
    nullif(btrim(v_details.official_reference),''),v_details.expected_travel_on,v_details.submitted_on,
    v_details.biometrics_on,v_details.interview_on,v_details.decision_on,v_details.decision_outcome,
    v_details.passport_returned_on,coalesce(v_details.readiness,'assessment')
  ) on conflict (case_id) do update set passport_country=excluded.passport_country,
    residence_country=excluded.residence_country,application_type=excluded.application_type,
    official_reference=excluded.official_reference,expected_travel_on=excluded.expected_travel_on,
    submitted_on=excluded.submitted_on,biometrics_on=excluded.biometrics_on,interview_on=excluded.interview_on,
    decision_on=excluded.decision_on,decision_outcome=excluded.decision_outcome,
    passport_returned_on=excluded.passport_returned_on,readiness=excluded.readiness,
    version=prior.version + 1,updated_at=now()
  returning version into v_version;
  insert into public.hub_case_activity(case_id,action,actor_id) values (p_case,'application',auth.uid());
  return v_version;
end
$$;
create function public.hub_save_application(p_case uuid, p_version integer, p_details jsonb)
returns integer language sql set search_path = '' as $$
  select hub_private.crm_save_application(p_case, p_version, p_details)
$$;
revoke all on function hub_private.crm_save_application(uuid,integer,jsonb),
  public.hub_save_application(uuid,integer,jsonb) from public, anon, authenticated;
grant execute on function hub_private.crm_save_application(uuid,integer,jsonb),
  public.hub_save_application(uuid,integer,jsonb) to authenticated;
