alter policy hub_services_public_read on public.hub_services using (
  active and public_visible and (country_code <> 'AU' or purpose='Student') and (purpose is distinct from 'Student' or country_code in ('CA','US','GB','FI','FR','DE','IE','AU','NZ','AE','NL','SG','CH','IT','ES','GR','HU')) and exists (
    select 1 from public.hub_country_visibility c where c.country_code=hub_services.country_code and c.visible));
alter policy hub_service_checklists_public on public.hub_service_checklist_versions using (
  state='published' and updated_at >= now()-interval '90 days' and exists (
    select 1 from public.hub_services s join public.hub_country_visibility c on c.country_code=s.country_code
    where s.id=service_id and (s.country_code <> 'AU' or s.purpose='Student') and s.active and s.public_visible and c.visible));

CREATE OR REPLACE FUNCTION hub_private.check_case_version()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
  perform 1 from public.visa_cases c join public.enquiries e on e.id=c.enquiry_id
    join public.hub_services s on s.country_code=e.country_code and s.purpose=e.purpose
    join public.hub_service_checklist_versions v on v.service_id=s.id
    where c.id=new.case_id and v.id=new.version_id and s.active and (s.country_code <> 'AU' or s.purpose='Student')
      and v.state='published' and v.updated_at >= now()-interval '90 days'
    for share of v,s,e;
  if not found then raise exception 'Choose a current checklist matching the destination and purpose' using errcode='22023'; end if;
  return new;
end $function$
;
CREATE OR REPLACE FUNCTION hub_private.client_updates()
 RETURNS TABLE(case_id uuid, checklist jsonb, appointments jsonb)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select c.id,
    (select jsonb_build_object('version',v.version,'items',v.items,'source_url',v.source_url)
      from public.hub_case_checklist_versions p join public.hub_service_checklist_versions v on v.id=p.version_id
      join public.hub_services s on s.id=v.service_id join public.hub_country_visibility d on d.country_code=s.country_code
      where p.case_id=c.id and v.state='published' and v.updated_at >= now()-interval '90 days'
        and s.active and s.public_visible and d.visible and (s.country_code <> 'AU' or s.purpose='Student')),
    (select jsonb_agg(jsonb_build_object('kind',a.kind,'starts_at',a.starts_at,'ends_at',a.ends_at) order by a.starts_at)
      from public.hub_case_appointments a where a.case_id=c.id and a.state='scheduled' and a.ends_at>now())
  from public.visa_cases c where c.client_id=auth.uid() and c.stage<>'closed' and hub_private.verified_email() is not null
$function$
;
CREATE OR REPLACE FUNCTION public.hub_release_summary()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
declare summary jsonb;
begin
  if hub_private.is_owner() is not true then raise exception 'Owner access required' using errcode='42501'; end if;
  with offers as (
    select s.country_code, s.title, case when v.id is null then 'Missing'
      when v.updated_at < now()-interval '90 days' then 'Overdue' else 'Current' end as status
    from public.hub_services s join public.hub_country_visibility d on d.country_code=s.country_code
    left join public.hub_service_checklist_versions v on v.service_id=s.id and v.state='published'
    where d.visible and s.active and s.public_visible and (s.country_code <> 'AU' or s.purpose='Student')
  )
  select jsonb_build_object('total',count(*),'current',count(*) filter(where status='Current'),
    'overdue',count(*) filter(where status='Overdue'),'missing',count(*) filter(where status='Missing'),
    'pending',(select count(*) from public.knowledge where status='review'),
    'recheck',(select count(*) from public.knowledge where status='review' and
      (checked_on is null or checked_on < timezone('Asia/Kolkata',now())::date-30)),
    'gaps',coalesce(jsonb_agg(jsonb_build_object('code',country_code,'title',title,'status',status)
      order by country_code not in ('CA','US'), country_code,title) filter(where status<>'Current'),'[]'::jsonb))
    into summary from offers;
  return summary;
end $function$
;
-- Keep the prior client operational until the new build is confirmed on the domain.
alter table public.hub_services add constraint hub_legacy_empty check
 (consulting_fee is null and government_fee_note is null and third_party_fee_note is null);
alter table public.hub_case_quotes alter column consultancy set default 0,
 add constraint hub_external_only check (consultancy=0);

create table public.hub_fee_lines (
 id uuid primary key default gen_random_uuid(),
 service_id uuid not null references public.hub_services(id),
 kind text not null check (kind in ('government','biometrics','mandatory','centre','courier','other')),
 amount numeric(13,3) check (amount>=0 and amount<10000000000),
 currency text check (currency ~ '^[A-Z]{3}$'),
 conditions text not null default '' check (length(conditions)<=260 and conditions !~* '(consult(an|ing)|professional fee|shiksha guide|sg fee)'),
 source_url text check (length(source_url)<=1000 and source_url ~ '^https://[a-zA-Z0-9.-]+[.][a-zA-Z]{2,}([/?#]|$)'),
 checked_on date, status text not null default 'draft' check(status in ('draft','verified','archived')),
 public_visible boolean not null default false,
 version integer not null default 1,
 check (not public_visible or status='verified'),
 check (status <> 'verified' or (amount is not null and currency is not null and source_url is not null
    and checked_on is not null and length(trim(conditions))>0))
);
create index hub_fees_service on public.hub_fee_lines(service_id);
alter table public.hub_fee_lines enable row level security;
revoke all on public.hub_fee_lines from public,anon,authenticated;
grant select on public.hub_fee_lines to anon,authenticated;
grant insert(service_id,kind,amount,currency,conditions,source_url,checked_on,status,public_visible),
 update(kind,amount,currency,conditions,source_url,checked_on,status,public_visible)
 on public.hub_fee_lines to authenticated;
create policy fee_read on public.hub_fee_lines for select to anon,authenticated using (
 status='verified' and public_visible and checked_on between (now() at time zone 'Asia/Kolkata')::date-90 and (now() at time zone 'Asia/Kolkata')::date
 and exists(select 1 from public.hub_services s join public.hub_country_visibility c using(country_code)
   where s.id=service_id and (s.country_code <> 'AU' or s.purpose='Student') and s.active and s.public_visible and c.visible));
create policy fee_owner on public.hub_fee_lines for all to authenticated
 using ((select hub_private.is_owner())) with check ((select hub_private.is_owner()));

create table public.hub_fee_history (
 fee_id uuid not null, version integer not null, changed_at timestamptz not null default now(),
 changed_by uuid, snapshot jsonb not null, primary key(fee_id,version)
);
alter table public.hub_fee_history enable row level security;
revoke all on public.hub_fee_history from public,anon,authenticated;
grant select on public.hub_fee_history to authenticated;
create policy fee_history_owner on public.hub_fee_history for select to authenticated using ((select hub_private.is_owner()));
create function hub_private.log_fee() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is not null and not hub_private.is_owner() then raise insufficient_privilege; end if;
 if new.checked_on > (now() at time zone 'Asia/Kolkata')::date then raise exception 'Verification date cannot be in the future'; end if;
 if tg_op='UPDATE' then new.version:=old.version+1; end if;
 insert into public.hub_fee_history(fee_id,version,changed_by,snapshot) values(new.id,new.version,auth.uid(),to_jsonb(new));
 return new;
end $$;
revoke all on function hub_private.log_fee() from public,anon,authenticated;
create trigger log_fee before insert or update on public.hub_fee_lines for each row execute function hub_private.log_fee();

-- Changing a service identity must never transfer evidence to a different route.
create function hub_private.reset_service_evidence() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is not null and not hub_private.is_owner() then raise insufficient_privilege; end if;
 update public.hub_fee_lines set public_visible=false,status='archived' where service_id=new.id and status<>'archived';
 update public.hub_service_checklist_versions set state='archived' where service_id=new.id and state<>'archived';
 return new;
end $$;
revoke all on function hub_private.reset_service_evidence() from public,anon,authenticated;
create trigger reset_service_evidence after update on public.hub_services for each row
 when ((old.title,old.country_code,old.purpose) is distinct from (new.title,new.country_code,new.purpose))
 execute function hub_private.reset_service_evidence();
