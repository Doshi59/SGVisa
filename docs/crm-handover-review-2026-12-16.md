# CRM handovers and visa review · 16 December 2026

**Hold release.** This is an isolated change set against [b2b6890](https://github.com/Doshi59/SGVisa/commit/b2b6890998625befdd22c490439e8a89ea5c68f4). It continues the [first review](visa-review-progress-2026-12-16.md) and [23-source audit](visa-evidence-audit-2026-12-16.md). No hosted database, customer records, release branches or public deployment were used for this phase.

## What changes in the workspace

| Operation | Behaviour to verify |
|---|---|
| Convert a lead | An owner can convert an active, open enquiry. Repeating conversion returns the existing case. Closed, test and fake leads cannot become cases. |
| Transfer a case | The owner chooses active staff or unassigns. The linked enquiry follows in the same transaction. Converted enquiries have no second assignee control. A conflicting assignment on the linked enquiry fails. The case records previous and next staff IDs, actor and time. Prior events retain their original detail. |
| Read the case | Assigned staff can read notes and private documents. Once transferred, the previous assignee loses database access. Revoked staff, researchers and unrelated customers cannot read those records. Reassignment cannot recall copies someone already downloaded. |
| Track as a client | The account calls hub_client_cases for the linked user’s case ID, stage and creation date. Existing separate calls supply eligible checklists, appointments and explicitly shared tracking. The client no longer reads the internal case table. Closing a case retains the stage and removes the shared details from the active view. |
| Follow up | The in-app inbox shows up to 20 earliest unread overdue or due-today tasks, plus a total. It checks every minute while the workspace is visible and when returning to the tab. Marking read affects only that viewer for that India calendar day. It leaves the task open. Completion removes it from pending reminders. No external message, background delivery or push service is enabled. |
| Reconcile payments | Existing owner workflow tested with an internal invoice for 15,100 paise, receipt of 12,000 and refund of 2,000. Expected report changes are 10,000 net and 5,100 outstanding. Replaying the invoice and receipt stayed idempotent. A 5,101 payment against that balance was rejected. No payment provider or consultancy pricing changed. |

## Source follow-up for ordinary Indian passports

The original 49 visitor gaps now have **27 editor suggestions and 22 research holds**. The three Canadian drafts remain restricted to the categories described in the first review. All 52 original gaps still need individual sign-off. Suggestions create no saved checklist, version, or approval. This count describes branch content only.

The 32 remaining destination questions received a second search for government material. The ten additions below come from official indexed text. Filing post, residence, nationality selector, current form, exemptions, accepted port and effective date still need checking for an applicant. The [editor suggestions](../src/visitor-drafts.json) contain the specific steps.

| Additional source | Scope and open check |
|---|---|
| [Antigua and Barbuda](https://immigration.gov.ag/visa-services/visa-application-process/) | Advance eVisa only. Colour scans, accommodation or invitation, funds and civil records. Check the arrival route separately. |
| [Albania](https://punetejashtme.gov.al/en/aplikim-per-vize/) | Short-stay C baseline, form, passport, insurance and minor consent. Confirm exemption and tourism supplements. |
| [Brunei](https://www.mfa.gov.bn/india-newdelhi/SitePages/consularservices.aspx) | India short visit, one form per person, passport validity and blank pages. Confirm sponsor documents. |
| [Bahamas](https://mofa.gov.bs/wp-content/uploads/2020/06/Self-Sponsored-Visitor-Visa.pdf#page=1) | Self-funded category only. Older ministry PDF. Recheck the current applicability of police, medical, employment and banking evidence. |
| [Belize](https://immigration.gov.bz/visa/visa-requirements/) | Self-funded and sponsored evidence differ. Verify nationality and third-country exemptions. |
| [Gabon](https://evisa.dgdi.ga/?lang=en) | Electronic route limited to the specified Libreville airport. Check route, photo and authorisation receipt. |
| [Peru](https://www.consulado.pe/es/nuevadelhi/tramite/Paginas/Issuance-of-Tourist-Visa.aspx) | Use New Delhi. Check the qualifying visa exemption before collecting documents for a consular application. |
| [Eswatini](https://evisa.gov.sz/FAQ) | Tourist eVisa application evidence. Obtain the eligibility result for India and confirm ports separately. |
| [Venezuela](https://mppre.gob.ve/index.php/descripcion/30) | National tourist category T, financial letters, health, travel and lodging evidence. Confirm local post and fee. |
| [Zambia](https://www.zambiaimmigration.gov.zm/for-visitors/visa-requirements-by-purpose-of-visit/) | Tourism and hosted visits have different letters and lodging evidence. Check prior approval before travel. |

### Evidence that changed the research questions

- [Uruguay, 6 November decree, pages 1 and 2](https://medios.presidencia.gub.uy/legal/2026/resoluciones/11/mrree_501.pdf) concerns ordinary Indian passport holders. The text specifies a current visa stamped into the passport from the US, Canada, UK or Schengen area, at least six months’ validity and at least one entry available. It describes stays up to 90 days, renewable once. Confirm entry into force, treatment of digital documents and admission instructions. Do not extend the wording to residence permits or assume an automatic extension.
- [Chile in New Delhi](https://www.chile.gob.cl/en/nueva-delhi/visas/visas) addresses the US document exception and excludes transit category C. [Mumbai](https://www.chile.gob.cl/mumbai/sobre-el-consulado/donde-estamos/donde-estamos) covers Gujarat. Verify the standard filing list for non-exempt applicants.
- [Cyprus in New Delhi](https://www.gov.cy/mfa-highcomnewdelhi/en/consular-services/visa-information/) describes appointments and a six-month outsourcing arrangement effective 21 July 2026. Recheck channel and India documents. Exclude the checklist specifically aimed at China residents.
- [Mongolia in New Delhi](https://delhi.embassy.mn/subcategory/845) identifies K2 tourism. The electronic application route still depends on nationality and entry conditions. [Djibouti](https://www.evisa.gouv.dj/applicant-api/) lists both an accommodation address and an invitation. Clarify hotel-only applications.

The [22 remaining questions](../src/visitor-review-questions.json) include the five above. Other searches returned general material, missing attachments, results for another jurisdiction or insufficient India-specific evidence. Retain enquiry handling.

The seven price gaps also remain. [Brazil](https://ec-novadelhi.itamaraty.gov.br/) supplies appointments, [Korea, Mumbai](https://overseas.mofa.go.kr/in-mumbai-en/brd/m_1978/list.do) identifies a fee revision, and [Morocco](https://www.acces-maroc.ma/assets/docs/Guide%20eVisa.pdf#page=5) has an older illustration. None provides a verified current amount for this card. Confirm [Russia](https://evisa.kdmid.ru/Home/Instruction) at India checkout, [Saudi Arabia](https://www.visitsaudi.com/en/campaigns/package-visa) with the package provider, [Türkiye](https://www.mfa.gov.tr/visa-information-for-foreigners.en.mfa) by the qualifying visa channel and [South Africa](https://eta.dha.gov.za/eta-landing) by the eligible entry route. No prices were inferred.

## Isolated preview and recovery plan

1. Use a separate, disposable environment with synthetic records. Record the schema revision, web commit and storage policies. Verify restoration of the starting state before migration. The [test runner](../scripts/test-database.mjs) records the migration order. Test SQL files belong only in the local harness.
2. After visa_review_controls, run the [read-only aggregate checks](../database/crm_handover_preflight.sql) in a privileged test session. Expect one private case bucket and zero conversion or assignment mismatches. Identify inactive assignments for owner review. The [handover migration](../database/crm_handover.sql) refuses inconsistent links. It does not silently repair records or reconstruct historical transfers.
3. Coordinate the account UI and database change in the isolated preview. The previous customer screen depended on direct case access. A mixed revision can show an empty tracker or an unavailable workspace. Test all roles using fresh sessions and two simultaneous browsers. Check revocation with an open tab, attachment access after reassignment, acknowledgement across midnight, version expiry and report dates. Recheck all static assets and links.
4. If any check fails, keep the preview isolated. A failed SQL transaction rolls back as a unit. After a committed rehearsal, restore the matching snapshot and web revision together or rebuild the disposable stack. Recheck the owner and customer screens and storage privacy. Do not restore broad customer table access as a standalone fix. Production backup, rollback rehearsal and owner approval remain outstanding.

## Local verification

- 42 database stages passed using disposable PGlite with simulated authentication and storage. [Regression cases](../database/test_crm_handover.sql) cover assignment, staff revocation, read and write isolation, customer tracking, version pinning across expiry and billing.
- Six route and draft checks passed using the Node test runner. The 49 visitor codes are disjoint across the two editor queues. Checklist items are checked against the database length limit.
- All 54 browser cases passed across runs. The first run passed 50. Four needed missing local article, image, PDF or redirect files. After restoring those dependencies, a nine-test rerun passed, including all four. The browser tests used a mock hostname, an extended timeout, a partial asset set and four repository articles. This does not verify a full distribution build or every link.

**Remaining CRM work.** Verify hosted storage and live session revocation in a synthetic environment. Decide whether off-site reminders are needed, including delivery method, consent and delivery logs. Earlier assignment details cannot be reconstructed from generic activity records. Standalone lead assignment history before conversion, report exports and external settlement reconciliation remain outside this change.
