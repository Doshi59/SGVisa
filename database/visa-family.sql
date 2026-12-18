alter table public.visa_progress add column applicants jsonb;
create function public.save_visa_family(sid uuid,vid uuid,add_items integer[],remove_items integer[],people jsonb) returns public.visa_progress language plpgsql security definer set search_path='' as $$
declare rec public.visa_progress;
begin
 if people is null or jsonb_typeof(people)<>'array' or jsonb_array_length(people) not between 1 and 20 or length(people::text)>6000 then raise exception 'Invalid group'; end if;
 perform public.save_visa_progress(sid,vid,add_items,remove_items);
 update public.visa_progress set applicants=people where owner_id=auth.uid() and service_id=sid returning * into rec;
 return rec;
end $$;
revoke all on function public.save_visa_family(uuid,uuid,integer[],integer[],jsonb) from public,anon;
grant execute on function public.save_visa_family(uuid,uuid,integer[],integer[],jsonb) to authenticated;