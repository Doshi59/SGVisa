-- Disposable database only
begin;
select set_config('review.owner',(select id::text from auth.users where email='chirag@shikshaguide.in'),true);
insert into public.hub_country_visibility(country_code,visible) values('CL',true)
  on conflict(country_code) do update set visible=true;
insert into public.hub_services(id,title,country_code,purpose,included,active,public_visible)
select ('b1000000-0000-4000-8100-00000000000'||i)::uuid,'Sample '||i,'CL','Tourist / Visitor','QA',true,i<>3
from generate_series(1,4) i;
select set_config('review.batch',(select jsonb_agg(jsonb_build_object('id',id,'country_code',country_code,
  'title',title,'purpose',purpose,'items',array['Check scope'],'source_url','https://example.test') order by id)::text
  from public.hub_services where country_code='CL' and title like 'Sample %'),true);
set local role authenticated;
select set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);
do $$begin
  if has_function_privilege('anon','public.hub_publish_checked_lists(jsonb)','execute') then raise exception 'Anonymous execution'; end if;
  begin perform public.hub_publish_checked_lists(current_setting('review.batch')::jsonb);
    raise exception 'Non-owner allowed'; exception when insufficient_privilege then null; end;
end$$;
select set_config('request.jwt.claim.sub',current_setting('review.owner'),true);
select public.hub_claim_access();
do $$declare b jsonb:=current_setting('review.batch')::jsonb; pair jsonb:=jsonb_build_array(b->0,b->1);
begin
  begin perform public.hub_publish_checked_lists(b); raise exception 'Hidden accepted';
    exception when invalid_parameter_value then null; end;
  if exists(select from public.hub_service_checklist_versions where service_id=(b->0->>'id')::uuid) then raise exception 'Partial save'; end if;
  if public.hub_publish_checked_lists(pair)<>2 then raise exception 'Wrong count'; end if;
  begin perform public.hub_publish_checked_lists(pair); raise exception 'Overwrite';
    exception when invalid_parameter_value then null; end;
  perform public.hub_save_service_checklist((b->3->>'id')::uuid,null,array['Existing draft'],'https://example.test');
  begin perform public.hub_publish_checked_lists(jsonb_build_array(b->3)); raise exception 'Draft ignored';
    exception when invalid_parameter_value then null; end;
end$$;
set local role anon;
do $$begin
  if (select count(*) from public.hub_service_checklist_versions where service_id::text like 'b1000000-0000-4000-8100-00000000000%')<>2 then raise exception 'Public count'; end if;
end$$;
rollback;
