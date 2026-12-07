# SG Global Visa & Travel Hub development report

3 December 2026 · Development branch `development/visa-travel-hub` · Supabase `jvbjfodfqtyubnuocbsd`

## Research coverage

The review queue contains 517 drafts. All 249 countries and territories have at least one sourced entry. Visa and travel research each cover 249 destinations. No guidance is public. The final 62 visa and 15 travel entries have been submitted for human review. Some cover permits, return travel or consular procedures rather than a definitive visa eligibility decision. Country coverage does not establish eligibility or full coverage of every travel purpose.

The new snapshot contains 507 drafts. It supplements the ten existing drafts. US and Canadian research includes tourism, business, study, work, family and transit. Additional topics include medical visits or medical costs. The source check date is distinct from the date of any advisory or legal change. Some records concern one island, a particular port, a particular passport or a particular route. Reviewers should preserve those conditions.

The batch uses the Indian Ministry of External Affairs ordinary-passport facility tables and destination or consular sources. Canadian safety advisories are identified as advice to Canadian travellers. They are used as travel context only. The bulk importer always submits guidance for human review. A repeated unchanged import added zero duplicate records.

## Review and testing

Staff can import the JSON snapshot from the research workspace. Reviewers can page through results beyond the former 100-row cap. Signed-in visitors can reopen saved trip checklists from their account. The build and five Chromium tests passed, including the bulk import form. Authenticated browser flows used simulated responses. The database permission suite ran against Supabase inside a rolled-back transaction. The anonymous role could read zero guidance records and could not execute the import function. The Supabase security advisor reported zero findings.

## Staging and remaining work

The designated staging homepage responded with HTTP 200. Its account and workspace routes returned HTTP 404. The served application differs from this development build. Lovable reported a different current commit for the Visa-Shikshaguide project. An authorized way to serve this exact GitHub branch at the existing Lovable URL still needs verification. Browser tests ran against a local build.

The owner has yet to complete the first real email sign-in and approve guidance. Live email delivery and staging role-based journeys remain unverified. No production release, domain change, Resend configuration, paid purchase or Lovable AI editing was performed.

## Reproducing the batch

With the repository dependencies and Playwright Chromium installed, run `node scripts/research-batch.mjs` from the checkout. For an existing Chromium binary, set `SG_TEST_CHROMIUM` to its executable. The script reads the official tables and dated editorial sources and writes `database/research-snapshot.json`. Import that file from the research workspace. Compare any changed advisories with previous drafts during human review. The snapshot and import do not automatically replace previously approved guidance.

## Development progress on 8 December 2026

The development branch includes the public Visa Finder and an owner-controlled Services catalogue. The expanded CRM includes searchable and manually logged enquiries, customer profiles and family groups, private case notes and follow-up tasks, activity history, period reports, application readiness and milestones, and sourced document review checklists. Owners opt in to public visibility per service and maintain separate consulting, government and third-party fee information.

The browser suite exercises the public finder, visitor account, research review, intake, application tracking, checklist review and service visibility with simulated responses. The database permissions suite tested all five CRM migrations inside a rolled-back transaction on the target Supabase schema. Supabase still requires the migrations for the new CRM modules to run in the hosted app.

The hosted homepage returns 200, while the account, team workspace and visa finder return 404. Lovable is serving a different Git revision. First owner login and OTP delivery still need verification. The live knowledge database has 517 records and zero published articles. The agreed owner approval remains required for public guidance.

Remaining business modules include secure document upload and retention, configurable workflows, quotes and invoicing, accounting, HR, calendar and messaging integrations, and broader management reporting. The current build records document requirements and their review status. File handling is a separate unfinished part of the scope.
