create table public.visa_progress (
 owner_id uuid not null references auth.users(id) on delete cascade,
 service_id uuid not null references public.hub_services(id) on delete cascade,
 version_id uuid not null,
 checked integer[] not null default '{}',
 saved_at timestamptz not null default now(),
 primary key(owner_id,service_id));
alter table public.visa_progress enable row level security;
revoke all on public.visa_progress from public,anon,authenticated;
grant select on public.visa_progress to authenticated;
create policy own_progress on public.visa_progress for select to authenticated using(owner_id=(select auth.uid()));
create function public.save_visa_progress(sid uuid,vid uuid,add_items integer[],remove_items integer[]) returns public.visa_progress
language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); n int; rec public.visa_progress;
begin
 if uid is null then raise exception 'Login required'; end if;
 select cardinality(v.items) into n from public.hub_service_checklist_versions v join public.hub_services s on s.id=v.service_id where v.id=vid and s.id=sid and s.active and s.public_visible and v.state='published';
 if n is null or cardinality(add_items)>n or cardinality(remove_items)>n or exists(select 1 from unnest(add_items||remove_items) i where i is null or i<0 or i>=n) then raise exception 'Refresh this checklist'; end if;
 insert into public.visa_progress(owner_id,service_id,version_id) values(uid,sid,vid) on conflict do nothing;
 update public.visa_progress p set checked=array(select distinct i from unnest((case when p.version_id=vid then p.checked else '{}'::int[] end)||add_items) i where not(i=any(coalesce(remove_items,'{}'))) order by i),version_id=vid,saved_at=now() where p.owner_id=uid and p.service_id=sid returning * into rec;
 return rec;
end $$;
revoke all on function public.save_visa_progress(uuid,uuid,integer[],integer[]) from public,anon;
grant execute on function public.save_visa_progress(uuid,uuid,integer[],integer[]) to authenticated;
create table public.visa_mail_receipts(owner_id uuid references auth.users(id) on delete cascade, event_key text not null, sent_at timestamptz not null default now(),primary key(owner_id,event_key));
alter table public.visa_mail_receipts enable row level security;
revoke all on public.visa_mail_receipts from public,anon,authenticated;
grant select,insert,delete on public.visa_mail_receipts to service_role;