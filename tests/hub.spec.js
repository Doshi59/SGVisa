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

async function mockProject(page, role) {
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
