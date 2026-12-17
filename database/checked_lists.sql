-- One transaction. Existing owner-only versioning functions retain their checks.
create or replace function public.hub_publish_checked_lists(p_lists jsonb)
returns integer language plpgsql security invoker set search_path='' as $$
declare x record; v_id uuid; published_count integer:=0;
begin
  if hub_private.is_owner() is not true then
    raise exception 'Verified owner required' using errcode='42501';
  end if;
  if jsonb_typeof(p_lists) is distinct from 'array' or jsonb_array_length(p_lists) not between 1 and 60 then
    raise exception 'Select 1 to 60 checklists' using errcode='22023';
  end if;
  for x in select * from jsonb_to_recordset(p_lists)
    as r(id uuid,country_code text,title text,purpose text,items text[],source_url text) order by r.id
  loop
    perform 1 from public.hub_services s join public.hub_country_visibility c on c.country_code=s.country_code
      where s.id=x.id and s.country_code=x.country_code and s.title=x.title and s.purpose=x.purpose
      and s.active and s.public_visible and c.visible and (s.country_code<>'AU' or s.purpose='Student')
      for update of s,c;
    if not found or exists(select 1 from public.hub_service_checklist_versions
      where service_id=x.id and state in ('published','draft')) then
      raise exception 'Catalogue or checklist changed. Reload and review again.' using errcode='22023';
    end if;
    v_id:=public.hub_save_service_checklist(x.id,null,x.items,x.source_url);
    perform public.hub_set_service_checklist(v_id,true);
    published_count:=published_count+1;
  end loop;
  return published_count;
end $$;
revoke all on function public.hub_publish_checked_lists(jsonb) from public,anon,authenticated;
grant execute on function public.hub_publish_checked_lists(jsonb) to authenticated;
notify pgrst,'reload schema';
