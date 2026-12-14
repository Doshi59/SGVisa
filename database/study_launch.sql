insert into public.hub_country_visibility(country_code,visible)
select unnest(array['CA','US','GB','FI','FR','DE','IE','AU','NZ','AE','NL','SG','CH','IT','ES','GR','HU']),true on conflict(country_code) do update set visible=true;
create temporary table launch_studies on commit drop as select * from (values
('CA','Student visa','https://www.canada.ca/en/immigration-refugees-citizenship/services/study-canada/study-permit/get-documents.html','Canadian letter of acceptance and PAL/TAL or exemption evidence, plus CAQ where applicable'),
('US','F-1 student visa','https://travel.state.gov/content/travel/en/us-visas/study/student-visa.html','Signed Form I-20, SEVIS receipt and DS-160 confirmation'),
('GB','Student visa','https://www.gov.uk/student-visa','Confirmation of Acceptance for Studies (CAS) and any required TB or ATAS certificate'),
('FI','Student visa','https://migri.fi/en/residence-permit-for-studies','Study place confirmation, tuition evidence and insurance'),
('FR','Student visa','https://www.france-visas.gouv.fr/en/web/france-visas/etudiant','Études en France evidence where applicable and enrolment letter'),
('DE','Student visa','https://india.diplo.de/in-en/service/2756350-2756350','Admission, APS where required and financing evidence'),
('IE','Student visa','https://www.irishimmigration.ie/coming-to-study-in-ireland/what-are-my-study-visa-options/how-to-apply-for-long-term-study-visa/','Acceptance letter and fee payment proof'),
('AU','Student visa','https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/student-500','Confirmation of Enrolment and Genuine Student supporting records'),
('NZ','Student visa','https://www.immigration.govt.nz/visas/fee-paying-student-visa/','Offer of place and tuition funding records'),
('AE','Student visa','https://u.ae/en/information-and-services/visa-and-emirates-id/residence-visas/residence-visa-for-studying-in-the-uae','Sponsor and course duration certificate'),
('NL','Student visa','https://ind.nl/en/residence-permits/study/student-residence-permit-for-university-or-higher-professional-education','Recognised sponsor documentation and study funding declaration'),
('SG','Student visa','https://www.ica.gov.sg/information-and-e-services/long-term-visit-and-study/student-s-pass/student%27s-pass-application-renewal/institutes-of-higher-learning','Registration acknowledgement and financial support details'),
('CH','Student visa','https://www.schweiz-indien.eda.admin.ch/en/documents-national-visa','Admission, study plan and CV'),
('IT','Student visa','https://consmumbai.esteri.it/en/servizi-consolari-e-visti/servizi-per-il-cittadino-straniero/study-in-italy/','Validated Universitaly pre-enrolment'),
('ES','Student visa','https://exteriores.gob.es/Embajadas/nuevadelhi/en/ServiciosConsulares/Paginas/Consular/Visado-de-estudios.aspx','Enrolment payment and required legalised certificates'),
('GR','Student visa','https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/student-greece_en','University admission and evidence of resources'),
('HU','Student visa','https://oif.gov.hu/factsheets/for-higher-education-institutions','Student status or acceptance certificate and tuition proof')
) as routes(code,title,authority,evidence);
insert into public.hub_services(country_code,title,purpose,included,active,public_visible,official_source_url)
select code,title,'Student','Application preparation, funding evidence and document guidance for students.',true,true,authority from launch_studies r
where not exists(select from public.hub_services s where s.country_code=r.code and s.title=r.title);
insert into public.hub_service_checklist_versions(service_id,version,items,source_url,state)
select s.id,coalesce((select max(version) from public.hub_service_checklist_versions where service_id=s.id),0)+1,
array['Passport, application form and current photograph',r.evidence,'Academic records, translations and any required language scores','Funding history, sponsor or scholarship evidence and tuition budget','Check medical, insurance and character requirements with the authority'],r.authority,'published'
from launch_studies r join public.hub_services s on s.country_code=r.code and s.title=r.title and s.purpose='Student'
where not exists(select from public.hub_service_checklist_versions where service_id=s.id and state='published');
insert into public.hub_fee_lines(service_id,kind,amount,currency,conditions,source_url,checked_on,status,public_visible)
select s.id,f.kind,f.amount,f.currency,f.conditions,f.source_url,date '2026-12-14','verified',true from (values
('US','B1/B2 visitor visa','government',185,'USD','Per applicant. Confirm delivery options separately with your post.','https://travel.state.gov/content/travel/en/us-visas/visa-information-resources/fees/fees-visa-services.html'),
('US','F-1 student visa','government',185,'USD','Per applicant. Confirm delivery options separately with your post.','https://travel.state.gov/content/travel/en/us-visas/visa-information-resources/fees/fees-visa-services.html'),
('US','F-1 student visa','mandatory',350,'USD','I-901 SEVIS for new F-1 students when required. Check existing payment before paying again.','https://www.ice.gov/doclib/sevis/pdf/i901.pdf'),
('CA','Visitor visa','government',100,'CAD','Standard individual application. Status restoration, if needed, is separate.','https://ircc.canada.ca/english/information/fees/fees.asp'),
('CA','Visitor visa','biometrics',85,'CAD','Individual rate only when new biometrics and payment are required.','https://ircc.canada.ca/english/information/fees/fees.asp'),
('CA','Visitor visa','centre',603,'INR','VFS India package transmission if chargeable. One transmission is included with paid biometrics at the same VAC. Check repeat or different-centre submissions.','https://visa.vfsglobal.com/ind/en/can/service-charges'),
('CA','Visitor visa','courier',901,'INR','One-way return via VFS India, per package if selected. Choose one option.','https://visa.vfsglobal.com/ind/en/can/service-charges'),
('CA','Visitor visa','courier',1802,'INR','Two-way collection and return via VFS India, per package if selected. Choose one option.','https://visa.vfsglobal.com/ind/en/can/service-charges'),
('CA','Student visa','government',150,'CAD','Standard individual application. Status restoration, if needed, is separate.','https://ircc.canada.ca/english/information/fees/fees.asp'),
('CA','Student visa','biometrics',85,'CAD','Individual rate only when new biometrics and payment are required.','https://ircc.canada.ca/english/information/fees/fees.asp'),
('CA','Student visa','centre',603,'INR','VFS India package transmission if chargeable. One transmission is included with paid biometrics at the same VAC. Check repeat or different-centre submissions.','https://visa.vfsglobal.com/ind/en/can/service-charges'),
('CA','Student visa','courier',901,'INR','One-way return via VFS India, per package if selected. Choose one option.','https://visa.vfsglobal.com/ind/en/can/service-charges'),
('CA','Student visa','courier',1802,'INR','Two-way collection and return via VFS India, per package if selected. Choose one option.','https://visa.vfsglobal.com/ind/en/can/service-charges'),
('CA','Study permit extension','government',150,'CAD','Standard individual application. Status restoration, if needed, is separate.','https://ircc.canada.ca/english/information/fees/fees.asp'),
('CA','Study permit extension','biometrics',85,'CAD','Individual rate only when new biometrics and payment are required.','https://ircc.canada.ca/english/information/fees/fees.asp'),
('CA','Open work permit','government',155,'CAD','Standard individual application. Status restoration, if needed, is separate.','https://ircc.canada.ca/english/information/fees/fees.asp'),
('CA','Open work permit','biometrics',85,'CAD','Individual rate only when new biometrics and payment are required.','https://ircc.canada.ca/english/information/fees/fees.asp'),
('CA','Open work permit','mandatory',100,'CAD','Open work permit holder charge unless exempt.','https://ircc.canada.ca/english/information/fees/fees.asp'),
('CA','Post-graduation work permit','government',155,'CAD','Standard individual application. Status restoration, if needed, is separate.','https://ircc.canada.ca/english/information/fees/fees.asp'),
('CA','Post-graduation work permit','biometrics',85,'CAD','Individual rate only when new biometrics and payment are required.','https://ircc.canada.ca/english/information/fees/fees.asp'),
('CA','Post-graduation work permit','mandatory',100,'CAD','Open work permit holder charge unless exempt.','https://ircc.canada.ca/english/information/fees/fees.asp'),
('GB','Student visa','government',558,'GBP','Student route from outside the UK.','https://www.gov.uk/student-visa'),
('GB','Student visa','mandatory',776,'GBP','Immigration Health Surcharge per year when due. The billed period depends on visa length, including partial years.','https://www.gov.uk/healthcare-immigration-application/how-much-pay'),
('GB','Standard Visitor visa','government',135,'GBP','Standard visit up to six months.','https://www.gov.uk/standard-visitor/apply-standard-visitor-visa'),
('DE','Student visa','government',75,'EUR','Standard adult national visa, payable in INR at the mission rate in India. Check exemptions.','https://india.diplo.de/in-en/service/2755482-2755482'),
('DE','Student visa','other',18000,'INR','APS India verification for bachelor’s graduates who require it. Check your academic category.','https://aps-india.de/wp-content/uploads/2026/11/Leaflet_BA-Graduates_English-1.pdf#page=1'),
('FR','Student visa','government',50,'EUR','Indicative Études en France rate where applicable. Confirm exceptions in the visa wizard.','https://www.france-visas.gouv.fr/en/web/france-visas/etudiant'),
('FR','Student visa','other',20000,'INR','Campus France India Études en France procedure from 1 August 2026, when required.','https://www.inde.campusfrance.org/increase-in-etudes-en-france-fees'),
('FI','Student visa','government',600,'EUR','Adult residence permit for studies, online.','https://migri.fi/en/residence-permit-for-studies'),
('FI','Student visa','government',750,'EUR','Adult paper application instead of online.','https://migri.fi/en/residence-permit-for-studies'),
('IE','Student visa','government',60,'EUR','Single entry unless exempt. Check local payment currency.','https://www.irishimmigration.ie/preclearance-and-entry-visas-fees/'),
('IE','Visitor visa','government',60,'EUR','Single entry unless exempt. Check local payment currency.','https://www.irishimmigration.ie/preclearance-and-entry-visas-fees/'),
('SG','Visitor visa','government',30,'SGD','Entry visa for an Indian passport when required.','https://www.ica.gov.sg/enter-transit-depart/entering-singapore/visa_requirements/visa-detail-page/india'),
('JP','Visitor visa','government',500,'INR','Indian nationals, Chennai consulate, single entry, 1 July 2026 to 31 March 2027.','https://www.chennai.in.emb-japan.go.jp/itpr_en/japanese_visa_for_indian.html'),
('ET','Visitor visa','government',62,'USD','Single entry tourist eVisa for 30 days.','https://www.evisa.gov.et/information/tourist'),
('ET','Visitor visa','government',152,'USD','Single entry tourist eVisa for 90 days.','https://www.evisa.gov.et/information/tourist'),
('AZ','Visitor visa','government',20,'USD','Standard single-entry eVisa if eligible.','https://evisa.gov.az/en/information'),
('AZ','Visitor visa','mandatory',9,'USD','Standard eVisa portal charge.','https://evisa.gov.az/en/information'),
('AM','Visitor visa','government',3000,'AMD','Embassy visitor visa, up to 21 days if eligible.','https://india.mfa.am/en/fees/'),
('AM','Visitor visa','government',15000,'AMD','Embassy visitor visa, up to 120 days if eligible.','https://india.mfa.am/en/fees/'),
('TZ','Visitor visa','government',50,'USD','Ordinary visa if eligible.','https://www.immigration.go.tz/websiteportal/uploads/information_links/info_link_20260221_232247_06a8ab30df.pdf#page=6'),
('UG','Visitor visa','government',50,'USD','Single entry tourist visa. Bank charges may apply.','https://immigration.go.ug/index.php/services/tourist-visa'),
('VN','Visitor visa','government',25,'USD','Single entry eVisa.','https://evisa.xuatnhapcanh.gov.vn/en_US/web/guest/khai-thi-thuc-dien-tu/cap-thi-thuc-dien-tu'),
('VN','Visitor visa','government',50,'USD','Multiple entry eVisa.','https://evisa.xuatnhapcanh.gov.vn/en_US/web/guest/khai-thi-thuc-dien-tu/cap-thi-thuc-dien-tu'),
('ID','Visitor visa','government',500000,'IDR','B1 tourist visa on arrival at eligible ports. Verify eligibility.','https://jakartapusat.imigrasi.go.id/layanan/warga-negara-asing-wna/visa-republik-indonesia/b1-visa-saat-kedatangan-wisata'),
('*','Schengen visitor visa','government',90,'EUR','Standard adult short stay. Check exemptions, child rates and consular payment currency.','https://home-affairs.ec.europa.eu/policies/schengen/visa-policy/applying-schengen-visa_en'),
('ES','Schengen visitor visa','centre',1802,'INR','BLS Spain at Mumbai or New Delhi including tax. Children under six exempt.','https://india.blsspainvisa.com/short_term_visa.php/index.php'),
('AU','Student visa','government',2500,'AUD','Starting charge from July 2026. Check exemptions and additional applicants.','https://www.studyaustralia.gov.au/en/plan-your-move/your-guide-to-visas/student-visa-subclass-500'),
('NZ','Student visa','government',850,'NZD','Starting cost. Check the amount for your location and method of application.','https://www.immigration.govt.nz/visas/fee-paying-student-visa/'),
('NL','Student visa','government',254,'EUR','University or higher professional education application via recognised sponsor.','https://ind.nl/en/residence-permits/study/student-residence-permit-for-university-or-higher-professional-education'),
('SG','Student visa','government',45,'SGD','Application at an institute of higher learning. Issuance is separate.','https://www.ica.gov.sg/information-and-e-services/long-term-visit-and-study/student-s-pass/student%27s-pass-application-renewal/institutes-of-higher-learning'),
('SG','Student visa','mandatory',60,'SGD','Student’s Pass issuance on approval. Check if a separate entry visa charge applies.','https://www.ica.gov.sg/information-and-e-services/long-term-visit-and-study/student-s-pass/completion-of-formalities-and-issuance-of-student%27s-pass')
) f(code,title,kind,amount,currency,conditions,source_url) join public.hub_services s on (s.country_code=f.code or f.code='*') and s.title=f.title
where not exists(select from public.hub_fee_lines l where l.service_id=s.id and l.kind=f.kind and l.conditions=f.conditions);
