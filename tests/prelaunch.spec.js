import { test, expect } from '@playwright/test';
test('public guide remains available and the old editor carries no application',async({page})=>{
  for(const path of ['/prepare-eg-visitor.html','/prepare-ar-transit.html']){
    await page.goto(path);
    await expect(page.locator('a[href*="Checklist_Editor"]')).toHaveCount(0);
    await expect(page.locator('a[href*="Document_Guide"]').first()).toBeVisible();
  }
  await page.goto('/SG_Visa_Checklist_Editor.html');
  await expect(page).toHaveURL(/\/workspace\/$/);
  await expect(page.locator('#login')).toBeVisible();
  for(const label of ['Review','Latest','Expanded']){
    await page.goto('/SG-Website-'+label+'.html');
    await expect(page).toHaveURL(/:\d+\/$/);
  }
});
test('privacy is readable and reachable before submitting',async({page})=>{
  await page.setViewportSize({width:360,height:800});
  await page.goto('/enquire/');
  await expect(page.locator('form[data-public-enquiry] a[href="/privacy.html"]')).toBeVisible();
  await page.goto('/privacy.html');
  await expect(page.locator('main')).toContainText('deletion');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(360);
});
test('supporting document filter and January Malaysia transition',async({page})=>{
  await page.clock.setFixedTime(new Date('2027-01-01T00:00:00+05:30'));
  await page.goto('/indian-passport-entry/');
  const select=page.locator('#entry-type');
  await select.selectOption('conditional');
  await expect(page.locator('#entry-results tbody tr')).toHaveCount(29);
  await page.locator('#entry-search').fill('Mexico');
  await expect(page.locator('#entry-results tbody tr')).toHaveCount(1);
  await expect(page.locator('#entry-results')).toContainText('permanent residence');
  await page.locator('#entry-search').fill('Malaysia');
  await select.selectOption('free');
  await expect(page.locator('#entry-results tbody tr')).toHaveCount(0);
  await select.selectOption('regular');
  await expect(page.locator('#entry-results')).toContainText('1 January 2027');
});
test('recovery and sign-in emails keep only the approved redirect parameters',async({page})=>{
  const redirects=[];
  await page.route('https://*.supabase.co/**',route=>{
    const url=new URL(route.request().url());
    if(['otp','recover'].includes(url.pathname.split('/').pop())) redirects.push(url.searchParams.get('redirect_to'));
    return route.fulfill({json:{}});
  });
  const invite='11111111-2222-4333-8444-555555555555';
  for(const [suffix,action] of [['?invite='+invite+'&ignore=unrelated','link'],['?next=/student-plan.html','link'],['?extra=unrelated','reset']]){
    await page.goto('/account/'+suffix);
    await page.locator('#login input[name="email"]').fill('test@example.invalid');
    await page.locator('#login button[value="'+action+'"]').click();
    await expect(page.locator('#login [role=status]')).toContainText(/inbox/);
  }
  const base=new URL('/account/',page.url()).href;
  expect(redirects).toEqual([base+'?invite='+invite,base+'?next=%2Fstudent-plan.html',base+'?reset=1']);
});
test('fee question travels with the service and clears when the destination changes',async({page})=>{
  await page.goto('/enquire/?country=PE&purpose=Tourist+%2F+Visitor&service=Visitor+visa&topic=fees');
  await expect(page.locator('[data-fee-prompt]')).toContainText('New Delhi');
  await page.locator('form[data-public-enquiry] select[name=country]').selectOption('MX');
  await expect(page.locator('[data-fee-prompt]')).toHaveCount(0);
});
