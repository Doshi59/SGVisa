import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const origin = process.env.VITE_SITE_URL || '';
const routes = ['/', '/services.html', '/guides.html', '/travel-essentials/', '/about.html', '/contact.html'];
const records = ['US','AU','CA','AE'].map(code => ({
  id: code, country_code: code, title: code + ' visitor visa', purpose: 'Tourist / Visitor',
  active: true, public_visible: true, included: 'Document review'
}));
test.beforeEach(async ({page}) => {
  await page.route('**/*.supabase.co/**', route => {
    const path = new URL(route.request().url()).pathname;
    const json = path.endsWith('/hub_services') ? records :
      path.endsWith('/hub_country_visibility') ? records.map(row => ({country_code:row.country_code,visible:true})) : [];
    return route.fulfill({json});
  });
});

for (const width of [390,1280]) test('six main pages, keyboard navigation and metadata at ' + width, async ({ page }) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width, height:844 });
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  for (const path of routes) {
    const response = await page.goto(path);
    expect(response.status()).toBe(200);
    const title = await page.title();
    expect(title).not.toMatch(/yournext|deservesa/);
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content',title);
    await expect(page.getByRole('heading',{level:1})).toHaveCount(1);
    const schema = JSON.parse(await page.locator('script[type="application/ld+json"]').first().textContent());
    expect(schema.name).toBe(title);
    const canonical = page.locator('link[rel="canonical"]');
    if (origin) await expect(canonical).toHaveAttribute('href',origin + path);
    else {
      await expect(canonical).toHaveCount(0);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    if (width < 500) {
      await expect(page.locator('#whatsapp-float:visible, .whatsapp-float:visible')).toHaveCount(0);
      const menu = page.locator('header .menu');
      await menu.press('Enter');
      await page.keyboard.press('Tab');
      await expect(page.locator('header nav a.navigation-link').first()).toBeFocused();
    }
    await expect(page.locator('header nav a.navigation-link')).toHaveText(['Home','About Us','Services','Visa Guide & Checklist','Travel Help','Contact Us']);
    if (path === '/guides.html') {
      await expect(page.getByRole('tablist')).toHaveCount(0);
      await expect(page.locator('main h2, main h3').first()).toHaveText('Preparation guides');
    }
    if (path === '/contact.html') await expect(page.locator('[data-public-enquiry]')).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test('public services respect scope, region cards, aliases and country changes', async ({page}) => {
  await page.goto('/services/');
  const results = page.locator('#sx-results [data-sx-country]');
  await expect(results).toHaveCount(3);
  await expect(results.first()).toHaveAttribute('data-sx-country','CA');
  await expect(results.nth(1)).toHaveAttribute('data-sx-country','US');
  await expect(page.locator('#sx-service-overview')).not.toContainText('AU visitor');
  await page.getByRole('button',{name:'Asia',exact:true}).click();
  await expect(results).toHaveCount(1);
  await page.locator('#sx-query').fill('USA');
  await expect(results.first()).toHaveAttribute('data-sx-country','US');
  await page.goto('/visa-finder/');
  await expect(page.locator('#finder-results article')).toHaveCount(3);
  await expect(page.locator('#finder-results article').first()).toContainText('Canada');
  await page.goto('/service-catalogue/');
  await expect(page.locator('#services-catalogue article')).toHaveCount(3);
  await expect(page.locator('#services-catalogue article').first()).toContainText('Canada');
  await page.goto('/visa-guide/ca/');
  await expect(page.locator('.sx-offers')).toContainText('CA visitor visa');
  await page.locator('#purpose').selectOption('Student');
  await expect(page.locator('.sx-offers article')).toHaveCount(0);
  await page.locator('[data-country-purpose="Tourist / Visitor"]').click();
  await expect(page.locator('#purpose')).toHaveValue('Tourist / Visitor');
  await page.goto('/service-au-student.html');
  await expect(page).toHaveURL(/\/travel-essentials\/au\/$/);
  await page.goto('/travel-essentials/');
  await page.locator('#search').fill('Australia');
  await expect(page.locator('#destinations')).toContainText('Australia');
});

test('previous dark preferences cannot affect public pages or hide card text', async ({page}) => {
  await page.addInitScript(()=>localStorage.setItem('sg-hub-dark','true'));
  for (const path of [...routes,'/visa-finder/','/visa-guide/ca/','/service-catalogue/']) {
    await page.goto(path);
    await expect(page.locator('html')).not.toHaveClass(/dark/);
    await expect(page.locator('.sg-theme,[data-theme]')).toHaveCount(0);
  }
  await page.goto('/services.html');
  const card = page.locator('#sx-service-overview article').first();
  for (const width of [375,768,1440]) {
    await page.setViewportSize({width,height:900});
    await expect(card.getByRole('heading')).toHaveText('Canada');
    await expect(card.getByRole('link',{name:/Canada/})).toBeVisible();
    await expect(card).toHaveCSS('background-color','rgb(255, 255, 255)');
    await expect(card.getByRole('heading')).toHaveCSS('color','rgb(25, 43, 67)');
    await expect(page.locator('header summary,.sx-feature-link')).toHaveCount(0);
  }
});

test('Ask searches the local guide index and keeps question text off the network', async ({page}) => {
  const requests = [];
  page.on('request', req => requests.push(req.url() + ' ' + (req.postData() || '')));
  await page.addInitScript(() => {
    localStorage.setItem('sg-privacy-v1', 'optional');
    window.eventsForTest = [];
    window.__lovableEvents = {track: (name, data) => window.eventsForTest.push([name,data])};
  });
  await page.goto('/ask.html');
  await expect(page.locator('meta[http-equiv="refresh"]')).toHaveCount(0);
  await page.getByRole('searchbox').fill('Canada study budget');
  await page.getByRole('searchbox').press('Enter');
  await expect(page.getByRole('link',{name:'Canada visa guidance'})).toBeVisible();
  const link = page.locator('#ask-results a[href^="/blogs/"]').first();
  await expect(link).toBeVisible();
  expect(requests.some(request => /Canada(?:%20|\+| )study/i.test(request))).toBe(false);
  expect(await page.evaluate(() => window.eventsForTest.filter(([name]) => name === 'project.guide_search')))
    .toEqual([['project.guide_search', {source:'ask'}]]);
  await link.click();
  await expect(page.locator('header nav a.navigation-link')).toHaveCount(6);
  await expect(page.locator('main h1')).toBeVisible();
});

test('preparation worksheet downloads a real branded PDF without contacting anyone', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('sg-privacy-v1', 'optional');
    window.eventsForTest = [];
    window.__lovableEvents = {track: (name, data) => window.eventsForTest.push([name,data])};
  });
  await page.goto('/checklist/');
  await page.locator('#starter-destination').selectOption('ca');
  await page.locator('#starter-category').selectOption('ca-visitor');
  await page.locator('#open-checklist-button').click();
  const pdf = page.getByRole('button',{name:'Download checklist PDF'});
  await expect(pdf).toBeEnabled();
  const download = page.waitForEvent('download',{timeout:10000});
  await pdf.click();
  const file = await download;
  expect(await page.evaluate(() => window.eventsForTest.filter(([name]) => name === 'project.checklist_download')))
    .toEqual([['project.checklist_download',{source:'worksheet'}]]);
  const bytes = await readFile(await file.path());
  expect(bytes.subarray(0,5).toString()).toBe('%PDF-');
  expect(bytes.length).toBeGreaterThan(5000);
  expect(bytes.toString('latin1')).toContain('Shiksha Guide');
  expect(file.suggestedFilename()).toMatch(/canada.*pdf/i);
});

test('extension preparation stays on site without publishing an unreviewed checklist', async ({page}) => {
  await page.route('**/rest/v1/hub_services?*',route => route.fulfill({json:[
    {id:'study',country_code:'CA',purpose:'Student',title:'Study permit extension'}
  ]}));
  await page.goto('/services.html?country=CA');
  await page.getByText('What to prepare', {exact:true}).click();
  await expect(page.locator('.sx-offers')).toContainText('expiry date on your current permission');
  await expect(page.locator('.sx-offers a[href^="http"]')).toHaveCount(0);
  await page.locator('.sx-offers summary').filter({hasText:'Visa application checklist'}).click();
  await expect(page.getByRole('link',{name:'Ask for the document checklist'})).toBeVisible();
});

test('public reading paths keep preparation and course information on site', async ({page}) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  for (const path of ['/study.html','/blogs/ae-academic-records-inventory.html','/visa-us.html',
    '/prepare-ca-visitor.html','/service-ca-visitor.html','/checklist.html','/indian-passport-entry/','/services.html?country=US']) {
    await page.goto(path);
    await expect(page.locator('body')).not.toBeEmpty();
    if (path === '/study.html') await expect(page.locator('body')).toContainText('Compare the duration');
    if (path.includes('academic-records')) await expect(page.locator('body')).toContainText('sponsor your residence');
    if(path==='/indian-passport-entry/') {
      expect(await page.locator('a[data-route-source]').count()).toBeGreaterThanOrEqual(249);
      expect(await page.locator('a[data-route-source]').evaluateAll(links=>links.every(a=>a.protocol==='https:' && a.rel.includes('noopener')))).toBe(true);
    }
    const outside = await page.locator('a[href]:not([data-route-source])').evaluateAll(links => links.map(a => new URL(a.href,location.href))
      .filter(u => /^https?:$/.test(u.protocol) && u.origin !== location.origin &&
        !['wa.me','www.google.com','commons.wikimedia.org','creativecommons.org','www.flickr.com'].includes(u.hostname))
      .map(u => u.hostname));
    expect(outside,path).toEqual([]);
  }
  expect(errors).toEqual([]);
});

test('destination search resolves common names and stays usable without analytics', async ({page}) => {
  await page.addInitScript(() => { window.__lovableEvents = {track(){ throw Error('offline'); }}; });
  await page.goto('/ask.html');
  for (const [query, country] of [['USA study', 'United States'],['Dubai travel','United Arab Emirates'],['NZ visitor','New Zealand'],['Papua New Guinea','Papua New Guinea']]) {
    await page.getByRole('searchbox').fill(query);
    await page.getByRole('searchbox').press('Enter');
    await expect(page.locator('#ask-results')).toContainText(country + ' visa guidance');
  }
});

test('privacy choices persist and slides work with reduced motion', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/');
  expect(await page.evaluate(()=>window.sgAnalyticsAllowed())).toBe(false);
  await page.getByRole('button',{name:'Essential only'}).click();
  await page.reload();
  await expect(page.locator('#sg-departure figure button')).toHaveCount(0);
  await page.locator('#sg-departure figure').press('ArrowRight');
  await expect(page.locator('#sg-departure img')).toHaveAttribute('src','/sg-study.webp');
  await page.getByRole('button',{name:'Cookie settings'}).click();
  await page.getByRole('button',{name:'Accept optional'}).click();
  await page.goto('/ask.html');
  expect(await page.evaluate(()=>window.sgAnalyticsAllowed())).toBe(true);
  await page.getByRole('button',{name:'Cookie settings'}).click();
  await page.getByRole('button',{name:'Essential only'}).click();
  expect(await page.evaluate(()=>window.dataLayer.at(-1)[2].analytics_storage)).toBe('denied');
});

test('three automatic hero slides and compact attribution on mobile', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/');
  await page.getByRole('button',{name:'Essential only'}).click();
  const hero = page.locator('#sg-departure figure');
  for (const n of [1,2,3,1]) await expect(hero).toContainText('0'+n+' / 03',{timeout:7500});
  for (const url of ['/services.html','/services/']) {
    await page.goto(url);
    await expect(page.locator('.sx-feature-link')).toHaveCount(0);
    await expect(page.locator('#sx-service-overview h3').first()).toHaveText('Canada');
    await expect(page.locator('.sg-footer a[href="/photo-credits.html"]')).toBeVisible();
  }
});

test('country photos open a dedicated guide and retain destination in FAQs',async ({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.addInitScript(()=>localStorage.setItem('sg-privacy-v1','essential'));
  for(const path of ['/faqs.html','/guides.html']){
    await page.goto(path);
    await expect(page.locator('.sg-tile')).toHaveCount(17);
    await expect.poll(()=>page.locator('.sg-tile img').evaluateAll(images=>images.filter(i=>i.naturalWidth>0).length)).toBe(17);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390);
  }
  await page.locator('.sg-tile').first().click();
  await expect(page.locator('.sg-banner h1')).toHaveText('Canada guides');
  await expect(page.locator('.sg-reading').first()).toHaveAttribute('href',/^\/blogs\/ca-/);
  await page.locator('.resource-tabs a,.resource-tabs button').last().click();
  await expect(page.locator('.sg-banner h1')).toHaveText('Canada FAQs');
  await expect(page.locator('#faq-country')).toHaveValue('ca');
  await expect(page.locator('.resource-question').first()).toBeVisible();
});

for (const width of [390,1280]) test('same public navigation and footer across templates at '+width,async({page})=>{
  test.setTimeout(90000);
  await page.setViewportSize({width,height:844});
  let reference;
  for (const path of [...routes,'/visa-guide/gb/','/travel-essentials/ca/','/visa-us.html','/account/','/blogs/ca-define-your-study-purpose.html','/student-plan.html','/indian-passport-entry/','/service-catalogue/','/404.html']){
    await page.goto(path);
    const footer=page.locator('footer.sg-footer');
    await expect(footer,path).toBeVisible();
    const parts=await page.evaluate(()=>['header.hubnav','footer.sg-footer'].map(selector=>{
      const root=document.querySelector(selector);
      const css=getComputedStyle(root);
      const links=[...root.querySelectorAll('a')].map(a=>[a.textContent,a.pathname]);
      return [links,css.backgroundColor,css.fontSize,root.getBoundingClientRect().width];
    }));
    reference ||= parts;
    expect(parts,path).toEqual(reference);
    expect(await footer.evaluate(f=>f.scrollWidth<=f.clientWidth),path).toBe(true);
  }
});

test('country guides carry their own colours and keep requirements and travel preparation together',async ({page})=>{
  for(const [code,colour,width] of [['ca','#af1836',1280],['us','#193d77',390],['qa','#7a293e',768]]){
    await page.setViewportSize({width,height:850});
    await page.goto('/visa-guide/'+code+'/');
    const guide=page.locator('.country-guide');
    await expect(guide).toBeVisible();
    expect(await guide.evaluate(el=>el.style.getPropertyValue('--country-accent'))).toBe(colour);
    await expect(guide.locator('[data-country-catalogue]')).toHaveAttribute('data-country-catalogue',code.toUpperCase());
    await guide.locator('.country-sections').getByRole('link',{name:'Travel checklist'}).click();
    await expect(page).toHaveURL(new RegExp('/visa-guide/'+code+'/#checklist$'));
    await expect(guide.getByRole('checkbox',{name:'Passport',exact:true})).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
});

test('landing heroes keep their headings legible and their imagery relevant',async({page})=>{
  for(const width of [390,768,1280]){
    await page.setViewportSize({width,height:800});
    for(const [path,selector,asset] of [
      ['/about.html','.pagehead','hero-about.webp'],['/services.html','.hero-services','hero-services.webp'],
      ['/visa-finder/','.sx-finder-hero','hero-finder.webp'],['/travel-essentials/','.sg-directory-hero','hero-travel.webp'],
      ['/contact.html','.hero-contact','hero-contact.webp']]){
      await page.goto(path);
      const hero=page.locator(selector).first();
      await expect(hero).toBeVisible();
      const info=await hero.evaluate(el=>({
        size:parseFloat(getComputedStyle(el.querySelector('h1')).fontSize),
        image:getComputedStyle(el,'::after').backgroundImage,
        display:getComputedStyle(el,'::after').display,
        overflow:document.documentElement.scrollWidth>innerWidth
      }));
      expect(info.size,path).toBeGreaterThanOrEqual(32);
      expect(info.overflow,path).toBe(false);
      expect(info.image,path).toContain(asset);
      expect(info.display,path).not.toBe('none');
      if(path==='/about.html'){
        await expect(page.locator('.intro-action')).toHaveCount(1);
        await expect(page.locator('meta[name=description]')).not.toHaveAttribute('content', /[<>]/);
      }
      if(path==='/contact.html')await expect(hero.locator('a')).toHaveAttribute('href','https://wa.me/919924619959');
    }
  }
});

test('choose one service, load only its published list and return to the same destination',async({page})=>{
  const calls=[];
  const canada=[
    {...records[2],title:'Visitor visa',id:'visit'},
    {...records[2],title:'Student visa',id:'study',purpose:'Student'}
  ];
  await page.route('**/rest/v1/hub_services?*',r=>r.fulfill({json:[...canada,records[0]]}));
  await page.route('**/rest/v1/hub_service_checklist_versions?*',r=>{
    calls.push(new URL(r.request().url()).searchParams.get('service_id'));
    return r.fulfill({json:[{service_id:'visit',state:'published',items:['Passport'],source_url:'https://www.canada.ca/'}]});
  });
  await page.setViewportSize({width:375,height:812});
  await page.goto('/service-catalogue/');
  await page.getByRole('searchbox').fill('Canada');
  await page.locator('[data-sx-country="CA"]').click();
  await expect(page.locator('.sg-goals a')).toHaveCount(2);
  expect(calls).toEqual([]);
  await page.getByRole('link',{name:/Visit family/}).click();
  await expect(page.locator('.sg-selected')).toHaveCount(1);
  await page.getByText('Visa application checklist',{exact:true}).click();
  await expect(page.locator('.sg-documents')).toContainText('Passport');
  expect(calls).toEqual(['in.(visit)']);
  await expect(page.getByRole('link',{name:'Personalise this checklist'})).toHaveAttribute('href','/SG_Visa_Document_Guide.html?service=ca-visitor');
  await page.goBack();
  await expect(page.locator('.sg-goals a')).toHaveCount(2);
  await page.goBack();
  await expect(page.getByRole('searchbox')).toHaveValue('Canada');
  await page.goto('/services.html?country=US');
  await expect(page.locator('.sg-selected')).toContainText('US visitor visa');
  await expect(page.locator('.hero-services')).toBeHidden();
  await page.goto('/service-catalogue/?country=CA&service=unknown');
  await expect(page.locator('.sg-selected')).toHaveCount(0);
  await expect(page.locator('.sg-question')).toContainText('unavailable');
});

test('original guide opens directly on the personalised Canada checklist and downloads a PDF',async({page})=>{
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.goto('/SG_Visa_Document_Guide.html?service=ca-visitor');
  await expect(page.locator('input[data-document]')).toHaveCount(29);
  await page.locator('[data-filter=purpose]').evaluate(el=>{
    el.value='tourism';
    el.dispatchEvent(new Event('change',{bubbles:true}));
  });
  await expect(page.locator('input[data-document]')).not.toHaveCount(29);
  const download=page.waitForEvent('download');
  await page.locator('[data-action=pdf]').first().click();
  const file=await download;
  expect((await readFile(await file.path())).subarray(0,5).toString()).toBe('%PDF-');
  expect(errors).toEqual([]);
});
