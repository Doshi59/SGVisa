import { btree_gist } from '@electric-sql/pglite/contrib/btree_gist';
import { PGlite } from '@electric-sql/pglite';
import { readFile } from 'node:fs/promises';

// Disposable PostgreSQL. Only the Supabase-managed auth and storage interfaces are simulated.
const db = new PGlite({ extensions: { btree_gist } });
let step = 'bootstrap';
async function run(name) {
  step = name;
  await db.exec(await readFile(new URL('../database/' + name + '.sql', import.meta.url), 'utf8'));
  console.log('PASS', name);
}
try {
  await db.exec(`create schema extensions;create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,deleted_at timestamptz);
  create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
  grant usage on schema auth to authenticated,anon;create schema storage;
  create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
  create table storage.objects(id uuid default gen_random_uuid(),bucket_id text,name text);
  alter table storage.objects enable row level security;grant usage on schema storage to authenticated,anon; grant select,insert,delete on storage.objects to authenticated;`);
  for (const name of `initial_secure_core team_permissions single_owner_staff_invitations destinations hub_workflows
    official_source_review_queue research_editorial_timezone bulk_research_review crm_operations crm_applications
    crm_document_checklists crm_services crm_customers crm_case_files crm_scheduling crm_billing crm_workflow_templates
    crm_staff_operations crm_owner_report crm_service_publication staging_visitor_visa_coverage staging_gulf_visitor_coverage
    staging_public_enquiry release_controls client_tracking indian_applicant_routes`.split(/\s+/)) await run(name);
  await run('test_hub_workflows');
  await run('test_crm_operations');
  await db.exec("insert into auth.users values(gen_random_uuid(),'chirag@shikshaguide.in',now(),null)");
  await run('test_staging_additions');
  await run('test_customer_journey');
  await run('account_access');
  await run('test_account_access');
  await db.exec('create table auth.sessions(id uuid primary key,user_id uuid,created_at timestamptz)');
  await run('history_plans');
  await run('test_history_plans');
  await db.exec("reset role; select set_config('request.jwt.claim.sub','',false)");
  await run("study_publication");
  await run("study_launch");
  await run("approved_catalogue_fields");
  await run("visa_review_controls");
  await run("test_visa_review_controls");
  await run("crm_handover_preflight");
  await run("crm_handover");
  await run("test_crm_handover");
  await run("checked_lists");
  await run("test_checked_lists");
  await db.exec("begin; select set_config('request.jwt.claim.sub',(select id::text from auth.users where email='chirag@shikshaguide.in'),true);set local role authenticated;select public.hub_claim_access();commit;");
  await run("test_hosted_rollback");
} catch (error) {
  console.error(step, error.message, error.detail, error.where, error.position);
  process.exitCode = 1;
} finally {
  await db.close();
}
