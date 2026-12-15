# SG Visa Hub review progress · 16 December 2026

**Release remains on hold.** Review branch only, based on [bf53cbe](https://github.com/Doshi59/SGVisa/commit/bf53cbedf01317325242ce2916ae1cb8d5930f9a). The [evidence audit](visa-evidence-audit-2026-12-16.md) contains the original 23 limited sources, priority visitor and study checks, and live observations. This follow-up records proposed changes and isolated verification. The audience is ordinary Indian passport holders. Residence, post, travel dates, route and exemptions must be checked separately.

## Prices and product identity

| Service | Evidence and proposed handling |
|---|---|
| Bahrain | [One-year multiple-entry service 1875](https://www.bahrain.bh/wps/portal/en/BNP/ServicesCatalogue/GSX-UI-PServiceDetails?psID=1875) lists BHD 44. Pair it with the same product’s documents. Remove the two-week single-entry charges from this card. Confirm eligibility, stay per entry and final charges before payment. |
| Mexico | December 2026 only. [New Delhi](https://embamex.sre.gob.mx/india/en/consulares/visas) lists INR 5,257 and QR payment at the embassy on appointment day. [Mumbai](https://consulmex.sre.gob.mx/mumbai/index.php/en/visas) lists INR 5,245 with its own instructions. The applicant must choose the post first. |
| Malaysia | [New Delhi mission](https://www.kln.gov.my/web/ind_new-delhi/requirement_foreigner) gives a 31 December 2026 cutoff. Check arrival date, purpose, duration and arrival card. Recheck Malaysia, Mexico and China before January. The three dated notes expire automatically. |
| Saudi Arabia | Direct the applicant to the [package provider](https://www.visitsaudi.com/en/campaigns/package-visa) for the full breakdown. The [independent eVisa terms](https://visa.visitsaudi.com/Home/TermsConditions) cannot price that package. |

Seven visitor fees remain enquiry-only. The original audit records the authority and remaining proof for each. Obtain the applicable Brazil VIVIS post tariff, South Korea Mumbai revision and category, Morocco current service tier, Russia India checkout breakdown, Saudi package components, Türkiye electronic versus consular tariff and South Africa ETA versus regular visa decision. An inaccessible figure or an older example never establishes a zero fee.

The proposed [migration](../database/visa_review_controls.sql) defaults visitor fee guidance to off. It preserves eligibility only among the 34 listed IDs when active, public, in a visible country and without fee rows. Owners can switch it off. A fee write, including a hidden draft, disables it. Changing title, purpose or country clears permission. Rendering also checks identity and date. Test with a synthetic catalogue before release. Verify the actual list of eligible IDs and suppress any unapproved entry.

## Checklists and guidance

The earlier signed-in catalogue displayed 52 unavailable lists among 144 cards. No new count was taken. This branch prepares 17 visitor suggestions and two narrow Canada suggestions, and revises Canada PGWP. The other 32 visitor gaps have individual research questions. **All 52 still need review.** A draft suggestion is displayed in the editor only when the service matches and no published version is present. It creates no stored version. Check separately for stale or hidden records.

- [Canada family](https://www.canada.ca/en/immigration-refugees-citizenship/services/application/application-forms-guides/guide-5269-applying-study-permit-outside-canada.html) covers accompanying family of a study applicant outside Canada. [Open work](https://www.canada.ca/en/immigration-refugees-citizenship/services/study-canada/work/help-your-spouse-common-law-partner-work-canada.html) covers eligible partners of international students only. Split or retitle broad cards before approval. [PGWP](https://www.canada.ca/en/immigration-refugees-citizenship/services/study-canada/work/after-graduation/get-documents.html) requires personal checks for programme, language and field of study.
- [Filing notes](../src/route-notes.js) supplement matching published lists for 14 visitor routes through 15 March 2027. They include Germany’s insurance and declarations, Singapore’s Mumbai jurisdiction, Russian timing and Mexico’s post selection. Reconcile Indonesia’s six-month wording and Mauritius’s onward-only itinerary directly with the authorities before approving revised checklist versions. Keep the unresolved rows in the 23-source audit open.
- [Study steps](../src/study-data.json) feed 17 matching initial study cards. Check the Canada extension separately. Changes include Germany’s APS and tuition evidence, Australia’s Genuine Student and cover checks, Singapore’s filing window, Switzerland’s supporting evidence and Mumbai study instructions for Italy and Spain. See each entry’s official sources. The print view includes filing guidance and checklist links. These supplementary steps do not alter a saved case or its completion count.

## Visitor source register

Links identify the starting authority or the replacement found. Direct lookup describes the retrieval attempt. Index search needed indicates sparse or inaccessible original material and a search for alternatives. Neither label guarantees a current India-specific list. Exclude other jurisdictions, reverse-direction travel, diplomatic passports and event-only advice. Verify the correct route, qualifying documents, local post, filing channel and current effective date before drafting or approval.

### 17 proposed starting points

See [draft text](../src/visitor-drafts.json) for the full suggestions.

| Destination | Source | First check or step |
|---|---|---|
| Algeria (DZ) | [Direct lookup](https://www.mfa.gov.dz/services-for-foreigners/entry-visa-to-algeria) | Obtain the local consulate’s application form and complete two copies. |
| Bangladesh (BD) | [Direct lookup](https://bdhcdelhi.org/faqs.php) | Confirm whether an exemption applies before using the ordinary tourist process. |
| Botswana (BW) | [Index search needed](https://www.gov.bw/visa-applications/visa-application-tourism-visa?page=0) | Select tourism separately from visiting family. Check whether you need advance permission. |
| Burkina Faso (BF) | [Direct lookup](https://www.visaburkina.bf/en/entry-visas-to-burkina-faso-the-short-term-visa/) | Verify that the short-stay tourist product covers your activities and dates. |
| Côte d’Ivoire (CI) | [Direct lookup](https://inde.diplomatie.gouv.ci/visa.php?lang=&num=1) | Use the India mission’s form and confirm the tourist submission route. |
| Ethiopia (ET) | [Index search needed](https://www.evisa.gov.et/information/tourist) | Verify that the single-entry tourist eVisa covers the intended leisure trip and arrival point. |
| Israel (IL) | [Direct lookup](https://embassies.gov.il/india/en/services/foreign-citizens/entry-visa-visiting-or-touring-israel-0) | Use the India mission’s visitor instructions. Check the current appointment and in-person requirements. |
| Malawi (MW) | [Direct lookup](https://www.immigration.gov.mw/visa/visa-application-process/) | Create a portal account if needed. Confirm eligibility and select the relevant eVisa category. |
| Moldova (MD) | [Index search needed](https://www.evisa.gov.md/Info/VisaApplicationGuide?c=en-US) | Use the official questionnaire to check eVisa eligibility and invitation requirements. |
| Mozambique (MZ) | [Direct lookup](https://evisa.gov.mz/tourist-visa.html) | Check the tourist eVisa route for your nationality and entry point. |
| Nigeria (NG) | [Index search needed](https://immigration.gov.ng/info-center/tourism-visa-f5a/) | Confirm that the F5A single-entry tourism route applies. |
| Papua New Guinea (PG) | [Index search needed](https://icsa.gov.pg/travel/entry-requirements) | Check the exact visa category and whether you qualify for the electronic filing channel. |
| Solomon Islands (SB) | [Index search needed](https://immigration.gov.sb/visitor-visa-tourist/) | Check the visitor tourism category and passport validity of at least six months. |
| Togo (TG) | [Direct lookup](https://service-public.gouv.tg/service/62197bd433c0179346497bc5/papiers-citoyennete/demande-dun-visa) | Check that the listed visa procedure applies to the intended entry point and ordinary Indian passport. |
| Turkmenistan (TM) | [Direct lookup](https://india.tmembassy.gov.tm/consular-services/viza-application-of-turkmenistan) | Check the New Delhi mission’s current tourist invitation and application instructions. |
| Turks & Caicos Islands (TC) | [Direct lookup](https://passports.gov.tc/bordercontrol/services/visa) | Confirm whether your passport and existing visas require a visitor application. |
| Uganda (UG) | [Direct lookup](https://immigration.go.ug/index.php/services/tourist-visa) | For single-entry tourism check the passport identity page has at least six months of validity. |

### 32 holds

The [editor questions](../src/visitor-review-questions.json) preserve the missing evidence.

| Destination | Starting link | Evidence still needed |
|---|---|---|
| Albania (AL) | [Direct lookup](https://www.albcontrol.al/al/aip/16-APR-2026-A/2026-04-16-AIRAC/html/eAIP/LA-GEN-1.3-en-GB.html) | The aviation entry page is insufficient. Obtain the consulate’s current tourism list and check permitted prior use of any supporting visa. |
| Antigua & Barbuda (AG) | [Direct lookup](https://immigration.gov.ag/visa-services/visa-on-arrival/) | Check eligibility for arrival permission separately from advance filing. Verify the qualifying document, return and funds tests. |
| Bahamas (BS) | [Index search needed](https://www.bahamas.gov.bs/wps/wcm/connect/e2027533-6c36-4a64-8c33-23da63da3a53/Visa%2BRequirements%2Bfor%2BVisitors%2BTravelling%2Bto%2BThe%2BBahamas.pdf?MOD=AJPERES) | The nationality table does not establish the application documents. Check residence or third-country visa exceptions with the relevant mission. |
| Belize (BZ) | [Direct lookup](https://immigration.gov.bz/visa/visa-who-qualify/?50976b45_page=1) | Confirm Indian nationality requirements and any exemption first. Obtain the tourist category form and submission list. |
| Benin (BJ) | [Index search needed](https://dei.gouv.bj/services/download/fb87d791-a162-424c-84bc-2813623112ea/#page=1) | Clarify whether the identification and hosting documents on the local list also apply to the eVisa channel for a non-resident Indian applicant. |
| Bolivia (BO) | [Direct lookup](https://consulados.cancilleria.gob.bo/tramites/) | Identify the consular post and tourism category. The general services directory does not establish the Indian checklist. |
| Bosnia & Herzegovina (BA) | [Index search needed](https://mvp.gov.ba/en/org_cmd57sdlc000nn43u2rk8pgsd_638884258079851240) | Check Indian ordinary passport rules separately from the reverse direction. Confirm any third-country permit exception and the responsible mission. |
| Brunei (BN) | [Direct lookup](https://www.mfa.gov.bn/india-newdelhi/SitePages/consularservices.aspx) | Select the correct New Delhi attachment by passport and category. Verify the current submission channel and sponsor conditions. |
| Cameroon (CM) | [Index search needed](https://evisacam.cm/ords/r/dl_portal/public_portal/home) | Obtain the detailed tourism attachment list. Confirm approval, biometric and passport collection sequence for the Indian mission. |
| Chile (CL) | [Direct lookup](https://www.chile.gob.cl/nueva-delhi/visas/visas) | The US-document exception has category and remaining-validity conditions. Confirm the filing post and standard visa list when the exception fails. |
| Colombia (CO) | [Index search needed](https://www.cancilleria.gov.co/atencion-y-servicio-al-ciudadano/tramites-y-servicios/visa/necesito-un-visa) | The alternate result was event-related. Verify ordinary Indian tourism, residence document exceptions and standard application evidence directly. |
| Congo - Kinshasa (CD) | [Index search needed](https://www.ambardc-india.com/get-a-visa) | Do not reuse diplomatic instructions. Verify the India application centre and short private tourism documents with the mission. |
| Cuba (CU) | [Direct lookup](https://www.cuba.travel/en/topnavigation/faqs) | Resolve the current electronic process versus older tourist-card language. Verify airline, insurance and entry declaration instructions. |
| Cyprus (CY) | [Direct lookup](https://www.visitcyprus.com/useful-info/entry-requirements/) | The tourism page describes entry conditions. Obtain the India mission’s filing checklist and check which crossing is recognised. |
| Djibouti (DJ) | [Index search needed](https://www.evisa.gouv.dj/applicant-api/index.html) | Verify the current portal after the platform change and whether a hotel itinerary requires a separate invitation. Confirm accepted entry points. |
| Equatorial Guinea (GQ) | [Direct lookup](https://www.guineaecuatorialpress.com/noticias/el_ejecutivo_evalua_la_gestion_del_proyecto_de_visado_electronico) | A general government announcement does not establish upload requirements. Verify the current electronic route and Indian passport eligibility. |
| Eswatini (SZ) | [Direct lookup](https://evisa.gov.sz/VisaApplicationGuidelines) | The portal lists several routes. Select the short tourism instructions and verify the supporting evidence and approval channel. |
| Gabon (GA) | [Index search needed](https://diplomatie.gouv.ga/visa/) | The alternative ministry result concerned citizens overseas. Obtain the inbound tourist process and check airport versus land arrivals. |
| Guinea (GN) | [Direct lookup](https://www.paf.gov.gn/visa/) | Separate tourist evidence from extension and employment requirements. Confirm the final approval document and current health instructions. |
| Kyrgyzstan (KG) | [Direct lookup](https://www.evisa.e-gov.kg/get_information.php?lng=en) | The passport selector and payment warnings do not provide a complete list. Verify Indian tourist eligibility, route, supporting documents and crossing. |
| Mauritania (MR) | [Index search needed](https://www.eoinouakchott.gov.in/pdf/E-visa%20by%20Mauritania_0001_0002.pdf) | The Indian mission’s pre-travel advisory is useful for timing. Obtain current destination immigration requirements and the final approval process. |
| Mongolia (MN) | [Index search needed](https://delhi.embassy.mn/subcategory/732) | The available attachment assumes prior visa approval. Determine whether the applicant needs that step or another tourist channel. |
| Myanmar (Burma) (MM) | [Direct lookup](https://tourism.gov.mm/mm/e-visa) | Confirm current travel advisories, open crossings and whether any temporary arrival scheme applies to the intended travel date. |
| Namibia (NA) | [Index search needed](https://eservices.mhaiss.gov.na/form/FactSheetVisaRequirementstoNamibia.pdf#page=1) | Confirm the India result in the eligibility tool, then check pre-approval and collection at the selected port. |
| Panama (PA) | [Direct lookup](https://www.migracion.gob.pa/wp-content/uploads/2026/09/Nacionales-que-requieren-Visa-de-Acuerdo-a-Pasaporte-ordinario.pdf#page=3) | The ordinary-passport table does not prove a qualifying visa exemption. Check documentary and validity conditions with the mission. |
| Peru (PE) | [Index search needed](https://www.consulado.pe/es/nuevadelhi/tramite/Paginas/Issuance-of-Tourist-Visa.aspx) | Do not substitute Moscow’s local checklist for New Delhi’s. Verify the India exemption conditions and documents for non-exempt applicants. |
| São Tomé & Príncipe (ST) | [Index search needed](https://www.smf.st/resource/upload/fileLegislacao/regimejuridico.pdf#page=5) | The application portal alone does not establish Indian eligibility, supporting permits or duration. Obtain written current requirements. |
| Suriname (SR) | [Direct lookup](https://gov.sr/wp-content/uploads/2025/04/Bekendmaking-2023.05.01.pdf#page=1) | Check Indian passport treatment under the current rules before using the historical notice. Distinguish entry fee payment from visa approval. |
| Tajikistan (TJ) | [Index search needed](https://www.mfa.tj/en/newdelhi/consular-issues/application-form-in-pdf-and-msword) | The alternate result was for another jurisdiction. Check India eligibility, crossing and any separate regional permit. |
| Uruguay (UY) | [Direct lookup](https://www.gub.uy/ministerio-interior/comunicacion/publicaciones/regimen-visas-admision) | Check the ordinary-passport entry in the admissions table, supporting document exceptions and the local filing procedure. |
| Venezuela (VE) | [Direct lookup](https://www.eoicaracas.gov.in/visa-requirements-indians.php) | The Indian mission summary is a starting point. Confirm the destination mission’s current tourist form and submission channel. |
| Zambia (ZM) | [Direct lookup](https://www.zambiaimmigration.gov.zm/nationals-requiring-visa-prior-to-travel/) | The nationality table identifies a prior-approval issue. Obtain the current visitor filing instructions and confirm when travel is permitted. |

## CRM and access

- Use the [forward migration](../database/visa_review_controls.sql) after approved_catalogue_fields in an isolated preview before testing the new workspace. No hosted schema change was applied. The legacy public reader suppresses fee guidance if the permission column is missing.
- Active, test and fake queues are reversible. Only the owner can move leads. Test and fake leads are excluded from staff access, case conversion and enquiry report counts. Linked cases must remain active. Search includes an existing UUID and optional owner-entered phone. The change adds no guest phone collection or sequential lead numbering.
- Added half-year periods starting in January and July in India, a due-today indicator and explicit version selection. Remaining checks include automatic reminders and delivery logs, reassignment history, deactivation, unrelated client and researcher isolation, private storage, case notes, duplicate service titles, version expiry, and end-to-end quote, receipt and reporting reconciliation.

## Verification and release decision

**Correction to the evidence audit.** The later study_publication migration already supersedes the earlier blanket Australia exclusion. In the disposable database, an anonymous reader sees Australian student service and checklist data while the visitor service is excluded. The guide now explains the visitor information-only route. No hosted database state is inferred.

- `node --test scripts/test-visa-review.mjs` passed six checks including date expiry, route matching, hidden fees and complete partition of the 49 visitor gaps.
- `npm run test:database` passed 39 script stages in a disposable PGlite database including [queue and fee policy tests](../database/test_visa_review_controls.sql). Authentication and records were synthetic.
- 17 targeted Playwright tests passed on a partial local Vite build with a mock backend, synthetic data, placeholder blog data and staging media disabled. They cover mobile navigation, finder links, owner guide links, Home and About portrait loading, both About routes at 390 px, print text and links, Australia, account access, CRM filters and case workflows. This was a targeted run with an extended timeout. The full release build and browser suite remain unverified.
- The previous live About portrait was hidden. Local portrait and navigation results cannot establish the live revision. Validate a complete, isolated preview with real static assets, a clean guest session and synthetic client, staff, researcher and owner accounts. Check deep links, portrait crop, print layout, and fee suppression with a hidden line. No production writes, publication, customer records or Lovable AI were used.
