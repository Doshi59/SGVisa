create function public.hub_import_research(batch jsonb) returns integer
language plpgsql security invoker set search_path = '' as $$
declare added integer;
begin
  if jsonb_typeof(batch) is distinct from 'array' or jsonb_array_length(batch) > 249 then
    raise exception 'Choose a research snapshot of up to 249 destinations';
  end if;
  if current_user = 'authenticated' and not exists (select 1 from public.team_members
    where user_id=auth.uid() and active and role in ('super_admin','researcher')) then
    raise exception 'Research access required' using errcode='42501';
  end if;
  perform pg_advisory_xact_lock(531971820);
  insert into public.knowledge(country_code,module,purpose,title,content,source_url,checked_on,status)
  select distinct r.code,d.module,coalesce(d.purpose,'Tourist / Visitor'),d.title,d.content,d.source_url,
    coalesce(d.checked_on,r.checked_on),'review'
  from jsonb_to_recordset(batch) r(code text,checked_on date,drafts jsonb)
  cross join lateral jsonb_to_recordset(r.drafts) d(module text,purpose text,title text,content text,source_url text,checked_on date)
  where not exists (select 1 from public.knowledge k where k.country_code=r.code and k.module=d.module
    and k.purpose=coalesce(d.purpose,'Tourist / Visitor') and k.nationality='IN' and k.title=d.title
    and k.source_url=d.source_url and k.checked_on=coalesce(d.checked_on,r.checked_on));
  get diagnostics added = row_count;
  return added;
end $$;
revoke all on function public.hub_import_research(jsonb) from public, anon;
grant execute on function public.hub_import_research(jsonb) to authenticated;
