# Public checklist audit • 15 December 2026

Baseline SGVisa aca2592. Read-only anonymous Supabase audit and Chromium at 390px.
All 77 country and purpose combinations rendered a checklist, an HTTPS link, a working tick counter and a print button. The browser probe disables image and font downloads. It does not check source accuracy, external availability, printing hardware or personal eligibility.

- 60 visitor destinations, including the separate Australian information-only list (6 items). The remaining 59 had 392 items.
- 17 study destinations with 18 lists (Canada includes an extension) and 90 items. Every study guide has application steps, tests, tuition examples, funds, health, work conditions, timing and source fields.
- The 77 database lists were distinct and had no empty items. The other 49 visible visitor services outside the priority set had no published checklist.
- 25 visitor destinations and all 18 study services had at least one public verified government line within the 90-day window. A missing amount does not indicate a waiver. Verify the applicable route, exemptions, fee and currency against the authority before changing a record. External charges and processing times still require individual checks.
- Follow up on the Malaysia time limit before December 31. Keep Australian visitor guidance separate from application services.

Run `node scripts/check-public-guides.mjs` with Playwright installed. Set GUIDE_ORIGIN for a local build connected to the public database. The probe checks list availability and interaction, not completeness of the underlying immigration rules.

## Public service snapshot

| Country | Service | Items | Fee categories | Source on record |
|---|---|---:|---|---|
| AE | Student visa | 5 | courier,government,mandatory,other | [Checklist](https://u.ae/en/information-and-services/visa-and-emirates-id/residence-visas/residence-visa-for-studying-in-the-uae) |
| AE | Dubai visitor visa | 4 | Review | [Checklist](https://gdrfad.gov.ae/en/services/f9e586fe-0642-11ec-0320-0050569629e8) |
| AM | Visitor visa | 4 | government | [Checklist](https://india.mfa.am/en/visaforindians/) |
| AR | Visitor visa | 4 | Review | [Checklist](https://eindi.cancilleria.gob.ar/en/01-tourist-visa) |
| AT | Schengen visitor visa | 14 | government | [Checklist](https://www.vfsglobal.com/one-pager/austria/india/english/pdf/Visa-for-Tourism-Checklist-Apr-26.pdf) |
| AU | Student visa | 5 | government | [Checklist](https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/student-500) |
| AZ | Visitor visa | 4 | government,mandatory | [Checklist](https://www.evisa.gov.az/en/conditions) |
| BH | Visitor visa | 4 | Review | [Checklist](https://www.bahrain.bh/wps/portal/en/BNP/ServicesCatalogue/GSX-UI-PServiceDetails?psID=1875) |
| BR | Visitor visa | 4 | Review | [Checklist](https://ec-novadelhi.itamaraty.gov.br/) |
| BT | Visitor entry permit | 4 | Review | [Checklist](https://bhutan.travel/faqs) |
| CA | Student visa | 5 | biometrics,centre,courier,government | [Checklist](https://www.canada.ca/en/immigration-refugees-citizenship/services/study-canada/study-permit/get-documents.html) |
| CA | Study permit extension | 5 | biometrics,government | [Checklist](https://www.canada.ca/en/immigration-refugees-citizenship/services/application/application-forms-guides/imm5555.html) |
| CA | Visitor visa | 7 | biometrics,centre,courier,government | [Checklist](https://www.canada.ca/en/immigration-refugees-citizenship/services/visit-canada/apply-visitor-visa.html) |
| CH | Student visa | 5 | government | [Checklist](https://www.schweiz-indien.eda.admin.ch/en/documents-national-visa) |
| CH | Schengen visitor visa | 14 | government | [Checklist](https://www.schweiz-indien.eda.admin.ch/dam/en/eda-cms/Ge-fqqWRnxrs/Checklist_Tourist-En.pdf) |
| CN | Visitor visa | 5 | Review | [Checklist](https://www.visaforchina.cn/DEL4_EN/qianzhengyewu/jichuzhishi/banliliucheng/553117983254384655.html) |
| CZ | Schengen visitor visa | 14 | government | [Checklist](https://mzv.gov.cz/mumbai/en/consular_information/index.html) |
| DE | Student visa | 5 | government,other | [Checklist](https://india.diplo.de/in-en/service/2756350-2756350) |
| DE | Schengen visitor visa | 14 | government | [Checklist](https://india.diplo.de/in-de/2674158-2674158) |
| DK | Schengen visitor visa | 14 | government | [Checklist](https://um.dk/indien/en/travel-and-residence/practical-information/visa/document-checklists) |
| EG | Visitor visa | 4 | Review | [Checklist](https://visa2egypt.gov.eg/eVisa/FAQ) |
| ES | Student visa | 5 | government | [Checklist](https://exteriores.gob.es/Embajadas/nuevadelhi/en/ServiciosConsulares/Paginas/Consular/Visado-de-estudios.aspx) |
| ES | Schengen visitor visa | 14 | centre,government | [Checklist](https://india.blsspainvisa.com/assets/pdf/english/Tourist-Visa.pdf) |
| FI | Student visa | 5 | government | [Checklist](https://migri.fi/en/residence-permit-for-studies) |
| FJ | Holiday visitor permit | 4 | Review | [Checklist](https://www.immigration.gov.fj/visitors-permit) |
| FR | Student visa | 5 | government,other | [Checklist](https://www.france-visas.gouv.fr/en/web/france-visas/etudiant) |
| FR | Schengen visitor visa | 14 | government | [Checklist](https://france-visas.gouv.fr/en/inde) |
| GB | Student visa | 5 | government,mandatory | [Checklist](https://www.gov.uk/student-visa) |
| GB | Standard Visitor visa | 7 | government | [Checklist](https://www.gov.uk/government/publications/visitor-visa-guide-to-supporting-documents) |
| GE | Visitor visa | 4 | Review | [Checklist](https://www.evisa.gov.ge/GeoVisa/en/Home/Faq/) |
| GR | Student visa | 5 | government | [Checklist](https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/student-greece_en) |
| GR | Schengen visitor visa | 14 | government | [Checklist](https://in-gr.gvcworld.eu/en/visa-info-tourism) |
| HU | Student visa | 5 | government | [Checklist](https://oif.gov.hu/factsheets/for-higher-education-institutions) |
| HU | Schengen visitor visa | 14 | government | [Checklist](https://mumbai.mfa.gov.hu/hu/schengen-visa) |
| ID | Visitor visa | 4 | government | [Checklist](https://jakartapusat.imigrasi.go.id/layanan/warga-negara-asing-wna/visa-republik-indonesia/b1-visa-saat-kedatangan-wisata) |
| IE | Student visa | 5 | government | [Checklist](https://www.irishimmigration.ie/coming-to-study-in-ireland/what-are-my-study-visa-options/how-to-apply-for-long-term-study-visa/) |
| IE | Visitor visa | 5 | government | [Checklist](https://www.irishimmigration.ie/coming-to-visit-ireland/frequently-asked-questions/) |
| IT | Student visa | 5 | government | [Checklist](https://consmumbai.esteri.it/en/servizi-consolari-e-visti/servizi-per-il-cittadino-straniero/study-in-italy/) |
| IT | Schengen visitor visa | 14 | government | [Checklist](https://consmumbai.esteri.it/en/servizi-consolari-e-visti/servizi-per-il-cittadino-straniero/visa-checklists/) |
| JO | Visitor visa | 4 | Review | [Checklist](https://moi.gov.jo/EBV4.0/Root_Storage/AR/EB_Info_Page/user_manual_EN.pdf) |
| JP | Visitor visa | 6 | government | [Checklist](https://www.vfsglobal.com/one-pager/japan/india/mumbai/pdf/CL-01-Visitor-Visa-Without-Guarantor.pdf) |
| KE | Visitor travel authorisation | 5 | Review | [Checklist](https://etakenya.go.ke/form/apply/how-to-apply) |
| KH | Visitor visa | 4 | Review | [Checklist](https://www.evisa.gov.kh/) |
| KR | Visitor visa | 4 | Review | [Checklist](https://overseas.mofa.go.kr/in-mumbai-en/brd/m_1978/view.do?seq=717617) |
| KW | Kuwait visitor visa | 4 | Review | [Checklist](https://www.e.gov.kw/sites/kgoEnglish/Pages/Services/MOI/TouristVisitVisa.aspx) |
| KZ | Short visit entry documents | 4 | Review | [Checklist](https://www.gov.kz/org/mfa-delhi/?lang=en) |
| LA | Visitor visa | 4 | Review | [Checklist](https://laoevisa.gov.la/info) |
| LK | Visitor visa | 3 | Review | [Checklist](https://eta.gov.lk/slvisa/visainfo/center.jsp?locale=en_US) |
| MA | Visitor visa | 4 | Review | [Checklist](https://www.acces-maroc.ma/assets/docs/Conditions%20utilisation%20eVisa%20-%20An.pdf) |
| MU | Visitor entry documents | 4 | Review | [Checklist](https://passport.govmu.org/passport/?page_id=587) |
| MV | Tourist entry on arrival | 4 | Review | [Checklist](https://www.immigration.gov.mv/visa/tourist-visa) |
| MX | Visitor visa | 4 | Review | [Checklist](https://embamex.sre.gob.mx/india/en/consulares/visas) |
| MY | Visitor visa | 4 | Review | [Checklist](https://www.kln.gov.my/web/ind_new-delhi/requirement_foreigner) |
| NL | Student visa | 5 | government | [Checklist](https://ind.nl/en/residence-permits/study/student-residence-permit-for-university-or-higher-professional-education) |
| NL | Schengen visitor visa | 14 | government | [Checklist](https://www.netherlandsworldwide.nl/visa-the-netherlands/checklist-schengen-visa-tourism/india) |
| NO | Schengen visitor visa | 14 | government | [Checklist](https://www.norway.no/globalassets/2-world/india/checklist/tourist-visa-document-checklist-july-18.pdf) |
| NP | Travel documents for Nepal | 4 | Review | [Checklist](https://indembkathmandu.gov.in/valid-travel-documents) |
| NZ | Student visa | 5 | government | [Checklist](https://www.immigration.govt.nz/visas/fee-paying-student-visa/) |
| NZ | Visitor visa | 5 | Review | [Checklist](https://www.immigration.govt.nz/visas/visitor-visa/) |
| OM | Visitor visa | 4 | Review | [Checklist](https://www.fm.gov.om/en/visitors/entry-visas/) |
| PH | Visitor visa | 4 | Review | [Checklist](https://manamape.dfa.gov.ph/images/2025/PUBLIC_ADVISORY/PA_AJL-1-2025/Public_Advisory_No._AJL-1-2025_Announcement_on_the_New_PHL_Visa_Policy_for_Indian_Nationals.pdf) |
| PT | Schengen visitor visa | 14 | government | [Checklist](https://visa.vfsglobal.com/one-pager/portugal/india/english/index.html) |
| QA | Qatar visitor visa | 4 | Review | [Checklist](https://visitqatar.com/intl-en/plan-your-trip/visas) |
| RU | Visitor visa | 4 | Review | [Checklist](https://evisa.kdmid.ru/Home/Instruction) |
| SA | Saudi Arabia visitor visa | 4 | Review | [Checklist](https://www.visitsaudi.com/en/campaigns/package-visa) |
| SC | Travel authorisation and visitor permit | 4 | Review | [Checklist](https://seychelles.govtas.com/en/pages/TA_INTRO) |
| SE | Schengen visitor visa | 14 | government | [Checklist](https://www.swedenabroad.se/globalassets/ambassader/indien-new-delhi/documents/sweden-tourist-checklist.pdf) |
| SG | Student visa | 5 | government,mandatory | [Checklist](https://www.ica.gov.sg/information-and-e-services/long-term-visit-and-study/student-s-pass/student%27s-pass-application-renewal/institutes-of-higher-learning) |
| SG | Visitor visa | 6 | government | [Checklist](https://new-delhi.mfa.gov.sg/consular-services/visa-information/) |
| TH | Visitor visa | 4 | Review | [Checklist](https://newdelhi.thaiembassy.org/en/page/visa) |
| TR | Visitor visa | 4 | Review | [Checklist](https://www.mfa.gov.tr/visa-information-for-foreigners.en.mfa?hl=en-US) |
| TZ | Visitor visa | 4 | government | [Checklist](https://www.in.tzembassy.go.tz/services/requirements-for-visa) |
| US | F-1 student visa | 5 | government,mandatory | [Checklist](https://travel.state.gov/content/travel/en/us-visas/study/student-visa.html) |
| US | B1/B2 visitor visa | 7 | government | [Checklist](https://travel.state.gov/content/travel/en/us-visas/tourism-visit/visitor.html) |
| UZ | Visitor visa | 4 | Review | [Checklist](https://e-visa.gov.uz/what-you-need-to-know) |
| VN | Visitor visa | 4 | government | [Checklist](https://evisa.gov.vn/instruction) |
| ZA | Visitor visa | 4 | Review | [Checklist](https://eta.dha.gov.za/eta-landing) |
| AU | Visitor information only | 6 | Separate guidance | [Checklist](https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/visitor-600/tourist-stream-overseas) |
