import { test, expect } from '@playwright/test';

const visitorId = '10000000-0000-4000-8000-000000000003';
const ownerId = '10000000-0000-4000-8000-000000000001';

test('public directory, direct routes, browser checklist and metadata', async ({ page }) => {
  await page.goto('/travel-essentials/');
  await expect(page.locator('#destinations .tile')).toHaveCount(249);
  await page.getByLabel('Region').selectOption('Europe');
  await page.getByRole('searchbox', { name: 'Search destinations' }).fill('aland');
  await expect(page.locator('#destinations .tile')).toHaveCount(1);
  await page.getByRole('link', { name: /Åland Islands/ }).click();
  await expect(page).toHaveURL(/\/travel-essentials\/ax\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Åland Islands');
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex,follow');
  await page.getByLabel('Purpose of travel').selectOption('Tourist / Visitor');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Travel Essentials');
  await page.getByRole('checkbox', { name: 'Passport', exact: true }).check();
  await expect(page.getByText(/1 of \d+ completed/)).toBeVisible();
  await page.reload();
  await expect(page.getByRole('checkbox', { name: 'Passport', exact: true })).toBeChecked();
  await page.getByLabel('Purpose of travel').selectOption('Business');
  await expect(page.getByRole('checkbox', { name: 'Meeting itinerary' })).toBeVisible();
  await expect(page.getByRole('checkbox', { name: 'Passport', exact: true })).not.toBeChecked();
});

test('mobile navigation has no horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  for (const path of ['/', '/visa-guide/', '/travel-essentials/gb/', '/contact/', '/account/']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  }
});

async function mockProject(page, role, extra) {
  const owner = role === 'super_admin';
  const email = owner ? 'chirag@shikshaguide.in' : 'example@example.test';
  const id = owner ? ownerId : visitorId;
  const now = Math.floor(Date.now() / 1000);
  const token = [Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url'),
    Buffer.from(JSON.stringify({ sub: id, role: 'authenticated', exp: now + 3600 })).toString('base64url'), 'test'].join('.');
  const sessionResponse = { access_token: token, refresh_token: 'test-refresh', expires_in: 3600, expires_at: now + 3600, token_type: 'bearer',
    user: { id, email, aud: 'authenticated', role: 'authenticated', email_confirmed_at: new Date().toISOString(), app_metadata: {}, user_metadata: {} } };
  const record = { id: '10000000-0000-4000-8000-000000000099', title: 'Check the official visitor guidance',
    country_code: 'GB', purpose: 'Tourist / Visitor', module: 'visa', content: 'Read the authority’s visitor guidance.',
    source_url: 'https://www.gov.uk/standard-visitor', checked_on: new Date().toISOString().slice(0, 10), status: 'review' };
  let checklist = null;
  // These tests check the browser contract. The SQL regression script checks real database authorization.
  await page.route('https://jvbjfodfqtyubnuocbsd.supabase.co/**', async route => {
    const path = new URL(route.request().url()).pathname;
    const method = route.request().method();
    const reply = json => route.fulfill({ json });
    if (path.endsWith('/rpc/hub_account_access')) return reply([{account_email:'returning@example.test',account_role:'visitor',last_login:'2026-12-14T07:00:00Z'}]);
    if (extra && (method === 'HEAD' || ['hub_release_summary', 'hub_followup_inbox', 'hub_read_reminder', 'hub_client_cases', 'hub_client_tracking', 'hub_client_updates', 'hub_link_verified_client', 'enquiries', 'visa_cases', 'hub_log_enquiry', 'hub_case_tasks', 'hub_case_notes', 'hub_case_activity', 'hub_application_details', 'hub_save_application', 'hub_document_checklist', 'hub_services', 'hub_country_visibility', 'hub_service_checklist_versions', 'hub_save_service_checklist', 'hub_set_service_checklist', 'hub_publish_checked_lists', 'hub_families', 'hub_customers', 'hub_case_applicants', 'hub_link_applicant', 'hub_case_appointments', 'hub_case_quotes', 'hub_issue_case_invoice']
      .includes(path.split('/').at(-1)))) return extra(route, path, method);
    if (path === '/auth/v1/otp') return reply({});
    if (path === '/auth/v1/token') return reply(sessionResponse);
    if (path === '/rest/v1/rpc/hub_claim_access') return reply(role);
    if (path === '/rest/v1/rpc/hub_submit_public_enquiry') return reply(visitorId);
    if (path === '/rest/v1/rpc/hub_review_knowledge') {
      expect(route.request().postDataJSON().p_publish).toBe(true);
      record.status = 'published';
      return reply(null);
    }
    if (path === '/rest/v1/knowledge') return reply(owner ? [record] : []);
    if (path === '/rest/v1/checklists') {
      if (method === 'POST') {
        checklist = { items: route.request().postDataJSON().items };
        return route.fulfill({ status: 201, body: '' });
      }
      return reply(checklist ? [checklist] : []);
    }
    return reply([]);
  });
  return email;
}

async function signIn(page, email) {
  await page.goto('/account/');
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password',{exact:true}).fill('sample-only-password');
  await page.getByRole('button',{name:'Sign in',exact:true}).click();
  await expect(page.getByText('Signed in as ' + email + '.')).toBeVisible();
}

test('visitor can sign in by password, save to their account and submit an enquiry', async ({ page }) => {
  const email = await mockProject(page, 'visitor');
  await signIn(page, email);
  await page.goto('/travel-essentials/gb/');
  await page.getByRole('checkbox', { name: 'Passport', exact: true }).check();
  await expect(page.getByText('Saved to your account.')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('checkbox', { name: 'Passport', exact: true })).toBeChecked();
  await page.goto('/enquire/');
  await page.getByLabel('Your name').fill('Test Visitor');
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Shiksha Guide may contact me').check();
  await page.getByRole('button', { name: 'Send enquiry' }).click();
  await expect(page.getByText('Enquiry received.')).toBeVisible();
  await page.goto('/workspace/');
  await expect(page.getByText('Sign in with your authorised team email.')).toBeVisible();
});

test('owner sees CRM, review and invitations and approval sends the correct decision', async ({ page }) => {
  const email = await mockProject(page, 'super_admin');
  await signIn(page, email);
  await page.getByRole('link', { name: 'Open team workspace' }).click();
  await expect(page.getByRole('heading', { name: 'CRM enquiries' })).toBeVisible();
  await page.getByRole('link',{name:'Sign-ins'}).click();
  await expect(page.locator('#signin-list')).toContainText('returning@example.test');
  await expect(page.getByRole('heading', { name: 'Team invitations' })).toBeVisible();
  await page.getByRole('button', { name: 'Approve guidance' }).click();
  await expect(page.getByRole('button', { name: 'Withdraw guidance' })).toBeVisible();
});
test('owner can submit a research snapshot for human review', async ({ page }) => {
  await signIn(page, await mockProject(page, 'super_admin'));
  await page.goto('/workspace/');
  const batch = [{ code: 'CA', checked_on: '2026-12-03', drafts: [] }];
  await page.getByLabel('Research snapshot (JSON)').setInputFiles({ name: 'batch.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(batch)) });
  const sent = page.waitForRequest(request => request.url().endsWith('/rpc/hub_import_research'));
  await page.getByRole('button', { name: 'Import for review' }).click();
  expect((await sent).postDataJSON()).toEqual({ batch });
  await expect(page.getByText('Changes saved.')).toBeVisible();
});

test('visa finder filters destinations and preserves purpose across both guide links', async ({ page }) => {
  await mockOffers(page);
  await page.goto('/visa-finder/');
  await expect(page.getByRole('heading', { name: 'Which documents do you need?' })).toBeVisible();
  await expect(page.locator('#finder-results article')).toHaveCount(2);
  await page.getByLabel('Region').selectOption('North America');
  await page.getByRole('searchbox', { name: 'Search destination' }).fill('United States');
  await expect(page.locator('#finder-results article')).toHaveCount(1);
  const card = page.locator('#finder-results').locator('article');
  await expect(card).toContainText('United States');
  await page.getByLabel('Purpose of travel').selectOption('Student');
  await expect(card.getByRole('link', { name: 'Visa guidance' }))
    .toHaveAttribute('href', '/visa-guide/us/?purpose=Student');
  await expect(card.getByRole('link', { name: 'Travel checklist' }))
    .toHaveAttribute('href', '/travel-essentials/us/?purpose=Student');
  await page.reload();
  await expect(page.getByLabel('Purpose of travel')).toHaveValue('Student');
  await page.getByRole('searchbox', { name: 'Search destination' }).fill('does not exist');
  await expect(page.locator('#finder-count')).toContainText('No matching destinations');
  await expect(page.locator('#finder-results article')).toHaveCount(0);
});

test('visa finder fits a small mobile viewport', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/visa-finder/');
  await expect(page.getByRole('heading', { name: 'Which documents do you need?' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
});

test('owner can filter enquiries, log an offline lead and track an assigned case', async ({ page }) => {
  const caseId = '10000000-0000-4000-8000-000000000010';
  const leadId = '10000000-0000-4000-8000-000000000011';
  const taskId = '10000000-0000-4000-8000-000000000012';
  const created = '2026-12-03T05:00:00Z';
  const lead = { id: leadId, name: 'Test Applicant', email: 'applicant@example.test', public_intake: true, consent: true,
    country_code: 'GB', purpose: 'Tourist / Visitor', status: 'new', created_at: created };
  const visaCase = { id: caseId, enquiry_id: leadId, stage: 'documents', created_at: created };
  let note;
  let task;
  let manual;
  let application;
  let documentRequirement;
  let family;
  let customer;
  let applicant;
  let filter;
  const email = await mockProject(page, 'super_admin', async (route, path, method) => {
    const url = new URL(route.request().url());
    const reply = json => route.fulfill({ json });
    if (method === 'HEAD') return route.fulfill({ status: 200, headers: { 'Content-Range': '*/0' } });
    if (path === '/rest/v1/enquiries') {
      if (url.searchParams.has('or')) filter = url.searchParams.get('or');
      return reply([lead]);
    }
    if (path === '/rest/v1/rpc/hub_link_verified_client') {
      expect(route.request().postDataJSON()).toEqual({p_case:caseId,p_confirmed:true});
      visaCase.client_id = visitorId;
      return reply(null);
    }
    if (path === '/rest/v1/visa_cases') return reply([visaCase]);
    if (path === '/rest/v1/rpc/hub_log_enquiry') {
      manual = route.request().postDataJSON();
      return reply(leadId);
    }
    if (path === '/rest/v1/hub_case_tasks') {
      if (method === 'POST') {
        task = { id: taskId, ...route.request().postDataJSON(), completed_at: null };
        return route.fulfill({ status: 201, body: '' });
      }
      if (method === 'PATCH') {
        task.completed_at = route.request().postDataJSON().completed_at;
        return reply({ id: taskId });
      }
      return reply(task && (!url.searchParams.has('completed_at') || task.completed_at === null) ? [task] : []);
    }
    if (path === '/rest/v1/hub_case_notes') {
      if (method === 'POST') {
        note = { ...route.request().postDataJSON(), created_by: ownerId, created_at: created, id: taskId };
        return route.fulfill({ status: 201, body: '' });
      }
      return reply(note ? [note] : []);
    }
    if (path === '/rest/v1/rpc/hub_save_application') {
      const { p_details, p_version } = route.request().postDataJSON();
      expect(p_version).toBe(application?.version ?? 0);
      application = { ...p_details, version: p_version + 1 };
      return reply(application.version);
    }
    if (path === '/rest/v1/hub_application_details') return reply(application ? [application] : []);
    if (path === '/rest/v1/hub_families') {
      if (method === 'POST') {
        family = { id: '10000000-0000-4000-8000-000000000030', ...route.request().postDataJSON() };
        return route.fulfill({ status: 201, body: '' });
      }
      return reply(family ? [family] : []);
    }
    if (path === '/rest/v1/hub_customers') {
      if (method === 'POST') {
        customer = { id: '10000000-0000-4000-8000-000000000031', ...route.request().postDataJSON() };
        return route.fulfill({ status: 201, body: '' });
      }
      return reply(customer ? [customer] : []);
    }
    if (path === '/rest/v1/hub_case_applicants') return reply(applicant ? [{ customer_id: applicant }] : []);
    if (path === '/rest/v1/rpc/hub_link_applicant') {
      const { p_case, p_customer } = route.request().postDataJSON();
      expect(p_case).toBe(caseId);
      applicant = p_customer;
      return reply(null);
    }
    if (path === '/rest/v1/hub_document_checklist') {
      if (method === 'POST') {
        documentRequirement = { ...route.request().postDataJSON(), id: taskId, status: 'pending' };
        return route.fulfill({ status: 201, body: '' });
      }
      if (method === 'PATCH') {
        documentRequirement.status = route.request().postDataJSON().status;
        return reply({ id: taskId });
      }
      return reply(documentRequirement ? [documentRequirement] : []);
    }
    if (path === '/rest/v1/hub_case_activity') return reply([{ id: taskId, action: 'opened',
      actor_id: ownerId, created_at: created }]);
    return reply([]);
  });
  await signIn(page, email);
  await page.goto('/workspace/');
  await page.getByLabel('Search enquiries').fill('test applicant');
  await page.getByRole('button', { name: 'Filter enquiries' }).click();
  await expect(page).toHaveURL(/search=test\+applicant/);
  await expect(page.getByRole('heading', { name: 'CRM reports' })).toBeVisible();
  expect(filter).toContain('test applicant');
  await page.getByText('Log an enquiry received elsewhere').click();
  await page.getByLabel('Customer name').fill('Offline Applicant');
  await page.getByLabel('Customer email').fill('offline@example.test');
  await page.getByLabel('Lead source').selectOption('whatsapp');
  await page.getByLabel('The customer agreed').check();
  await page.getByRole('button', { name: 'Log enquiry' }).click();
  await expect(page.getByText('Changes saved.')).toBeVisible();
  expect(manual).toMatchObject({ p_source: 'whatsapp', p_consent: true, p_email: 'offline@example.test' });
  await page.getByText('Add a family group', { exact: true }).click();
  await page.getByLabel('Family name or reference').fill('Test household');
  await page.getByRole('button', { name: 'Save family' }).click();
  await expect(page.getByText('Changes saved.')).toBeVisible();
  await page.getByText('Add a customer', { exact: true }).click();
  await page.getByLabel('Customer full name').fill('Household Applicant');
  await page.getByRole('combobox', { name: /^Family group/ }).selectOption(family.id);
  await page.getByLabel('Family relationship').selectOption('primary');
  await page.getByRole('button', { name: 'Save customer' }).click();
  await expect(page.getByText('Household Applicant', { exact: true })).toBeVisible();
  expect(customer.family_id).toBe(family.id);
  await page.getByRole('link', { name: 'Open case workspace' }).click();
  const details = page.locator('#case-workspace');
  await expect(details.getByText(/Case opened · You/)).toBeVisible();
  await details.getByLabel(/I confirmed the customer/).check();
  await details.getByRole('button',{name:'Link verified account'}).click();
  await expect(details.getByText('Verified account linked.')).toBeVisible();
  await details.getByLabel('Linked customer').selectOption(customer.id);
  await details.getByRole('button', { name: 'Save applicant link' }).click();
  await expect(details.locator('p').getByText('Household Applicant', { exact: true })).toBeVisible();
  expect(applicant).toBe(customer.id);
  await details.getByLabel('Passport country').selectOption('IN');
  await details.getByLabel('Official application reference').fill('TEST-GB-1');
  await details.getByRole('button', { name: 'Save application details' }).click();
  await expect(page.getByText('Changes saved.')).toBeVisible();
  await expect(details.getByLabel('Official application reference')).toHaveValue('TEST-GB-1');
  expect(application).toMatchObject({ passport_country: 'IN', official_reference: 'TEST-GB-1', version: 1 });
  await details.getByText('Add a document requirement').click();
  await details.getByLabel('Required document').fill('Travel itinerary');
  await details.getByLabel('Official checklist source').fill('https://www.gov.uk/standard-visitor');
  await details.getByLabel('Source checked on').fill('2026-12-03');
  await details.getByLabel('Source version or date').fill('2026-12-03');
  await details.getByRole('button', { name: 'Add requirement' }).click();
  await details.getByLabel('Review status for Travel itinerary').selectOption('verified');
  await details.getByRole('button', { name: 'Save review status' }).click();
  await expect(page.getByText('Changes saved.')).toBeVisible();
  expect(documentRequirement).toMatchObject({ case_id: caseId, status: 'verified', source_version: '2026-12-03' });
  const casePDF=details.locator("[data-doc-action=mail]").first();
  const report=page.waitForEvent("download");
  await casePDF.click();
  await report;
  await expect(details.locator("[data-export-result] a").first()).toHaveAttribute("href",/^mailto:\?subject=/);
  await details.getByLabel('Task', { exact: true }).fill('Check documents');
  await details.getByLabel('Due date').fill('2026-12-31');
  await details.getByRole('button', { name: 'Add task' }).click();
  await expect(details.getByText('Check documents')).toBeVisible();
  expect(task).toMatchObject({ case_id: caseId, due_on: '2026-12-31' });
  await details.getByRole('button', { name: 'Mark complete' }).click();
  await expect(details.getByText(/Completed/)).toBeVisible();
  await details.getByLabel('Note', { exact: true }).fill('Customer confirmed the appointment');
  await details.getByRole('button', { name: 'Add note' }).click();
  await expect(details.getByText('Customer confirmed the appointment')).toBeVisible();
});

test('owner controls which service entries appear on the public Services page', async ({ page }) => {
  const records = [];
  let countryVisible = true;
  let versions = [];
  const email = await mockProject(page, 'super_admin', async (route, path, method) => {
    if (method === 'HEAD') return route.fulfill({ status: 200, headers: { 'Content-Range': '*/0' } });
    if (path === '/rest/v1/hub_country_visibility') {
      if (method === 'POST') { countryVisible = route.request().postDataJSON().visible; return route.fulfill({ status: 201 }); }
      return route.fulfill({ json: countryVisible ? [{ country_code: 'CA', visible: true }] : [] });
    }
    if (path === '/rest/v1/rpc/hub_save_service_checklist') {
      const body = route.request().postDataJSON();
      versions = [{ id: visitorId, service_id: body.p_service, version: 1, state: 'draft', items: body.p_items, source_url: body.p_source }];
      return route.fulfill({ json: visitorId });
    }
    if (path === '/rest/v1/rpc/hub_set_service_checklist') {
      if (route.request().postDataJSON().p_publish) versions[0].state = 'published';
      return route.fulfill({ json: null });
    }
    if (path === '/rest/v1/hub_service_checklist_versions') {
      return route.fulfill({ json: route.request().url().includes('state=eq.published') ? versions.filter(v => v.state === 'published') : versions });
    }
    if (path !== '/rest/v1/hub_services') return route.fulfill({ json: [] });
    if (method === 'POST') {
      records.push({ id: '10000000-0000-4000-8000-000000000020', ...route.request().postDataJSON() });
      return route.fulfill({ status: 201, body: '' });
    }
    if (method === 'PATCH') {
      Object.assign(records[0], route.request().postDataJSON());
      return route.fulfill({ json: { id: records[0].id } });
    }
    const params = new URL(route.request().url()).searchParams;
    return route.fulfill({ json: params.get('public_visible') === 'eq.true'
      ? records.filter(record => record.active && record.public_visible) : records });
  });
  await signIn(page, email);
  await page.goto('/workspace/');
  const catalogue = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Service catalogue' }) });
  await catalogue.getByText('Add a service', { exact: true }).click();
  await catalogue.getByLabel('Service name').fill('Visa consultation');
  await catalogue.locator('details[open] select[name="country_code"]').selectOption('CA');
  await catalogue.getByLabel('Included support').fill('A review of your preparation checklist.');
  await expect(catalogue.getByLabel('Consulting fee')).toHaveCount(0);
  await catalogue.getByRole('button', { name: 'Save service' }).click();
  await expect(catalogue.getByText('Visa consultation · CA · Inactive')).toBeVisible();
  await page.goto('/service-catalogue/');
  await expect(page.getByText('Contact Shiksha Guide to check which services are available')).toBeVisible();
  await page.goto('/workspace/');
  await catalogue.getByText('Visa consultation · CA · Inactive').click();
  const edit = catalogue.locator('details[open]').filter({ has: page.getByText('Visa consultation · CA · Inactive') });
  await edit.getByLabel('Service is active').check();
  await edit.getByLabel('Show service on the public website').check();
  await edit.getByRole('button', { name: 'Save service' }).click();
  await expect(catalogue.getByText('Visa consultation · CA · Public')).toBeVisible();
  await page.goto('/service-catalogue/');
  await expect(page.getByRole('heading', { name: 'Visa consultation' })).toBeVisible();
  await expect(page.getByText('Contact us for the latest visa fees and applicable charges.')).toBeVisible();
  await page.getByText('Enquire About Visa Fees').click();
  await expect(page.getByRole('dialog').locator('[name=country]')).toHaveValue('CA');
  await expect(page.getByRole('dialog').locator('textarea')).toHaveValue(/latest visa fees/);
  await page.goto('/workspace/');
  await catalogue.getByText('Visa consultation · CA · Public').click();
  await catalogue.getByText('Create checklist draft', { exact: true }).click();
  await catalogue.getByLabel('Official source URL').fill('https://www.canada.ca/');
  await catalogue.getByLabel('Documents, one per line').fill('Passport\nApplication forms');
  await catalogue.getByRole('button', { name: 'Save checklist draft' }).click();
  await expect(page.getByText('Changes saved.')).toBeVisible();
  await catalogue.getByText('Visa consultation · CA · Public').click();
  await catalogue.getByText('Checklist version 1 · draft').click();
  await catalogue.getByRole('button', { name: 'Publish reviewed checklist' }).click();
  await expect(page.getByText('Changes saved.')).toBeVisible();
  await page.goto('/service-catalogue/');
  await page.getByText('Visa application checklist', { exact: true }).click();
  await expect(page.getByText('Application forms')).toBeVisible();
  await page.goto('/workspace/');
  await catalogue.getByText('Show or hide a destination', { exact: true }).click();
  const visibility = catalogue.locator('form[data-task-form="service-country-visibility"]');
  await visibility.getByLabel('Destination').selectOption('CA');
  await visibility.getByLabel('Website visibility').selectOption('hide');
  await visibility.getByRole('button', { name: 'Save visibility' }).click();
  await expect.poll(() => countryVisible).toBe(false);
  await page.goto('/service-catalogue/');
  await expect(page.getByRole('heading', { name: 'Visa consultation' })).toHaveCount(0);
});


test('owner opens private CRM with password and no sign-in email', async ({page})=>{
  const email = await mockProject(page,'super_admin');
  await page.goto('/workspace/');
  await expect(page.getByText(/Only the Super Admin/)).toBeVisible();
  await expect(page.locator('footer,nav,[data-theme]')).toHaveCount(0);
  await expect(page.getByRole('button',{name:/Email me/})).toHaveCount(0);
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password',{exact:true}).fill('sample-only-password');
  await page.getByRole('button',{name:'Sign in',exact:true}).click();
  await expect(page.getByRole('heading',{name:'CRM enquiries'})).toBeVisible();
});

test('case workspace records a private file, an appointment, and approved billing', async ({ page }) => {
  const caseId = '10000000-0000-4000-8000-000000000701';
  const itemId = '10000000-0000-4000-8000-000000000702';
  const invoiceId = '10000000-0000-4000-8000-000000000703';
  const created = '2026-12-03T00:00:00Z';
  let files = [];
  const appointments = [];
  const quotes = [];
  const email = await mockProject(page, 'super_admin', async (route, path, method) => {
    const json = value => route.fulfill({ json: value });
    if (path === '/rest/v1/visa_cases') return json([{ id: caseId, stage: 'assessment', created_at: created }]);
    if (path === '/rest/v1/hub_case_appointments' && method === 'POST') {
      appointments.push({ ...route.request().postDataJSON(), id: itemId, state: 'scheduled' });
      return route.fulfill({ status: 201, body: '' });
    }
    if (path === '/rest/v1/hub_case_appointments') return json(appointments);
    if (path === '/rest/v1/hub_case_quotes' && method === 'POST') {
      quotes.push({ ...route.request().postDataJSON(), id: itemId, state: 'draft', hub_case_invoices: [] });
      return route.fulfill({ status: 201, body: '' });
    }
    if (path === '/rest/v1/hub_case_quotes') return json(quotes);
    if (path === '/rest/v1/rpc/hub_issue_case_invoice') {
      expect(route.request().postDataJSON()).toEqual({ p_quote: itemId });
      quotes[0].hub_case_invoices = [{ id: invoiceId, invoice_number: 1, total: 15000, hub_invoice_receipts: [] }];
      return json(invoiceId);
    }
    if (method === 'HEAD') return route.fulfill({ status: 200, headers: { 'Content-Range': '*/0' } });
    return json([]);
  });
  await page.route('https://jvbjfodfqtyubnuocbsd.supabase.co/storage/v1/**', async route => {
    const path = new URL(route.request().url()).pathname;
    const method = route.request().method();
    if (path.endsWith('/list/visa-case-files')) return route.fulfill({ json: files });
    if (method === 'POST') {
      const name = path.split('/').at(-1);
      expect(name).toMatch(/_Test-document\.pdf$/);
      files = [{ id: itemId, name, created_at: created }];
      return route.fulfill({ json: { Key: 'visa-case-files/' + caseId + '/' + name } });
    }
    return route.fulfill({ status: 404, body: '' });
  });
  await signIn(page, email);
  await page.goto('/workspace/?case=' + caseId);
  const panel = page.locator('#case-workspace');
  await panel.getByLabel('Document label').fill('Test document');
  await panel.getByLabel('Document file').setInputFiles({ name:'test.pdf', mimeType:'application/pdf', buffer:Buffer.from('%PDF-staging-test') });
  await panel.getByRole('button', { name: 'Upload private file' }).click();
  await expect(panel.getByText('Test-document.pdf')).toBeVisible();
  await panel.getByText('Schedule an appointment', { exact:true }).click();
  await panel.getByLabel('Start (IST)').fill('2026-12-12T10:00');
  await panel.getByLabel('End (IST)').fill('2026-12-12T10:30');
  await panel.getByRole('button', { name: 'Add appointment' }).click();
  await expect(panel.getByRole('link', { name: 'Open in Google Calendar' })).toHaveAttribute('href', /20261212T043000Z/);
  await panel.getByText('Add a quotation', { exact:true }).click();
  await panel.getByLabel('Quotation title').fill('Test quote');
  await panel.getByLabel('Third-party charges (INR)').fill('100');
  await panel.getByLabel('Government fees (INR)').fill('50');
  await panel.getByRole('button', { name: 'Save quote' }).click();
  await expect(panel.getByText('Test quote')).toBeVisible();
  await panel.getByLabel('Record customer approval').check();
  await panel.getByRole('button', { name: 'Create internal invoice' }).click();
  await expect(panel.getByRole('heading', { name: 'Internal invoice 1' })).toBeVisible();
  await expect(panel.getByText(/Outstanding.*150/)).toBeVisible();
  const event = decodeURIComponent(await panel.getByText('Download calendar event').getAttribute('href'));
  expect(event).toContain('DTSTART:20261212T043000Z');
  expect(event).not.toContain(caseId);
  await expect(panel.getByLabel('Appointment reminder')).toHaveValue(/IST/);
  const statement = decodeURIComponent(await panel.getByText('Download statement (CSV)').getAttribute('href'));
  expect(statement).toContain('Balance (INR)');
  expect(statement).toContain('"150","150"');
  expect(statement).not.toContain(caseId);
});

async function mockOffers(page) {
  const offers = [
    { id: ownerId, title: 'B1/B2 visitor visa', country_code: 'US', purpose: 'Tourist / Visitor' },
    { id: visitorId, title: 'F-1 student visa', country_code: 'US', purpose: 'Student' },
    { id: '10000000-0000-4000-8000-000000000005', title: 'Dubai visitor visa', country_code: 'AE', purpose: 'Tourist / Visitor' },
  ];
  await page.route('https://jvbjfodfqtyubnuocbsd.supabase.co/rest/v1/**', route => {
    const path = new URL(route.request().url()).pathname;
    const json = path.endsWith('/hub_services') ? offers : path.endsWith('/hub_country_visibility') ?
      ['US','AE'].map(country_code => ({ country_code, visible: true })) : [];
    return route.fulfill({json});
  });
}

test('approved Lovable pages retain their content, artwork and original navigation', async ({ page }) => {
  await mockOffers(page);
  await page.goto('/');
  const initialHome = await (await page.request.get('/')).text();
  expect(initialHome).toContain('travelling next?');
  expect(initialHome).not.toContain('Explore the workspace in 3D');
  await expect(page.getByRole('heading',{level:1})).toContainText('travelling next?');
  await expect(page.locator('header img.sg-logo')).toHaveAttribute('src','/assets/sg-logo.png');
  await expect(page.locator('header nav a.navigation-link')).toHaveCount(6);
  await expect(page.locator('header').getByRole('link', { name: 'Travel Help' })).toHaveAttribute('href', '/travel-essentials/');
  await expect(page.locator('#sg-departure img').first()).toHaveJSProperty('naturalWidth',1536);
  await expect(page.locator('canvas[data-engine]')).toHaveCount(0);
  await expect(page.getByRole('link',{name:'Client account',exact:true})).toHaveAttribute('href','/account/');
  await page.goto('/student-plan.html');
  await expect(page.getByRole('heading',{level:1})).toContainText(/My study plan/i);
  await page.goto('/checklist/');
  await expect(page.locator('script[src="checklist-download.js"]')).toHaveCount(1);
  expect((await page.request.get('/assets/checklist-jspdf.js')).ok()).toBe(true);
  await page.goto('/about/');
  await expect(page.getByRole('heading',{level:1})).toContainText('The people');
  await page.goto('/services/');
  await expect(page.locator('main')).toContainText(/Student|Visitor|Business/);
  await expect(page.getByRole('link',{name:'Available services and fees',exact:true})).toHaveAttribute('href','/service-catalogue/');
  const catalogue = page.locator('#find-services');
  await catalogue.getByRole('button', { name: 'By visa type' }).click();
  await catalogue.getByRole('button', { name: 'Study', exact: true }).click();
  await expect(catalogue.locator('.sx-country-grid img')).toHaveCount(1);
  await catalogue.getByRole('link', { name: 'United States Study' }).click();
  await expect(page.getByRole('heading', { name: 'F-1 student visa' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Dubai visitor visa' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Enquire about F-1 student visa' })).toHaveAttribute('href', /country=US/);
  await expect(page.locator('iframe[title="Search Shiksha Guide visa services"]')).toHaveCount(0);
  await page.goto('/services/');
  await catalogue.getByRole('button', { name: 'By country' }).click();
  await catalogue.getByLabel('Region').selectOption('Asia');
  await catalogue.getByRole('searchbox').fill('Dubai');
  await expect(catalogue.locator('.sx-country-grid a')).toHaveCount(1);
  await catalogue.locator('.sx-country-grid a').click();
  await expect(page.getByRole('heading', { name: 'Dubai visitor visa' })).toBeVisible();
});

test('staging finder displays flags only for destinations with matching services', async ({ page }) => {
  await mockOffers(page);
  await page.goto('/visa-finder/');
  await expect(page.locator('#finder-results img')).toHaveCount(2);
  await page.getByRole('searchbox',{name:'Search destination'}).fill('United States');
  const flag=page.locator('#finder-results img');
  await expect(flag).toHaveAttribute('src','/staging-destination-media/flags/us.svg');
  await flag.scrollIntoViewIfNeeded();
  await expect.poll(()=>flag.evaluate(img=>img.naturalWidth)).toBeGreaterThan(0);
  await page.getByRole('searchbox',{name:'Search destination'}).fill('Singapore');
  await expect(flag).toHaveCount(0);
});

test('landmark photos are credited on country pages and omitted for unverified destinations', async ({ page }) => {
  for (const path of ['/visa-us.html','/visa-guide/us/','/travel-essentials/us/']) {
    await page.goto(path);
    const figure=page.locator('.stage-landmark');
    await expect(figure.locator('small')).toBeHidden();
    await figure.scrollIntoViewIfNeeded();
    await expect.poll(()=>figure.locator('img').evaluate(img=>img.naturalWidth)).toBeGreaterThan(0);
  }
  await page.goto('/visa-ar.html');
  const argentina=page.locator('#destination-landmark');
  await expect(argentina.locator('img')).toBeVisible();
  await page.goto('/photo-credits.html');
  await expect(page.locator('main')).toContainText('Andrew Maiman');
  await expect(page.locator('main')).toContainText('Perito Moreno Glacier');
  await page.goto('/visa-guide/ax/');
  await expect(page.locator('.stage-landmark')).toHaveCount(0);
});

test('Indian passport entry lists separate exemptions, arrival visas and advance authorisations', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.setFixedTime(new Date('2026-12-13T10:00:00+05:30'));
  await page.goto('/travel-essentials/');
  await page.getByRole('link', { name: 'Search the Indian passport entry lists' }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  expect(await page.locator('.entry-options .table-scroll').evaluateAll(tables => tables.every(table => table.scrollWidth === table.clientWidth))).toBe(true);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Indian passports');
  const search = page.getByRole('searchbox', { name: 'Search destination' });
  await search.fill('Thailand');
  await expect(page.getByRole('row', { name: /Thailand/ })).toContainText('Up to 30 days');
  await expect(page.getByRole('row', { name: /Thailand/ }).getByRole('link', {name:'Trip checklist'})).toHaveAttribute('href', '/travel-essentials/th/');
  await page.getByLabel('Entry type').selectOption('arrival');
  await expect(page.getByRole('row', { name: /Thailand/ })).toHaveCount(0);
  await search.fill('Maldives');
  await expect(page.getByRole('row', { name: /Maldives/ })).toContainText('IMUGA');
  await search.fill('Sri Lanka');
  await expect(page.getByRole('row', { name: /Sri Lanka/ })).toHaveCount(0);
  await page.getByLabel('Entry type').selectOption('other');
  await expect(page.getByRole('row', { name: /Sri Lanka/ })).toContainText('Apply before arrival');
  await page.clock.setFixedTime(new Date('2027-01-01T02:00:00+05:30'));
  await page.getByLabel('Entry type').selectOption('free');
  await search.fill('Malaysia');
  await expect(page.getByRole('row', { name: /Malaysia/ })).toHaveCount(0);
  await page.getByLabel('Entry type').selectOption('regular');
  await expect(page.getByRole('row', { name: /Malaysia/ })).toContainText('1 January 2027');
  await page.clock.setFixedTime(new Date('2027-03-10T10:00:00+05:30'));
  await search.fill('Thailand');
  await expect(page.locator('#entry-results')).toContainText('due for a fresh source check');
  await expect(page.locator('#entry-results table')).toHaveCount(0);
});

test('Explore footer stacks the heading and links on desktop and mobile', async ({ page }) => {
  for (const width of [1440, 375]) {
    await page.setViewportSize({ width, height: 850 });
    for (const path of ['/', '/services.html']) {
      await page.goto(path);
      const explore = page.locator('.footgrid > :nth-child(2)');
      await expect(explore).toBeVisible();
      const positions = await explore.locator(':scope > b, :scope > a, :scope > button').evaluateAll(items =>
        items.map(item => {
          const { top, bottom, left } = item.getBoundingClientRect();
          return { top, bottom, left };
        }));
      expect(positions).toHaveLength(7);
      for (let i = 1; i < positions.length; i++) {
        expect(positions[i].top - positions[i - 1].bottom).toBeGreaterThanOrEqual(4);
        expect(positions[i].left).toBe(positions[0].left);
        expect(positions[i].bottom - positions[i].top).toBeGreaterThanOrEqual(44);
      }
    }
  }
});

test('Finder flags open country results and legacy country pages filter services inline', async ({ page }) => {
  await mockOffers(page);
  await page.goto('/visa-finder/');
  await page.getByRole('button', { name: 'Study', exact: true }).click();
  const match = page.locator('#finder-results .finder-card-heading');
  await expect(match).toHaveCount(1);
  await expect(match).toHaveAccessibleName(/United States/);
  await match.click();
  await expect(page.locator('.sx-offers').getByRole('heading', { name: 'F-1 student visa' })).toBeVisible();
  await expect(page.locator('.sx-offers article')).toHaveCount(1);
  await page.goto('/visa-us.html');
  const offers = page.locator('[data-country-catalogue]');
  await expect(page.locator('iframe')).toHaveCount(0);
  await expect(offers.getByRole('heading', { name: 'Visa services for United States' })).toBeVisible();
  await expect(offers.locator('article')).toHaveCount(2);
  await offers.getByRole('button', { name: 'Visitor', exact: true }).click();
  await expect(offers.locator('article')).toHaveCount(1);
  await expect(offers.getByRole('heading', { name: 'B1/B2 visitor visa' })).toBeVisible();
});

test('guests enquire from a service without signing in or losing context', async ({ page }) => {
  await mockOffers(page);
  await page.route('**/rest/v1/rpc/hub_submit_public_enquiry', route => route.fulfill({ status: 204 }));
  await page.goto('/visa-us.html');
  const offer = page.getByRole('link', { name: 'Enquire about B1/B2 visitor visa' });
  await offer.click();
  const form = page.getByRole('dialog');
  await expect(form).toContainText('United States · B1/B2 visitor visa');
  await form.getByLabel('Your name').fill('Example Traveller');
  await form.getByLabel('Email address').fill('traveller@example.test');
  await form.getByLabel('Shiksha Guide may contact me').check();
  const sent = page.waitForRequest('**/rest/v1/rpc/hub_submit_public_enquiry');
  await form.getByRole('button', { name: 'Send enquiry' }).click();
  expect((await sent).postDataJSON()).toMatchObject({ p_country: 'US', p_purpose: 'Tourist / Visitor', p_email: 'traveller@example.test', p_message: 'Service: B1/B2 visitor visa' });
  await expect(form.getByRole('status')).toContainText('Enquiry received');
  await form.getByRole('button', { name: 'Close enquiry' }).click();
  await expect(offer).toBeFocused();
  await expect(page).toHaveURL(/\/visa-us\.html$/);
  await page.goto('/enquire/?country=US&purpose=Student');
  await expect(page.getByRole('heading', { name: 'Send a visa enquiry' })).toBeVisible();
  await expect(page.getByLabel('Email address')).toBeVisible();
});

test('Contact stays inside the hub and service checklists keep the visa context', async ({ page }) => {
  await mockOffers(page);
  await page.goto('/contact.html');
  const nav = page.locator('header nav');
  await expect(nav.locator('.navigation-link')).toHaveText(['Home','About Us','Services','Visa Guide & Checklist','Travel Help','Contact Us']);
  await expect(nav.getByRole('link', { name:'Contact Us' })).toHaveAttribute('aria-current','page');
  await expect(page.getByRole('heading', { name: 'Have a visa question?' })).toBeVisible();
  await expect(page.getByLabel('Email address')).toBeVisible();
  await expect(page.locator('main a[href^="http"]:not([href="https://wa.me/919924619959"]), footer a[href^="http"]:not(.sg-map)')).toHaveCount(0);
  await page.goto('/visa-us.html');
  const student = page.locator('.sx-offers article').filter({ has:page.getByRole('heading', {name:'F-1 student visa'}) });
  await student.getByText('Visa application checklist').click();
  await expect(student.getByRole('link',{name:'Ask for the document checklist'})).toHaveAttribute('href', /purpose=Student/);
  await expect(student.getByRole('link',{name:'Travel preparation checklist'})).toHaveAttribute('href','/travel-essentials/us/?purpose=Student');
});

test('public header stays consistent and Services lists the available visa types', async ({ page }) => {
  await mockOffers(page);
  await page.setViewportSize({ width: 390, height: 844 });
  const labels = ['Home','About Us','Services','Visa Guide & Checklist','Travel Help','Contact Us'];
  for (const route of ['/', '/services.html', '/visa-finder/', '/travel-essentials/', '/guides.html', '/contact.html']) {
    await page.goto(route);
    const header = page.locator('header.hubnav');
    const menu = header.getByRole('button', { name: 'Open menu' });
    await expect(menu).toBeVisible();
    await menu.click();
    await expect(menu).toHaveAttribute('aria-expanded', 'true');
    await expect(header.locator('nav .navigation-link')).toHaveText(labels);
  }
  await page.goto('/services.html');
  const overview = page.locator('#visa-service-list');
  const card=overview.locator('.sg-service-card').filter({hasText:'United States'});
  await expect(card).toContainText('Study');
  await expect(card.getByText('View visa details')).toHaveAttribute('href','/visa-guide/us/');

});

test('independent review pages filter by destination and flag stale sources', async ({page}) => {
  await signIn(page, await mockProject(page,'super_admin'));
  await page.route('**/rest/v1/knowledge?*', route => {
    const query = new URL(route.request().url()).searchParams;
    const country = query.get('country_code');
    const rows = Array.from({ length: query.get('offset') === '25' ? 1 : 26 }, (_,i) => ({
      id:'record-' + i, country_code:'CA', title:'Source ' + (i + 1), content:'Read the destination source.',
      purpose:'Student', module:'visa', source_url:'https://travel.gc.ca/', checked_on:'2020-01-01',status:'review'
    }));
    return route.fulfill({json:country === 'eq.CA' && query.get('status') === 'eq.review' ? rows : []});
  });
  await page.goto('/workspace/');
  await page.getByRole('link',{name:'Canada queue'}).click();
  await expect(page.locator('#review article')).toHaveCount(25);
  await expect(page.locator('#review article').first()).toContainText('This advisory addresses another nationality and cannot be published');
  await expect(page.locator('#review article').first()).toContainText('Recheck the source');
  await expect(page.getByRole('button',{name:'Approve guidance'})).toHaveCount(0);
  await page.getByRole('link',{name:'Next guidance'}).click();
  await expect(page.locator('#review article')).toHaveCount(1);
  await page.getByLabel('Review module').selectOption('visa');
  await page.getByRole('button',{name:'Filter guidance'}).click();
  await expect(page.locator('#review article')).toHaveCount(25);
  await expect(page).toHaveURL(/reviewModule=visa.*#review/);
});

test('client case tracker stays on the verified visitor account', async ({page}) => {
  const email = await mockProject(page,'visitor',route => {
    const url = new URL(route.request().url());
    if (url.pathname.endsWith('/rpc/hub_client_tracking')) return route.fulfill({json:[{
      case_id:visitorId, details:{destination:'Canada',submitted_on:'2026-12-05',tracking_reference:'REF-23',applicant_login:'<b>client</b>',readiness:'PRIVATE'}
    }]});
    if (url.pathname.endsWith('/rpc/hub_client_updates')) return route.fulfill({json:[{
      case_id:visitorId, checklist:{version:2,items:['Test document'],source_url:'https://example.test'},
      appointments:[{kind:'consultation',starts_at:'2027-01-02T10:00:00Z',ends_at:'2027-01-02T11:00:00Z'}]
    }]});
    const own = url.pathname.endsWith('/rpc/hub_client_cases');
    return route.fulfill({json:own ? [{id:visitorId,stage:'documents',created_at:'2026-12-03'}] : []});
  });
  await signIn(page,email);
  await expect(page.locator('.case-tracker [aria-current="step"]')).toHaveText('Preparing documents');
  for (const value of ['REF-23','Canada','2026-12-05','<b>client</b>','Test document']) {
    await expect(page.locator('#account-cases')).toContainText(value);
  }
  await expect(page.locator('#account-cases')).not.toContainText('PRIVATE');
  await expect(page.locator('#account-cases')).toContainText('consultation');
  await expect(page.locator('#account-cases')).not.toContainText('Private case files');
  await expect(page.locator("#account-cases [data-doc-action=save]")).toBeVisible();
  await page.getByRole('button',{name:'Sign out'}).click();
  await expect(page.locator('#account-cases')).toHaveCount(0);
});

test('owner can follow a catalogue gap to an unsaved service-specific suggestion', async ({page}) => {
  const email = await mockProject(page,'super_admin', (route,path,method) => {
    const url = new URL(route.request().url());
    if (method === 'HEAD') return route.fulfill({status:200,headers:{'Content-Range':'*/0'}});
    if (path.endsWith('/hub_release_summary')) return route.fulfill({json:{
      total:1,current:0,missing:1,overdue:0,pending:2,recheck:1,
      gaps:[{code:'US',title:'B1/B2 visitor visa',status:'Missing'}]
    }});
    if (path.endsWith('/hub_services') && url.searchParams.get('country_code') === 'eq.US')
      return route.fulfill({json:[{id:visitorId,title:'B1/B2 visitor visa',country_code:'US',
        purpose:'Tourist / Visitor',active:true,public_visible:true}]});
    return route.fulfill({json:[]});
  });
  await signIn(page,email);
  await page.goto('/workspace/');
  await page.getByText('Find missing or overdue checklists').click();
  await page.getByRole('link',{name:'US · B1/B2 visitor visa'}).click();
  const panel = page.locator('#catalogue');
  await expect(panel.getByLabel('Filter services by destination')).toHaveValue('US');
  await panel.getByText('B1/B2 visitor visa · US · Public').click();
  await panel.getByText('Create checklist draft').click();
  await expect(panel.getByLabel('Documents, one per line')).toHaveValue(/DS-160/);
  await expect(panel.getByLabel('Official source URL')).toHaveValue(/^https:\/\/travel\.state\.gov\//);
  await expect(panel.getByText('Publish reviewed checklist')).toHaveCount(0);
});

test('returning visitors and staff can find their sign-in pages', async ({page}) => {
  await page.goto('/');
  await page.getByRole('link',{name:'Client Login',exact:true}).click();
  await expect(page.getByText(/same email each time/)).toBeVisible();
  await expect(page.getByRole('link',{name:'CRM login'})).toHaveCount(0);
  await expect(page.getByLabel('Email code')).toHaveCount(0);
  await expect(page.getByRole('link',{name:'Sign-ins'})).toHaveCount(0);
});

test('signed in student saves and reopens a private plan',async({page})=>{
  await signIn(page,await mockProject(page,'visitor'));
  let saved;
  await page.route('**/rest/v1/hub_study_plans*',route=>{
    if(route.request().method()==='POST'){
      saved={revision:1,plan:route.request().postDataJSON().plan};
      return route.fulfill({json:{revision:1}});
    }
    return route.fulfill({json:saved?[saved]:[]});
  });
  await page.goto('/student-plan.html');
  await expect(page.getByRole('button',{name:'Save to my account'})).toBeEnabled();
  await page.locator('#study-goal').fill('Engineering');
  await page.getByRole('button',{name:'Save to my account'}).click();
  await expect(page.locator('#plan-status')).toContainText('Saved to your account.');
  await page.reload();
  await expect(page.locator('#study-goal')).toHaveValue('Engineering');
});

test('Indian family and student journeys follow the traveller and require permission to share',async ({page})=>{
  await page.goto('/');
  await page.getByRole('link',{name:/Parents visiting Canada/}).click();
  await expect(page.getByLabel('Applicant’s country of residence')).toHaveValue('IN');
  await expect(page.locator('#checklist')).toContainText('parents’ plans to return');
  await page.getByRole('link',{name:'Ask about this trip'}).click();
  await expect(page.locator('input[name=shareRoute]')).not.toBeChecked();
  await page.goto('/');
  await page.getByRole('link',{name:/A spouse joining/}).click();
  await expect(page.locator('#checklist')).toContainText('spouse work permit');
  await page.goto('/');
  await page.getByRole('link',{name:/An Indian student/}).click();
  await expect(page.getByLabel('Country of application')).toHaveValue('US');
  await page.getByLabel('Applicant’s country of residence').selectOption('GB');
  await expect(page.locator('#checklist')).toContainText('non-resident');
  await expect(page.locator('#checklist')).toContainText('proof of enrolment');
  await page.getByRole('button',{name:'Clear choices'}).click();
  await expect(page.locator('#checklist')).not.toContainText('proof of enrolment');
});

test('worldwide comparisons stay visible when filing overseas', async ({page}) => {
  await page.route('**/rest/v1/knowledge?*', route => route.fulfill({json:[
    {title:'Short visits',content:'Rules in India can differ for Indian passport holders living abroad.',source_url:'https://www.eeas.europa.eu/',checked_on:'2026-12-14'},
    {title:'Local office',content:'Apply in New Delhi.',source_url:'https://www.eeas.europa.eu/',checked_on:'2026-12-14'}
  ]}));
  await page.goto('/visa-guide/fr/');
  await page.getByLabel('Country of application').selectOption('IN');
  await expect(page.locator('#guidance')).toContainText('Local office');
  await page.getByLabel('Country of application').selectOption('CA');
  await expect(page.locator('#guidance')).toContainText('Short visits');
  await expect(page.locator('#guidance')).not.toContainText('Local office');
});

test('founder portraits render and staff shortcuts stay off country guides', async ({page})=>{
  const email=await mockProject(page,'super_admin');
  await signIn(page,email);
  for(const path of ['/visa-guide/ca/','/visa-guide/us/']){
    await page.goto(path);
    await expect(page.locator('main h1')).toBeVisible();
    await expect(page.locator('a[href="/workspace/"]')).toHaveCount(0);
  }
  for(const [path,selector] of [['/','.founder-home'],['/about.html','.sg-company']]){
    await page.goto(path);
    const img=page.locator(selector+' img').first();
    await img.scrollIntoViewIfNeeded();
    await expect(img).toBeVisible();
    await expect(img).toHaveJSProperty('naturalWidth',1024);
  }
});

test('review fixes keep Australian visitor information separate from study sales', async ({ page }) => {
  await page.route('https://jvbjfodfqtyubnuocbsd.supabase.co/**', route => {
    const path = new URL(route.request().url()).pathname;
    const json = path.endsWith('/hub_services') ? [
      { id: ownerId, title:'Student visa', country_code:'AU', purpose:'Student' },
      { id: visitorId, title:'Visitor visa', country_code:'AU', purpose:'Tourist / Visitor' }
    ] : path.endsWith('/hub_country_visibility') ? [{ country_code:'AU', visible:true }] : [];
    return route.fulfill({ json });
  });
  await page.goto('/visa-guide/au/?purpose=Tourist%20%2F%20Visitor');
  await expect(page.locator('.sx-status')).toContainText('Visitor information only');
  await expect(page.locator('#au-information')).toContainText('Australia visitor documents');
  await expect(page.locator('.sx-offers article')).toHaveCount(0);
  await page.locator('#purpose').selectOption('Student');
  await expect(page.locator('.sx-offers article')).toHaveCount(1);
  await expect(page.locator('#study-process')).toContainText('Genuine Student');
  await expect(page.locator('#au-information')).toBeEmpty();
  await expect(page.locator('a[href="/workspace/"]')).toHaveCount(0);
});

test('review fixes display the portraits at phone width on both About routes and Home', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  for (const [path, selector] of [['/','.founder-home .founder-photo img'], ['/about.html','.sg-company img'], ['/about/','.sg-company img']]) {
    await page.goto(path);
    const photo = page.locator(selector).first();
    await photo.scrollIntoViewIfNeeded();
    await expect(photo).toHaveJSProperty('naturalWidth',1024);
    await expect(photo).toHaveCSS('width','88px');
    await expect(photo).toHaveCSS('height','112px');
  }
});

test('review fixes isolate test enquiries and support reference, phone and half-year filters', async ({page}) => {
  let search, period;
  const email = await mockProject(page,'super_admin',(route,path,method)=>{
    const params = new URL(route.request().url()).searchParams;
    if (method === 'HEAD') {
      if(path.endsWith('/enquiries')) period = params;
      return route.fulfill({status:200, headers:{'Content-Range':'*/0'}});
    }
    if (path.endsWith('/enquiries')) search = params;
    return route.fulfill({json:[]});
  });
  await signIn(page,email);
  await page.goto('/workspace/?bin=test&search=%2B91+12345-67890&period=halfyear');
  await expect(page.getByRole('combobox',{name:'Queue',exact:true})).toHaveValue('test');
  await expect(page.getByLabel('Report period')).toHaveValue('halfyear');
  expect(search.get('queue_kind')).toBe('eq.test');
  expect(search.get('or')).toContain('phone_digits.like.*911234567890*');
  expect(search.get('or')).toContain('enquiry_ref.ilike.');
  expect(period.get('queue_kind')).toBe('eq.active');
  const [start,end]=period.getAll('created_at').map(x=>x.split('.')[1]);
  expect([start.slice(5,10),end.slice(5,10)].sort()).toEqual(['01-01','07-01']);
  expect(start).toContain('T00:00:00+05:30');
});

test('review fixes retain checklist ticks and both sources in the print view', async ({page})=>{
  await page.route('https://jvbjfodfqtyubnuocbsd.supabase.co/**',route=>{
    const path = new URL(route.request().url()).pathname;
    const json = path.endsWith('/hub_services') ? [
      {id:ownerId,title:'Student visa',country_code:'IT',purpose:'Student'}
    ] : path.endsWith('/hub_country_visibility') ? [{country_code:'IT',visible:true}] :
      path.endsWith('/hub_service_checklist_versions') ? [{
        service_id:ownerId,items:['Example document'],source_url:'https://example.test/checklist'
      }] : [];
    return route.fulfill({json});
  });
  await page.goto('/visa-guide/it/?purpose=Student');
  await page.locator('.sx-offers .sg-document-panel summary').click();
  const checklist=page.locator('.sx-offers .sg-documents');
  await checklist.getByRole('checkbox').check();
  await expect(checklist.getByRole('status')).toHaveText('1 of 1 reviewed');
  const source=await checklist.locator('.route-notes a').getAttribute('href');
  await page.evaluate(()=>{window.print=()=>{window.testPaper=document.querySelector('body>.sg-paper').textContent}});
  await checklist.locator('button[data-print-list]').click();
  const paper=await page.evaluate(()=>window.testPaper);
  for (const expected of ['mandatory video interview','[x]',source,'https://example.test/checklist'])
    expect(paper).toContain(expected);
  await expect(page.locator('body>.sg-paper')).toHaveCount(0);
});

test('staff reminder acknowledgement leaves the assigned follow-up open', async ({page})=>{
  let seen=false;
  const task={id:visitorId,case_id:ownerId,title:'Confirm appointment',due_on:'2026-01-01',overdue:true};
  const email=await mockProject(page,'staff',(route,path,method)=>{
    const reply=json=>route.fulfill({json});
    if(method==='HEAD')return route.fulfill({status:200,headers:{'Content-Range':'*/1'}});
    if(path.endsWith('/hub_followup_inbox'))return reply({total:seen?0:1,items:seen?[]:[task]});
    if(path.endsWith('/hub_read_reminder')){
      expect(route.request().postDataJSON()).toEqual({p_task:visitorId});
      seen=true;
      return route.fulfill({status:204});
    }
    if(path.endsWith('/hub_case_tasks'))return reply([task]);
    return reply([]);
  });
  await signIn(page,email);
  await page.goto('/workspace/');
  const inbox=page.locator('#followup-inbox');
  await expect(inbox).toContainText('Overdue');
  await expect(inbox.getByRole('link')).toHaveAttribute('href',new RegExp(ownerId));
  await inbox.getByRole('button',{name:'Mark read for today'}).click();
  await expect(inbox).toContainText('No unread reminders');
  await expect(page.getByRole('link',{name:task.title})).toBeVisible();
  await expect(page.getByText('Owner operations',{exact:true})).toHaveCount(0);
  await expect(page.locator('[name="assignee"],[name="queue_kind"]')).toHaveCount(0);
});

for (const role of ['super_admin', 'staff']) test('isolated checklist review on mobile for ' + role, async ({page}) => {
  await page.setViewportSize({width: 375, height: 812});
  const calls = [], posted = [];
  const rows = ['BO','CL','AU','DZ','MN'].map(country_code => ({
    country_code, title: 'Visitor visa', purpose: 'Tourist / Visitor', id: country_code,
    active: true, public_visible: true, hub_fee_lines: []
  }));
  const email = await mockProject(page, role, (route,path) => {
    const name = path.split('/').at(-1);
    calls.push(name);
    const reply = json => route.fulfill({json});
    if (name === 'hub_country_visibility') return reply(rows.map(r=>({country_code:r.country_code,visible:true})));
    if (name === 'hub_services') return reply(rows);
    if (name === 'hub_service_checklist_versions') return reply([
      {state:'draft',service_id:'DZ'}, {state:'published',service_id:'MN'},
      ...posted.map(x=>({state:'published',service_id:x.id}))
    ]);
    if (name === 'hub_publish_checked_lists') {
      posted.push(...route.request().postDataJSON().p_lists);
      return reply(posted.length);
    }
    return reply([]);
  });
  await page.goto('/workspace/?checklists=1');
  await expect(page.getByText('Owner checklist review')).toBeVisible();
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password',{exact:true}).fill('sample-only-password');
  await page.getByRole('button',{name:'Sign in',exact:true}).click();
  if (role === 'staff') {
    await expect(page.getByText(/Only the verified owner/)).toBeVisible();
    expect(calls).toEqual([]);
    return;
  }
  const root = page.locator('#list-review');
  await expect(root.locator('details')).toHaveCount(2);
  await root.getByText('Chile · Visitor visa',{exact:true}).click();
  await root.getByRole('checkbox').check();
  await root.getByRole('searchbox').fill('Bolivia');
  await expect(root.getByText('1 shown · 1 selected')).toBeVisible();
  await root.getByRole('button',{name:/Review selection/}).click();
  expect(posted.length).toBe(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  await root.getByRole('button',{name:/Confirm and publish 1/}).click();
  await expect(root.getByText(/Published 1/)).toBeVisible();
  await expect(root.locator('details')).toHaveCount(1);
  expect(posted.map(row=>row.id)).toEqual(['CL']);
  expect(posted[0].items.length).toBeGreaterThan(3);
  expect(calls.every(name=>['hub_country_visibility','hub_services','hub_service_checklist_versions','hub_publish_checked_lists'].includes(name))).toBe(true);
});
