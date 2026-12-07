import { test, expect } from '@playwright/test';

const visitorId = '10000000-0000-4000-8000-000000000003';
const ownerId = '10000000-0000-4000-8000-000000000001';

test('public directory, direct routes, browser checklist and metadata', async ({ page }) => {
  await page.goto('/visa-guide/');
  await expect(page.getByRole('status')).toHaveText('249 destinations');
  await page.getByLabel('Region').selectOption('Europe');
  await page.getByRole('searchbox', { name: 'Search destinations' }).fill('aland');
  await expect(page.getByRole('status')).toHaveText('1 destination');
  await page.getByRole('link', { name: /Åland Islands/ }).click();
  await expect(page).toHaveURL(/\/visa-guide\/ax\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Åland Islands');
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex,follow');
  await page.getByLabel('Purpose of travel').selectOption('Tourist / Visitor');
  await page.getByRole('link', { name: 'Travel checklist', exact: true }).click();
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
    if (extra && (method === 'HEAD' || ['enquiries', 'visa_cases', 'hub_log_enquiry', 'hub_case_tasks', 'hub_case_notes', 'hub_case_activity', 'hub_application_details', 'hub_save_application', 'hub_document_checklist', 'hub_services', 'hub_families', 'hub_customers', 'hub_case_applicants', 'hub_link_applicant']
      .includes(path.split('/').at(-1)))) return extra(route, path, method);
    if (path === '/auth/v1/otp') return reply({});
    if (path === '/auth/v1/verify') return reply(sessionResponse);
    if (path === '/rest/v1/rpc/hub_claim_access') return reply(role);
    if (path === '/rest/v1/rpc/hub_submit_enquiry') return reply(visitorId);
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
  await page.getByRole('button', { name: 'Send sign-in email' }).click();
  await page.getByLabel('Email code').fill('123456');
  await page.getByRole('button', { name: 'Verify code' }).click();
  await expect(page.getByText('Signed in as ' + email + '.')).toBeVisible();
}

test('visitor can complete the OTP screen, save to their account and submit an enquiry', async ({ page }) => {
  const email = await mockProject(page, 'visitor');
  await signIn(page, email);
  await page.goto('/travel-essentials/gb/');
  await page.getByRole('checkbox', { name: 'Passport', exact: true }).check();
  await expect(page.getByText('Saved to your account.')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('checkbox', { name: 'Passport', exact: true })).toBeChecked();
  await page.goto('/contact/');
  await page.getByLabel('Your name').fill('Test Visitor');
  await page.getByLabel('I agree that Shiksha Guide').check();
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
  await page.goto('/visa-finder/');
  await expect(page.getByRole('heading', { name: 'Find visa and travel guidance' })).toBeVisible();
  await expect(page.locator('#finder-count')).toHaveText('249 destinations');
  await page.getByLabel('Region').selectOption('Europe');
  await page.getByRole('searchbox', { name: 'Search destination' }).fill('aland');
  await expect(page.locator('#finder-count')).toHaveText('1 destination');
  const card = page.locator('#finder-results').locator('article');
  await expect(card).toContainText('Åland Islands');
  await page.getByLabel('Purpose of travel').selectOption('Business');
  await expect(card.getByRole('link', { name: 'Visa guidance' }))
    .toHaveAttribute('href', '/visa-guide/ax/?purpose=Business');
  await expect(card.getByRole('link', { name: 'Travel checklist' }))
    .toHaveAttribute('href', '/travel-essentials/ax/?purpose=Business');
  await page.reload();
  await expect(page.getByLabel('Purpose of travel')).toHaveValue('Business');
  await page.getByRole('searchbox', { name: 'Search destination' }).fill('does not exist');
  await expect(page.locator('#finder-count')).toContainText('No matching destinations');
  await expect(page.locator('#finder-results article')).toHaveCount(0);
});

test('visa finder fits a small mobile viewport', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/visa-finder/');
  await expect(page.getByRole('heading', { name: 'Find visa and travel guidance' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
});

test('owner can filter enquiries, log an offline lead and track an assigned case', async ({ page }) => {
  const caseId = '10000000-0000-4000-8000-000000000010';
  const leadId = '10000000-0000-4000-8000-000000000011';
  const taskId = '10000000-0000-4000-8000-000000000012';
  const created = '2026-12-03T05:00:00Z';
  const lead = { id: leadId, name: 'Test Applicant', email: 'applicant@example.test',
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
  const email = await mockProject(page, 'super_admin', async (route, path, method) => {
    if (method === 'HEAD') return route.fulfill({ status: 200, headers: { 'Content-Range': '*/0' } });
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
  await catalogue.getByLabel('Included support').fill('A review of your preparation checklist.');
  await catalogue.getByLabel('Consulting fee').fill('1250');
  await catalogue.getByLabel('Government fees').fill('Pay the authority directly.');
  await catalogue.getByLabel('Third-party charges').fill('Confirm with the provider.');
  await catalogue.getByRole('button', { name: 'Save service' }).click();
  await expect(catalogue.getByText('Visa consultation · Inactive')).toBeVisible();
  await page.goto('/services/');
  await expect(page.getByText('Contact Shiksha Guide to check which services are available')).toBeVisible();
  await page.goto('/workspace/');
  await catalogue.getByText('Visa consultation · Inactive').click();
  const edit = catalogue.locator('details[open]').filter({ has: page.getByText('Visa consultation · Inactive') });
  await edit.getByLabel('Service is active').check();
  await edit.getByLabel('Show service on the public website').check();
  await edit.getByRole('button', { name: 'Save service' }).click();
  await expect(catalogue.getByText('Visa consultation · Public')).toBeVisible();
  await page.goto('/services/');
  await expect(page.getByRole('heading', { name: 'Visa consultation' })).toBeVisible();
  await expect(page.getByText('Pay the authority directly.')).toBeVisible();
  await expect(page.getByText('Confirm with the provider.')).toBeVisible();
});
