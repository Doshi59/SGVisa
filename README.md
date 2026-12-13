# SG Global Visa & Travel Hub

Shiksha Guide’s visa and travel preparation hub for Indian passport holders. This is the development branch. Production release is owner-controlled.

See the [13 December review](RELEASE-REVIEW.md) for current scope, live database counts and open release checks. Earlier development reports are historical.

## Local development

1. Use Node.js 22 or newer. Run `npm ci`.
2. Copy `.env.example` to `.env.local` and add the enabled **publishable** key from the SG-Visa-Hub project. Never add a service-role or secret key to a Vite environment variable. The public directory and browser checklist also work without a Supabase connection.
3. Run `npm run dev` for local development, or `npm run build` and `npm run preview` to exercise the build.
4. Leave `VITE_SITE_URL` blank for development previews. Set it to the final HTTPS origin when the owner prepares a production build. The sitemap contains the public top-level routes. Private pages and destination pages with limited indexable content carry noindex metadata.

The build copies the approved Lovable public site from `approved-site/`. The Visa Finder, account, enquiry form, owner workspace, and live service catalogue are additive routes. `npm run build` prepares both parts for a single static host.

## Supabase

Target project: SG-Visa-Hub, `jvbjfodfqtyubnuocbsd`. The base SQL in `database/` is retained. For a new compatible database, apply `initial_secure_core.sql`, `team_permissions.sql`, `single_owner_staff_invitations.sql`, `destinations.sql`, `hub_workflows.sql`, `official_source_review_queue.sql`, `research_editorial_timezone.sql`, `bulk_research_review.sql`, `crm_operations.sql`, `crm_applications.sql`, `crm_document_checklists.sql`, `crm_services.sql`, `crm_customers.sql`, `crm_case_files.sql`, `crm_scheduling.sql`, `crm_billing.sql`, `crm_workflow_templates.sql`, `crm_staff_operations.sql`, `crm_owner_report.sql`, `crm_service_publication.sql` and `staging_public_enquiry.sql`. The optional staging service seeds `staging_visitor_visa_coverage.sql` and `staging_gulf_visitor_coverage.sql` follow the service publication migration. Check migration history first on an existing database. Never rerun staging seeds over owner-maintained data.

Apply [release_controls.sql](database/release_controls.sql) once, after the above migrations and any applicable staging seeds, before using the new workspace and customer screens. On the existing staging schema only this final migration is new. It adds no public content and does not link existing accounts automatically. Run the SQL tests only in the disposable local harness. Do not run fixtures on a connected project.

### Email delivery and team access

- Configure Supabase Auth with a mail sender authorised for staff and public visitor addresses. The built-in sender has restricted recipients. Use the organisation's existing provider if available. Check both the sign-up confirmation and magic link templates for an email code using `{{ .Token }}`. If using a sign-in link during setup, allowlist the actual account redirect URL in Supabase and keep the exact environment origin in the test.
- On the first successful sign-in by `chirag@shikshaguide.in`, the verified account becomes the Super Admin. Staff and researcher access require an invitation created by this owner. The workspace creates a seven-day link for the owner to share privately. Staff sign in with the exact verified email and accept the link. An invitation can be revoked from the workspace. The recipient’s public account is independent of its team access.
- Invite and review operations are checked in the database. Only assigned staff can see their leads and update the stage of their cases. Only the owner can assign an enquiry or case. Visitors can read their own cases and save their own checklist. Guest enquiries require consent. Only the signed-in account with a matching verified email can be recorded as the submitting user.

### CRM operations

The workspace supports searchable enquiries, owner-entered enquiries received through other channels, assigned-staff status updates, case follow-ups, private notes, manual application milestones and outcomes, sourced document checklists, an activity history, and reports using India time. An offline enquiry does not confer access to a visitor account. It requires recorded contact consent before it can be saved.

The reviewed staging project has the CRM migrations through guest intake. Existing cases retain their stages. Activity starts when the migration is applied. Customer profiles support family membership and explicit links to individual applications. The email address of the profile does not give a visitor access to the case. The currently assigned caseworker can view the linked customer’s profile.

On a new database without seed data, the service catalogue starts empty. Only the owner can add it to the Services page item by item, by marking each service active and public. Consulting, government and third-party charges have separate fields.

Notes and tasks are available to the current assigned staff member and the verified owner. They are kept out of the visitor account.

The staging-only CRM checks in `database/test_staging_additions.sql` use the already-confirmed staging owner and roll back their synthetic records. The private file bucket, appointments, contact logs, internal invoicing, workflow templates, and staff records are available on staging.

### Research

See DEVELOPMENT-REPORT.md for verified research coverage and test results. The team workspace accepts dated research snapshots and queues their contents for human review. The app can queue research and generate an AI research brief to copy into an approved tool. Research results are entered with a cited source for review. The approval decision requires the verified owner. Approved content ages out automatically and the owner can withdraw it earlier. An AI provider, scheduled crawling and purchase of services are outside this development setup.

## Prepare a pinned Lovable preview

From a clean checkout with staging settings and the project’s browser publishable key, run `npm run prepare:preview`. This builds a new directory in `preview-output/` named for the commit. The command checks that every HTML page is noindex and verifies each copy. It keeps the home page in `src/site/home.html`, puts the other static files in `public/`, and generates the exact directory map and build record for the existing Lovable shell. Keep the shell middleware and server routes intact. This command creates a local package only. It never accepts or deploys a draft.

For an isolated test with the CI placeholder key, use `npm run prepare:preview -- --test`. Its output is explicitly marked test-only. Use a fresh output directory for each run. Set `VITE_STAGING_DESTINATION_MEDIA=false` only to test a lightweight build without the supplied photography. The default includes the supplied photos and flags in both modes.

## Verification

- `npm run build` checks the bundle and prerenders the public directory and metadata.
- Run `npm run test:database` to create a disposable PostgreSQL instance, replay the schema and execute the four SQL test suites. This also runs before `npm run test:browser`. Supabase Auth and Storage interfaces are local substitutes.
- With the local publishable-key configuration, run `npx playwright install chromium`, then `npm run test:browser`. The browser tests use stubbed Auth/CRM/approval responses for deterministic checks and avoid mailing anyone.
- Run `database/test_hub_workflows.sql` on an isolated database that has no existing account for the owner email. The checks simulate confirmed/unconfirmed identities, test permissions against the actual schema, then roll back. Run `database/test_crm_operations.sql` on the same isolated setup after applying the CRM migrations. A separate inbox check is required to verify real mail delivery and first sign-in before launch.
