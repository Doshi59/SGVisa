create extension if not exists btree_gist with schema extensions;
set local search_path = public, extensions;

create table public.hub_case_appointments (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.visa_cases(id) on delete restrict,
  kind text not null check (kind in ('consultation','documents','biometrics','interview','medical','submission','passport','follow_up')),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  source text not null check (source in ('team','external')),
  state text not null default 'scheduled' check (state in ('scheduled','completed','cancelled')),
  created_by uuid not null default auth.uid() references auth.users(id),
  check (ends_at > starts_at and ends_at <= starts_at + interval '1 day'),
  exclude using gist (case_id with =, tstzrange(starts_at,ends_at,'[)') with &&) where (state='scheduled')
);
create index hub_case_appointments_case on public.hub_case_appointments(case_id, starts_at);

create table public.hub_case_contact_log (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.visa_cases(id) on delete restrict,
  channel text not null check (channel in ('phone','email','whatsapp','meeting','portal','other')),
  direction text not null check (direction in ('incoming','outgoing')),
  summary text not null check (length(btrim(summary)) between 1 and 2000),
  occurred_at timestamptz not null,
  created_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now()
);
create index hub_case_contact_log_case on public.hub_case_contact_log(case_id, occurred_at desc);
alter table public.hub_case_appointments enable row level security;
alter table public.hub_case_contact_log enable row level security;
revoke all on public.hub_case_appointments, public.hub_case_contact_log from public, anon, authenticated;
grant select on public.hub_case_appointments, public.hub_case_contact_log to authenticated;
grant insert (case_id,kind,starts_at,ends_at,source) on public.hub_case_appointments to authenticated;
grant insert (case_id,channel,direction,summary,occurred_at) on public.hub_case_contact_log to authenticated;
grant update (starts_at,ends_at,state) on public.hub_case_appointments to authenticated;

create policy hub_case_appointments_read on public.hub_case_appointments for select to authenticated
  using (hub_private.crm_case_access(case_id));
create policy hub_case_appointments_create on public.hub_case_appointments for insert to authenticated
  with check (created_by = (select auth.uid()) and hub_private.crm_case_access(case_id));
create policy hub_case_appointments_change on public.hub_case_appointments for update to authenticated
  using (hub_private.crm_case_access(case_id) and state='scheduled')
  with check (hub_private.crm_case_access(case_id));
create policy hub_case_contact_read on public.hub_case_contact_log for select to authenticated
  using (hub_private.crm_case_access(case_id));
create policy hub_case_contact_create on public.hub_case_contact_log for insert to authenticated
  with check (created_by = (select auth.uid()) and hub_private.crm_case_access(case_id) and occurred_at <= now());
