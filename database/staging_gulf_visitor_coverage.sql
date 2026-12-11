-- Staging only. Keep owner visibility choices and existing offers.
with offers(country_code,title,official_source_url,included) as (values
  ('QA','Qatar visitor visa','https://visitqatar.com/intl-en/plan-your-trip/visas','We can help with the Hayya tourist visa process where a visa is needed. Check your passport, itinerary and any requirement to book through Discover Qatar.'),
  ('SA','Saudi Arabia visitor visa','https://www.visitsaudi.com/en/plan-your-trip/visa-regulations/','We can help review the leisure visa route and supporting documents. Some Indian passport holders qualify based on another visa or residence permit. Check the official eligibility criteria.'),
  ('KW','Kuwait visitor visa','https://kuwaitvisa.moi.gov.kw/tourist-visa-instructions','We can help review the applicable tourist visa route. Online eligibility can depend on residence and profession. Confirm the correct application channel before applying.')
), visible_countries as (
  insert into public.hub_country_visibility(country_code,visible)
  select distinct country_code,true from offers on conflict do nothing
)
insert into public.hub_services(country_code,title,purpose,included,official_source_url,active,public_visible)
select o.country_code,o.title,'Tourist / Visitor',o.included,o.official_source_url,true,true from offers o
where not exists (
  select 1 from public.hub_services s where s.country_code=o.country_code and s.purpose='Tourist / Visitor'
)
on conflict do nothing;
