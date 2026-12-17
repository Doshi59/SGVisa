# Visa Hub release checks · 18 December 2026

## Website

The release replaces the offline editor with a redirect to the protected workspace and removes its links from the rendered pages and inline scripts. The separate public document guide remains available. The three old review homepages redirect home. The privacy notice is linked from public footers, account entry and enquiry forms. Image licence information is retained at the bottom of the footer.

The Indian passport filter lists 29 destinations where a supporting visa or residence document may matter. Conditions still require confirmation. Malaysia leaves the exemption filter and moves to advance permission on 1 January 2027, based on the [High Commission notice](https://www.kln.gov.my/web/ind_new-delhi/requirement_foreigner). [China's 16 December notice](https://in.china-embassy.gov.cn/eng/embassy_news/202612/t20261216_12080956.htm) extends the reduced single-entry tariff of INR 2,900 through 2027. The site still requires routine editorial review in March. Mexico's December prices expire on 31 December, with separate [New Delhi](https://embamex.sre.gob.mx/india/en/consulares/visas) and [Mumbai](https://consulmex.sre.gob.mx/mumbai/index.php/en/visas) instructions. Do not carry either rate into January without a new notice.

The anonymous catalogue check returned 144 visible services with 144 current checklists. 126 have a rate or waiver. The following 18 remain guided enquiries. A blank amount never means the route is free. The user sees the relevant question in the fee enquiry form.

| Services | Reason to check before quoting |
|---|---|
| Brazil, South Korea | Confirm the filing office, appointment and entry type against its current notice. |
| Morocco, Russia, Saudi Arabia, Türkiye | Confirm eligibility and current portal or provider price. A sample screen or package is insufficient. |
| Albania, Bosnia and Herzegovina, Colombia | Check the handling mission, nationality conditions and applicable exemptions. |
| Bahamas, Cuba | Confirm filing channel, entry count or airline arrangements. |
| Guinea, Kyrgyzstan, Mozambique, São Tomé and Príncipe, Togo | Confirm duration, category, arrival point or the need for an extension. |
| Peru | New Delhi instructions disagree on the cash amount. Confirm directly. |
| Venezuela | Confirm the handling consulate and stay details. |

## CRM

The hosted SQL test used a single rolled-back transaction with five synthetic identities. It exercised invitation acceptance, consent, guest duplicate prevention, lead conversion, staff access, handover, reminders, verified-client case visibility, revocation, file authorisation and receipt/refund entries. It used an explicit temporary invoice number so the invoice counter did not advance. Follow-up queries found no fixture users, test intake or test invoice. No money moved. Actual file upload, download and removal over the Storage API and delivery to external inboxes still require end-to-end verification. Staff invitations are private links shared manually. Reminder acknowledgement is in-app.

The two flagged privileged routines are intentionally narrow. The public intake function validates consent, limits duplicates and rate, and returns no records. The case reader checks verified identity and account status. Both pin the database search path. Nine overlapping-policy findings concern performance across different access paths. Do not drop either policy without an equivalent access matrix test. No production policy was relaxed. Local form guidance checks common weak patterns. [Supabase leaked-password protection](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection) requires Pro or above. The connected Supabase organisation is Free.

## Verification and launch

The GitHub hosting adapter uses the pinned archive and reviewed browser modules. Rebuild the directory map alongside the public files. Run node scripts/test-visa-review.mjs, npm run test:database and npm run test:browser against the assembled temporary build with the public Supabase settings. Local tests passed for 13 release checks, 45 database stages and 61 browser tests. The 1,413-page internal target check used the hosting repository's media inventory.

Keep VITE_SITE_URL empty on the temporary site. With the approved HTTPS origin, run the hosting build again. Run node scripts/test-release-pages.mjs against the assembled dist directory after each build. The disposable production simulation had 110 canonical sitemap URLs including 94 distinct country summaries. Private, legacy and incomplete pages are excluded. Confirm the actual domain serves the sitemap and Google can crawl eligible pages. Verify domain ownership in Search Console, submit the new sitemap and inspect representative URLs after cutover. No verification token or guessed production hostname belongs in source.
