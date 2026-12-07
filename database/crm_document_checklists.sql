-- Apply after crm_applications.sql. This checklist stores review metadata, not document files.
create table public.hub_document_checklist (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.visa_cases(id) on delete restrict,
  title text not null check (length(btrim(title)) between 1 and 160),
  requirement text not null check (requirement in ('mandatory','optional','conditional')),
  source_url text not null check (length(source_url) <= 2048 and source_url ~ '^https://[A-Za-z0-9.-]+([/?#]|$)'),
  source_checked_on date not null,
  source_version text not null check (length(btrim(source_version)) between 1 and 80),
  status text not null default 'pending'
    check (status in ('pending','received','under_review','correction_required','verified','expired','not_applicable')),
  created_at timestamptz not null default now(),
  created_by uuid not null default auth.uid() references auth.users(id),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id)
);
create unique index hub_document_checklist_title on public.hub_document_checklist(case_id, lower(btrim(title)));
alter table public.hub_document_checklist enable row level security;
revoke all on public.hub_document_checklist from public, anon, authenticated;
grant select on public.hub_document_checklist to authenticated;
grant insert (case_id,title,requirement,source_url,source_checked_on,source_version)
  on public.hub_document_checklist to authenticated;
grant update (status) on public.hub_document_checklist to authenticated;

create policy hub_document_checklist_read on public.hub_document_checklist for select to authenticated
  using (hub_private.crm_case_access(case_id));
create policy hub_document_checklist_create on public.hub_document_checklist for insert to authenticated
  with check (created_by = (select auth.uid()) and hub_private.crm_case_access(case_id)
    and source_checked_on <= (now() at time zone 'Asia/Kolkata')::date);
create policy hub_document_checklist_update on public.hub_document_checklist for update to authenticated
  using (hub_private.crm_case_access(case_id)) with check (hub_private.crm_case_access(case_id));

alter table public.hub_case_activity drop constraint hub_case_activity_action_check;
alter table public.hub_case_activity add constraint hub_case_activity_action_check
  check (action in ('opened','stage','assignment','application','checklist'));

create function hub_private.crm_document_review_metadata() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.status is distinct from new.status then
    new.reviewed_at := now();
    new.reviewed_by := auth.uid();
  end if;
  return new;
end
$$;
create trigger hub_document_review_metadata before update of status on public.hub_document_checklist
  for each row execute function hub_private.crm_document_review_metadata();

create function hub_private.crm_record_document_review() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' or old.status is distinct from new.status then
    insert into public.hub_case_activity(case_id,action,actor_id)
      values (new.case_id,'checklist',auth.uid());
  end if;
  return new;
end
$$;
create trigger hub_record_document_review after insert or update of status on public.hub_document_checklist
  for each row execute function hub_private.crm_record_document_review();
revoke all on function hub_private.crm_document_review_metadata(),
  hub_private.crm_record_document_review() from public, anon, authenticated;
