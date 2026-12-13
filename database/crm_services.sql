-- The owner controls which active service records appear on the public Services page.
create table public.hub_services (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(btrim(title)) between 1 and 120),
  country_code text references public.destinations(code),
  purpose text check (length(purpose) <= 100),
  included text not null check (length(btrim(included)) between 1 and 2000),
  excluded text check (length(excluded) <= 2000),
  currency text not null default 'INR' check (currency ~ '^[A-Z]{3}$'),
  consulting_fee numeric(12,2) check (consulting_fee >= 0 and consulting_fee <> 'NaN'::numeric),
  government_fee_note text check (length(government_fee_note) <= 500),
  third_party_fee_note text check (length(third_party_fee_note) <= 500),
  active boolean not null default false,
  public_visible boolean not null default false,
  check (not public_visible or active)
);
create unique index hub_unique_service_title on public.hub_services
  (lower(btrim(title)), coalesce(country_code,''), coalesce(purpose,''));
alter table public.hub_services enable row level security;
revoke all on public.hub_services from public, anon, authenticated;
grant select on public.hub_services to anon, authenticated;
grant insert, update on public.hub_services to authenticated;
create policy hub_services_public_read on public.hub_services for select to anon, authenticated
  using (active and public_visible);
create policy hub_services_owner_read on public.hub_services for select to authenticated
  using ((select hub_private.is_owner()));
create policy hub_services_owner_create on public.hub_services for insert to authenticated
  with check ((select hub_private.is_owner()));
create policy hub_services_owner_update on public.hub_services for update to authenticated
  using ((select hub_private.is_owner())) with check ((select hub_private.is_owner()));
