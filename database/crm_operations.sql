-- Apply after hub_workflows.sql. Operational records are private to the owner and assigned staff.
create function hub_private.crm_case_access(p_case uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.visa_cases c
    where c.id = p_case and (
      (select hub_private.is_owner()) or (
        c.assigned_to = (select auth.uid()) and exists (
          select 1 from public.team_members t
          where t.user_id = (select auth.uid()) and t.role = 'staff' and t.active
        )
      )
    )
  )
$$;
revoke all on function hub_private.crm_case_access(uuid) from public, anon, authenticated;
grant execute on function hub_private.crm_case_access(uuid) to authenticated;

create table public.hub_case_tasks (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.visa_cases(id) on delete restrict,
  title text not null check (length(btrim(title)) between 1 and 160),
  due_on date not null,
  created_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  completed_by uuid references auth.users(id),
  check ((completed_at is null) = (completed_by is null))
);
create index hub_case_tasks_case_due on public.hub_case_tasks(case_id, due_on, id);
create index hub_case_open_tasks_due on public.hub_case_tasks(due_on, id) where completed_at is null;

create table public.hub_case_notes (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.visa_cases(id) on delete restrict,
  body text not null check (length(btrim(body)) between 1 and 2000),
  created_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now()
);
create index hub_case_notes_recent on public.hub_case_notes(case_id, created_at desc, id);

create table public.hub_case_activity (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.visa_cases(id) on delete restrict,
  action text not null check (action in ('opened', 'stage', 'assignment')),
  from_stage text,
  to_stage text,
  actor_id uuid references auth.users(id),
  created_at timestamptz not null default now()
);
create index hub_case_activity_recent on public.hub_case_activity(case_id, created_at desc, id);
create index hub_case_activity_period on public.hub_case_activity(created_at) where action = 'stage';

alter table public.hub_case_tasks enable row level security;
alter table public.hub_case_notes enable row level security;
alter table public.hub_case_activity enable row level security;
revoke all on public.hub_case_tasks, public.hub_case_notes, public.hub_case_activity from public, anon, authenticated;
grant select on public.hub_case_tasks, public.hub_case_notes, public.hub_case_activity to authenticated;
grant insert (case_id, title, due_on) on public.hub_case_tasks to authenticated;
grant insert (case_id, body) on public.hub_case_notes to authenticated;
grant update (completed_at) on public.hub_case_tasks to authenticated;

create policy hub_tasks_read on public.hub_case_tasks for select to authenticated
  using (hub_private.crm_case_access(case_id));
create policy hub_tasks_create on public.hub_case_tasks for insert to authenticated
  with check (created_by = (select auth.uid()) and hub_private.crm_case_access(case_id));
create policy hub_tasks_complete on public.hub_case_tasks for update to authenticated
  using (hub_private.crm_case_access(case_id) and completed_at is null)
  with check (hub_private.crm_case_access(case_id) and completed_by = (select auth.uid()));
create policy hub_notes_read on public.hub_case_notes for select to authenticated
  using (hub_private.crm_case_access(case_id));
create policy hub_notes_create on public.hub_case_notes for insert to authenticated
  with check (created_by = (select auth.uid()) and hub_private.crm_case_access(case_id));
create policy hub_activity_read on public.hub_case_activity for select to authenticated
  using (hub_private.crm_case_access(case_id));

create function hub_private.crm_complete_task() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.completed_at := now();
  new.completed_by := auth.uid();
  return new;
end
$$;
revoke all on function hub_private.crm_complete_task() from public, anon, authenticated;
create trigger hub_complete_task before update of completed_at on public.hub_case_tasks
  for each row execute function hub_private.crm_complete_task();

create function hub_private.crm_record_activity() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    insert into public.hub_case_activity(case_id, action, to_stage, actor_id)
      values (new.id, 'opened', new.stage, auth.uid());
    return new;
  end if;
  if old.stage is distinct from new.stage then
    insert into public.hub_case_activity(case_id, action, from_stage, to_stage, actor_id)
      values (new.id, 'stage', old.stage, new.stage, auth.uid());
  end if;
  if old.assigned_to is distinct from new.assigned_to then
    insert into public.hub_case_activity(case_id, action, actor_id)
      values (new.id, 'assignment', auth.uid());
  end if;
  return new;
end
$$;
revoke all on function hub_private.crm_record_activity() from public, anon, authenticated;
create trigger hub_record_case_activity after insert or update of stage, assigned_to on public.visa_cases
  for each row execute function hub_private.crm_record_activity();

-- Staff may progress the enquiries already in their queue. Assignment and
-- conversion remain owner-controlled, and conversion stays atomic through hub_open_case.
create policy hub_staff_enquiry_update on public.enquiries for update to authenticated
  using (assigned_to = (select auth.uid()) and status <> 'converted' and exists (
    select 1 from public.team_members t
    where t.user_id = (select auth.uid()) and t.role = 'staff' and t.active
  ))
  with check (assigned_to = (select auth.uid()) and status in ('new', 'contacted', 'closed') and exists (
    select 1 from public.team_members t
    where t.user_id = (select auth.uid()) and t.role = 'staff' and t.active
  ));

-- Manual enquiries use the existing intake queue without granting generic inserts.
alter table public.enquiries add column source text not null default 'website'
  check (source in ('website','phone','whatsapp','email','referral','walk_in','other'));

create function hub_private.crm_log_enquiry(p_name text, p_email text, p_country text,
  p_purpose text, p_message text, p_source text, p_consent boolean) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if not hub_private.is_owner() then raise exception 'Owner access required' using errcode = '42501'; end if;
  if p_consent is distinct from true or length(btrim(coalesce(p_name, ''))) not between 1 and 150
     or length(coalesce(p_email, '')) > 254 or coalesce(p_email, '') !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
     or length(coalesce(p_purpose, '')) > 100 or length(coalesce(p_message, '')) > 3000
     or p_source is null or p_source not in ('phone','whatsapp','email','referral','walk_in','other')
  then raise exception 'Check the enquiry details and contact consent' using errcode = '22023'; end if;
  insert into public.enquiries(name,email,country_code,purpose,message,source,consent)
    values (btrim(p_name),lower(p_email),nullif(p_country,''),nullif(btrim(p_purpose),''),
      nullif(btrim(p_message),''),p_source,true) returning id into v_id;
  return v_id;
end
$$;
create function public.hub_log_enquiry(p_name text, p_email text, p_country text,
  p_purpose text, p_message text, p_source text, p_consent boolean) returns uuid
language sql set search_path = '' as $$
  select hub_private.crm_log_enquiry(p_name,p_email,p_country,p_purpose,p_message,p_source,p_consent)
$$;
revoke all on function hub_private.crm_log_enquiry(text,text,text,text,text,text,boolean),
  public.hub_log_enquiry(text,text,text,text,text,text,boolean) from public, anon, authenticated;
grant execute on function hub_private.crm_log_enquiry(text,text,text,text,text,text,boolean),
  public.hub_log_enquiry(text,text,text,text,text,text,boolean) to authenticated;
