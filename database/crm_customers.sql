-- Customer and family records are private and are never linked by an email text match.
create table public.hub_families (
  id uuid primary key default gen_random_uuid(),
  label text not null check (length(btrim(label)) between 1 and 120),
  created_at timestamptz not null default now()
);
create table public.hub_customers (
  id uuid primary key default gen_random_uuid(),
  family_id uuid references public.hub_families(id) on delete restrict,
  family_role text check (family_role in ('primary','spouse','dependent','other')),
  full_name text not null check (length(btrim(full_name)) between 1 and 150),
  email text check (email is null or (length(email) <= 254 and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$')),
  phone text check (phone is null or (length(phone) between 5 and 40 and phone ~ '^[0-9+(). -]+$')),
  citizenship text references public.destinations(code),
  residence text references public.destinations(code),
  created_at timestamptz not null default now(),
  check ((family_id is null) = (family_role is null))
);
create index hub_customer_family on public.hub_customers(family_id);
create unique index hub_customer_email_name on public.hub_customers(lower(email),lower(btrim(full_name))) where email is not null;

create table public.hub_case_applicants (
  case_id uuid primary key references public.visa_cases(id) on delete restrict,
  customer_id uuid not null references public.hub_customers(id) on delete restrict
);
create index hub_customer_cases on public.hub_case_applicants(customer_id);

alter table public.hub_families enable row level security;
alter table public.hub_customers enable row level security;
alter table public.hub_case_applicants enable row level security;
revoke all on public.hub_families, public.hub_customers, public.hub_case_applicants from public, anon, authenticated;
grant select on public.hub_families, public.hub_customers, public.hub_case_applicants to authenticated;
grant insert (label) on public.hub_families to authenticated;
grant insert (family_id,family_role,full_name,email,phone,citizenship,residence) on public.hub_customers to authenticated;
grant update (family_id,family_role,full_name,email,phone,citizenship,residence) on public.hub_customers to authenticated;
grant insert (case_id,customer_id), update (customer_id), delete on public.hub_case_applicants to authenticated;

create policy hub_families_owner_read on public.hub_families for select to authenticated using ((select hub_private.is_owner()));
create policy hub_families_owner_create on public.hub_families for insert to authenticated with check ((select hub_private.is_owner()));
create policy hub_customers_read on public.hub_customers for select to authenticated using (
  (select hub_private.is_owner()) or exists (
    select 1 from public.hub_case_applicants a
    where a.customer_id = hub_customers.id and hub_private.crm_case_access(a.case_id)
  )
);
create policy hub_customers_create on public.hub_customers for insert to authenticated with check ((select hub_private.is_owner()));
create policy hub_customers_update on public.hub_customers for update to authenticated
  using ((select hub_private.is_owner())) with check ((select hub_private.is_owner()));
create policy hub_case_applicants_read on public.hub_case_applicants for select to authenticated
  using (hub_private.crm_case_access(case_id));
create policy hub_case_applicants_create on public.hub_case_applicants for insert to authenticated with check ((select hub_private.is_owner()));
create policy hub_case_applicants_update on public.hub_case_applicants for update to authenticated
  using ((select hub_private.is_owner())) with check ((select hub_private.is_owner()));
create policy hub_case_applicants_unlink on public.hub_case_applicants for delete to authenticated using ((select hub_private.is_owner()));

alter table public.hub_case_activity drop constraint hub_case_activity_action_check;
alter table public.hub_case_activity add constraint hub_case_activity_action_check
  check (action in ('opened','stage','assignment','application','checklist','applicant'));

create function hub_private.crm_record_applicant_link() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    insert into public.hub_case_activity(case_id,action,actor_id) values (old.case_id,'applicant',auth.uid());
    return old;
  end if;
  if tg_op = 'INSERT' or old.customer_id is distinct from new.customer_id then
    insert into public.hub_case_activity(case_id,action,actor_id) values (new.case_id,'applicant',auth.uid());
  end if;
  return new;
end
$$;
create trigger hub_record_applicant_link after insert or update or delete on public.hub_case_applicants
  for each row execute function hub_private.crm_record_applicant_link();
revoke all on function hub_private.crm_record_applicant_link() from public, anon, authenticated;

create function public.hub_link_applicant(p_case uuid, p_customer uuid) returns void
language plpgsql set search_path = '' as $$
begin
  if not hub_private.is_owner() then raise exception 'Owner access required' using errcode = '42501'; end if;
  if p_customer is null then
    delete from public.hub_case_applicants where case_id = p_case;
  else
    insert into public.hub_case_applicants(case_id,customer_id) values(p_case,p_customer)
      on conflict(case_id) do update set customer_id=excluded.customer_id;
  end if;
end
$$;
revoke all on function public.hub_link_applicant(uuid,uuid) from public, anon, authenticated;
grant execute on function public.hub_link_applicant(uuid,uuid) to authenticated;
