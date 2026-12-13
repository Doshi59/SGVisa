# Visa Hub review · 13 December 2026

**Decision for Chirag Doshi** — Keep the existing draft PR open for review. The build fixes can travel together. Guidance approval, hosted checks and publishing are separate decisions.

## What visitors can use

| Planned journey | What the audit found | Change in this revision |
| --- | --- | --- |
| Same experience at the final domain | The old build switched off the six-link navigation, interactive services, enquiry form, flags and landmark photos when a site URL was present. | One rendering path serves both builds. The site origin only controls search metadata and indexing. |
| Find a visa by country or purpose | The owner catalogue had 127 active, public rows across 116 destinations, including two Australian offers. Filters could disagree with the selected travel purpose. | Canada and the US come first. Regional shortcuts, aliases and synchronized purpose filters cover 125 offers in 115 destinations. Australia stays in Travel Help. Legacy Australian offer URLs lead there. |
| Get a trustworthy checklist | All 517 guidance records are in review. Zero published service checklists were found. A travel packing list and a preparation worksheet have different jobs. | Separate checklist labels, a contextual request when a reviewed list is missing and a tested PDF download. Indian passport entry tables stop displaying after 90 days without renewal, matching the existing guidance window. |
| Ask a question | The hosted Ask page redirects to its own URL. | Ask searches the local index of 500 study guides, matches destinations and routes personal questions to the enquiry form. No external model receives the question. |
| Use the site on a phone | The floating WhatsApp button covered content. Titles and guide headings differed between source and browser. | Mobile floating control hidden, inline contact options retained, guide hierarchy and titles repaired. The six main links work with a keyboard. |
| Search discovery | Preview HTML used an unconfirmed production origin. Several routes were absent from the sitemap. | Preview stays noindex without canonical links. A configured HTTPS origin generates 15 sitemap routes, canonical URLs and page metadata. Account and workspace stay noindex. |

## Operations and records

| Area | Available | Still open |
| --- | --- | --- |
| Research | Owner decision per record, separate review paging and filters, Canada and US queues, source age and audience warnings. | Recheck applicability, publish each approved record and create the sourced document checklists. Source links do not establish eligibility. |
| Intake and CRM | Guest contact with consent, team assignment, cases, family records, notes, tasks, workflows, milestones and documents. | Verify a complete hosted test case including an authorised private upload and download. No real enquiry or file was sent in this review. |
| Customer account | Signed-in travellers see their own case stage and saved trip checklists. | Guest records do not grant account access based on a supplied email address. The new owner action links an open guest case only after identity and permission confirmation and a unique verified email match. Linked customers see upcoming appointments and the current public checklist pinned to their case. Test this on the hosted preview. |
| File retention | Owner sees the oldest upload and can review files beyond the first 100. Permanent deletion still requires explicit confirmation. | Set a retention policy before automating deletion. No duration was assumed. |
| Calendar and communication | Appointments, contact history, Google Calendar handoff, downloadable calendar event and a copyable reminder. | No automated messaging or two-way calendar sync. Production email and Resend remain deferred. |
| Accounting and staff | Internal quotes, approved invoices, payments, refunds, per-invoice CSV statements, reporting and staff records. | Payroll, statutory tax processing and general-ledger accounting remain outside the current implementation. |
| AI and monitoring | Research briefs, dated sources, local guide search, stale content suppression and human review. | No background source crawler, external AI answer provider or automated visa submission. |

## Evidence and release boundary

- The read-only inspection found 22 tracked migrations through the guest enquiry migration. The owner catalogue includes 115 visitor offers with stored source URLs and 10 other in-scope offers without one. The latter now have matching authority links in [the source map](src/authority-links.js). A stored URL takes precedence. The two Australian rows remain in the database and are excluded by the application. The new migration also excludes both offers from anonymous catalogue access. It has only been tested locally.
- The database and the checked-in research snapshot are separate. The 517 live review rows include earlier drafts. Do not reload the snapshot to fill a publication gap.
- The published homepage, Services, Contact, Travel Help, Finder, account, workspace and enquiry paths returned HTTP 200. This proves route availability only. The accepted Lovable project recorded GitHub revision `3576e01`. The published Ask page returned a self-referencing refresh. A new GitHub commit does not automatically refresh that pinned build.
- Earlier testing recorded an owner email sign-in. The browser regression suite simulates authentication, storage and CRM responses. No new live sign-in, email, submission, publication, database write, domain change or workspace transfer took place.
- Before release, refresh the existing isolated Lovable preview from the exact reviewed Git commit. Check the generated directory map, update the shell's pinned test expectation, compare the preview with the six main pages and run authorised hosted account and CRM checks. Keep the owner in control of acceptance, merge and publishing.

## What changed in the GitHub follow-up

- The owner overview calculates missing, current and overdue document lists across all visible services, plus the guidance queue and records needing fresh source checks. Destination links filter the service editor. These counts reflect the connected database after migration.
- Five editable starting points cover US B1/B2 and F-1, Canada visitor, initial study permit and post-graduation work permit routes. [Each starting point links to its authority](src/checklist-drafts.js). Check the applicant, local office and current instructions before saving or approving any version. The remaining services still need individual research. No template creates a database record until saved.
- The database limits new attachments to current published versions for the correct country and purpose. Existing case snapshots stay with staff. Customers see a pinned version only while it remains public and current. Review the service selection when several services share a purpose.
- Run [the release migration](database/release_controls.sql) only on an authorised target after confirming migration history. Verify one synthetic guest case on the hosted preview, including sign-in, account linking, file handling, appointment display and a second account with no access. No hosted change was made in this follow-up.

## Reproducible checks

Run `npm ci`, then build using the preview variables from the GitHub checks. With Chromium available, run `npm run test:browser`. Repeat the build and browser tests with `VITE_SITE_URL` set to a reserved HTTPS test origin in both commands. The preview packaging check is `npm run prepare:preview -- --test` with a blank site URL.

The browser checks include six-page mobile and desktop navigation, a real Canada visitor worksheet PDF, source fallbacks, guest enquiry context, case progress, calendar and statement exports, and expiry handling. The suite now also checks the publication overview, service filter, unsaved suggestion, verified linking and appointment display. The canonical and sitemap check matched all 15 routes. The preview package verified 1,875 files and 514 directory routes. A static scan found no missing local link or asset targets across 1,410 HTML files. The scan checks local file presence, not external source validity or every runtime interaction.
