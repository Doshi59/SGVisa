-- Preserve existing records and enforce a column allowlist for both browser roles.
revoke select on public.hub_services from anon,authenticated;
grant select(id,title,country_code,purpose,included,excluded,official_source_url,active,public_visible,currency)
 on public.hub_services to anon,authenticated;
insert into public.hub_fee_lines(service_id,kind,amount,currency,conditions,source_url,checked_on,status,public_visible)
select s.id,f.kind,f.amount,case when f.code='AE' then 'AED' else 'EUR' end,f.conditions,f.url,date '2026-12-15','verified',true
from (values
('AE','government',200,'Dubai student residence issuance only. Annual increments apply for residence beyond two years. Confirm entry, medical, ID and sponsor charges separately.','https://gdrfad.gov.ae/en/services/f52024e0-b812-11ed-5210-4cd98f768936'),
('AE','mandatory',10,'Dubai Knowledge Dirham for this residence service.','https://gdrfad.gov.ae/en/services/f52024e0-b812-11ed-5210-4cd98f768936'),
('AE','mandatory',10,'Dubai Innovation Dirham for this residence service.','https://gdrfad.gov.ae/en/services/f52024e0-b812-11ed-5210-4cd98f768936'),
('AE','other',500,'Dubai in-country charge where applicable.','https://gdrfad.gov.ae/en/services/f52024e0-b812-11ed-5210-4cd98f768936'),
('AE','courier',20,'Dubai residence service delivery where applicable.','https://gdrfad.gov.ae/en/services/f52024e0-b812-11ed-5210-4cd98f768936'),
('CH','government',0,'Standard national D student application over 90 days per the Swiss mission in India. Special cases, including postdoctoral applications, may be charged EUR 90. Confirm your category.','https://www.schweiz-indien.eda.admin.ch/dam/en/eda-cms/Va9LJQCTTB2K/D-Checklist_Student_more_than_90days_fee_90.00-En.pdf#page=1'),
('GR','government',90,'National D student tariff, subject to treaty exemptions. Check current INR equivalent and centre charges with the mission in India.','https://www.mfa.gr/uk/en/services/citizen-services/consular-fees/'),
('IT','government',50,'National type D for study. Confirm consular INR equivalent for the payment quarter and separate centre fees.','https://ambhanoi.esteri.it/en/servizi-consolari-e-visti/servizi-per-il-cittadino-straniero/visti/quanto-costa-un-visto-e-come-pagare/'),
('HU','government',110,'Standard initial residence permit including the entry visa to collect it, when filed abroad. Check exemptions and consular payment currency.','https://oif.gov.hu/en/procedural-fees-2'),
('ES','government',90,'Standard national study visa tariff. Verify the current INR equivalent with the competent Spanish mission in India and check exemptions.','https://www.exteriores.gob.es/Embajadas/vilnius/en/ServiciosConsulares/Paginas/Consular/Visado-para-trabajador-altamente-cualificado-y-para-traslado-intraempresarial.aspx')
) f(code,kind,amount,conditions,url)
join public.hub_services s on s.country_code=f.code and s.purpose='Student' and s.title='Student visa'
where not exists(select from public.hub_fee_lines l where l.service_id=s.id and l.kind=f.kind and l.conditions=f.conditions);
notify pgrst,'reload schema';
