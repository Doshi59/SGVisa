create table public.hub_workflow_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 1 and 120),
  version text not null check (length(btrim(version)) between 1 and 40),
  steps text[] not null check (cardinality(steps) between 1 and 16),
  active boolean not null default true,
  unique(name,version)
);
create table public.hub_case_workflow_steps (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.visa_cases(id) on delete restrict,
  template_id uuid not null references public.hub_workflow_templates(id) on delete restrict,
  position integer not null check(position between 1 and 16),
  title text not null check(length(btrim(title)) between 1 and 160),
  status text not null default 'pending' check(status in ('pending','in_progress','done','skipped')),
  unique(case_id,position)
);
alter table public.hub_workflow_templates enable row level security;
alter table public.hub_case_workflow_steps enable row level security;
revoke all on public.hub_workflow_templates,public.hub_case_workflow_steps from public,anon,authenticated;
grant select on public.hub_workflow_templates,public.hub_case_workflow_steps to authenticated;
grant insert (name,version,steps) on public.hub_workflow_templates to authenticated;
grant update (active) on public.hub_workflow_templates to authenticated;
grant update (status) on public.hub_case_workflow_steps to authenticated;
create policy hub_workflow_templates_read on public.hub_workflow_templates for select to authenticated
  using ((select hub_private.is_owner()));
create policy hub_workflow_templates_create on public.hub_workflow_templates for insert to authenticated
  with check ((select hub_private.is_owner()));
create policy hub_workflow_templates_archive on public.hub_workflow_templates for update to authenticated
  using ((select hub_private.is_owner())) with check ((select hub_private.is_owner()));
create policy hub_workflow_steps_read on public.hub_case_workflow_steps for select to authenticated
  using (hub_private.crm_case_access(case_id));
create policy hub_workflow_steps_update on public.hub_case_workflow_steps for update to authenticated
  using (hub_private.crm_case_access(case_id)) with check (hub_private.crm_case_access(case_id));

create function hub_private.crm_validate_template() returns trigger
language plpgsql set search_path = '' as $$
begin
  if exists (select 1 from unnest(new.steps) as step where step is null or length(btrim(step)) not between 1 and 160) then
    raise exception 'Each workflow step must contain 1 to 160 characters' using errcode='22023';
  end if;
  return new;
end
$$;
create trigger hub_workflow_validate before insert on public.hub_workflow_templates
  for each row execute function hub_private.crm_validate_template();
revoke all on function hub_private.crm_validate_template() from public,anon,authenticated;

create function hub_private.crm_apply_workflow(p_case uuid,p_template uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_template public.hub_workflow_templates;
begin
  if not hub_private.is_owner() then raise exception 'Owner access required' using errcode='42501'; end if;
  perform 1 from public.visa_cases where id=p_case for update;
  if not found then raise exception 'Case unavailable' using errcode='22023'; end if;
  if exists(select 1 from public.hub_case_workflow_steps where case_id=p_case) then
    if exists(select 1 from public.hub_case_workflow_steps where case_id=p_case and template_id=p_template) then return; end if;
    raise exception 'The case already has a workflow' using errcode='22023';
  end if;
  select * into v_template from public.hub_workflow_templates where id=p_template and active for share;
  if not found then raise exception 'Choose an active workflow template' using errcode='22023'; end if;
  insert into public.hub_case_workflow_steps(case_id,template_id,position,title)
    select p_case,p_template,ordinality,step from unnest(v_template.steps) with ordinality as x(step,ordinality);
end
$$;
create function public.hub_apply_case_workflow(p_case uuid,p_template uuid) returns void
language sql set search_path = '' as $$ select hub_private.crm_apply_workflow(p_case,p_template) $$;
revoke all on function hub_private.crm_apply_workflow(uuid,uuid),public.hub_apply_case_workflow(uuid,uuid) from public,anon,authenticated;
grant execute on function hub_private.crm_apply_workflow(uuid,uuid),public.hub_apply_case_workflow(uuid,uuid) to authenticated;
