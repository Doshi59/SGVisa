create table public.hub_staff_records (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references auth.users(id) on delete restrict,
  kind text not null check(kind in ('attendance','leave','training','reimbursement')),
  starts_on date not null,
  ends_on date not null,
  status text not null default 'recorded' check(status in ('recorded','approved','declined','cancelled')),
  note text check(length(note) <= 1000),
  created_at timestamptz not null default now(),
  check(ends_on>=starts_on)
);
create index hub_staff_records_recent on public.hub_staff_records(member_id,starts_on desc);
alter table public.hub_staff_records enable row level security;
revoke all on public.hub_staff_records from public,anon,authenticated;
grant select on public.hub_staff_records to authenticated;
grant insert(member_id,kind,starts_on,ends_on,note) on public.hub_staff_records to authenticated;
grant update(status) on public.hub_staff_records to authenticated;
create policy hub_staff_records_read on public.hub_staff_records for select to authenticated using ((select hub_private.is_owner()));
create policy hub_staff_records_create on public.hub_staff_records for insert to authenticated with check (
  (select hub_private.is_owner()) and exists(select 1 from public.team_members m where m.user_id = member_id)
);
create policy hub_staff_records_update on public.hub_staff_records for update to authenticated
  using ((select hub_private.is_owner())) with check ((select hub_private.is_owner()));
