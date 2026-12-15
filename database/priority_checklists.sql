-- Use psql -1 -v ON_ERROR_STOP=1 -v priority_json="$(cat src/priority-checklists.json)" -f database/priority_checklists.sql No edits to application cases, fees, RLS or grants.
create temp table sg_phase_one(code text primary key,title text,src text,items text[],add_entry boolean) on commit drop;
insert into sg_phase_one select key,value->>'title',value->>'url',array(select jsonb_array_elements_text(value->'items')),coalesce((value->>'add')::boolean,false)
from jsonb_each(:'priority_json'::jsonb) where key<>'AU';
do $check$ begin
if (select count(*) from sg_phase_one)<>56 or exists(select from sg_phase_one p,unnest(p.items) i where length(i) not between 1 and 240 or p.src not like 'https://%') then raise exception 'Invalid batch';end if;
if exists(select from sg_phase_one p join hub_services s on s.country_code=p.code where p.add_entry and s.title<>p.title and not exists(select from hub_country_visibility c where c.country_code=p.code)) then raise exception 'Unexpected hidden service';end if;
end $check$;
insert into public.hub_country_visibility(country_code,visible) select code,true from sg_phase_one where add_entry on conflict do nothing;
insert into public.hub_services(country_code,title,purpose,included,official_source_url,active,public_visible)
select code,title,'Tourist / Visitor','Entry document checklist and travel preparation for Indian passport holders. Check the applicable conditions with the destination authority.',src,true,true from sg_phase_one where add_entry on conflict do nothing;
create temp table sg_publish on commit drop as
select s.id,p.code,p.src,case when p.title='Schengen visitor visa' then p.items||v.items[2:11] else p.items end as items,v.id oldid
from sg_phase_one p join public.hub_services s on (s.country_code=case when p.code='CX' then 'CA' else p.code end and s.title=p.title and s.purpose=case when p.code='CX' then 'Student' else 'Tourist / Visitor' end)
left join public.hub_service_checklist_versions v on v.service_id=s.id and v.state='published'
where s.active and s.public_visible and ((v.id is null and p.title<>'Schengen visitor visa') or (p.title='Schengen visitor visa' and v.version=1 and v.items[1] like 'Common short-stay checklist only.%' and cardinality(v.items)=11 and v.source_url='https://home-affairs.ec.europa.eu/policies/schengen/schengen-visas/applying-schengen-visa_en'));
update public.hub_service_checklist_versions set state='archived' where id in (select oldid from sg_publish);
insert into public.hub_service_checklist_versions(service_id,version,items,source_url,state)
select id,1+coalesce((select max(version) from public.hub_service_checklist_versions where service_id=p.id),0),items,src,'published' from sg_publish p;
set local role anon;
select count(distinct country_code) filter(where purpose='Tourist / Visitor') as public_visitors,count(distinct country_code) filter(where purpose='Student') as study_destinations,count(*) filter(where purpose='Student') as study_routes, count(*) filter(where title='Schengen visitor visa' and version>1) as supplemented
from public.hub_services s join public.hub_service_checklist_versions v on v.service_id=s.id where (purpose='Tourist / Visitor' and country_code=any(string_to_array('AE TH SG MY VN ID JP LK MV NP SA QA OM KW GB FR CH DE IT US CA AU NZ MU CN KR BT TR AZ GE KZ UZ KH PH BH JO AM LA ES NL AT GR PT CZ HU NO SE DK IE RU ZA EG KE SC TZ MA MX BR AR FJ',' '))) or purpose='Student';
