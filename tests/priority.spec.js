import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {priority} from '../src/visitor-priority.js';
const batch=JSON.parse(readFileSync('src/priority-checklists.json'));
test('visitor and study guide content stays separate and printable',async({page})=>{
  test.setTimeout(90000);
  await page.setViewportSize({width:375,height:812});
  const rows=priority.filter(c=>c!=='AU').map(c=>({country_code:c,title:batch[c]?.title||'Visitor visa',purpose:'Tourist / Visitor',id:c,active:true,public_visible:true,included:'Documents'}));
  await page.route('**/rest/v1/**',route=>{
    const path=new URL(route.request().url()).pathname.split('/').pop();
    const json=path==='hub_services'?rows:path==='hub_country_visibility'?priority.map(country_code=>({country_code,visible:true})):path==='hub_service_checklist_versions'?rows.filter(r=>batch[r.id]).map(r=>({service_id:r.id,state:'published',source_url:batch[r.id].url,items:batch[r.id].items})):[];
    return route.fulfill({json});
  });
  await page.goto('/visa-finder/?purpose=Tourist+%2F+Visitor');
  await expect(page.locator('#finder-results article')).toHaveCount(60);
  await expect(page.locator('.priority-region')).toHaveCount(6);
  await page.goto('/visa-guide/jp/?purpose=Tourist+%2F+Visitor');
  await expect(page.locator('.sg-documents label')).toHaveCount(batch.JP.items.length);
  await page.getByText('Visa application checklist',{exact:true}).click();
  await page.locator('.sg-documents input').first().check();
  await expect(page.locator('.sg-documents [role=status]')).toContainText('1 of');
  await page.evaluate(()=>{window.print=()=>{window.printTest=document.querySelector('.sg-paper').innerText}});
  await page.locator('[data-print-list]').click();
  expect(await page.evaluate(()=>window.printTest)).toContain('[x]');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  await page.goto('/visa-guide/au/?purpose=Tourist+%2F+Visitor');
  await expect(page.locator('#au-information')).toContainText('subclass 600');
  await page.locator('#purpose').selectOption('Student');
  await expect(page.locator('#au-information')).toBeEmpty();
});

test('slow checklist responses preserve the open panel and never show a premature enquiry',async({page})=>{
  let release;
  const pending=new Promise(resolve=>{release=resolve});
  await page.route('**/rest/v1/**',async route=>{
    const table=new URL(route.request().url()).pathname.split('/').pop();
    if(table==='hub_service_checklist_versions')await pending;
    const json={
      hub_country_visibility:[{country_code:'JP',visible:true}],
      hub_services:[{id:'jp',title:'Visitor visa',country_code:'JP',active:true,public_visible:true,purpose:'Tourist / Visitor'}],
      hub_service_checklist_versions:[{service_id:'jp',state:'published',items:batch.JP.items,source_url:batch.JP.url}]
    }[table]||[];
    await route.fulfill({json});
  });
  await page.goto('/visa-guide/jp/',{waitUntil:'domcontentloaded'});
  const panel=page.locator('.sg-document-panel');
  try{
    await panel.locator('summary').click();
    await expect(panel).toContainText('Loading document checklist');
    await expect(panel.locator('[data-enquiry-link]')).toHaveCount(0);
  }finally{release()}
  await expect(panel.locator('progress')).toBeVisible();
  await panel.locator('input').first().check();
  await expect(panel.locator('progress')).toHaveJSProperty('value',1);
  await panel.locator('input').first().uncheck();
  await expect(panel.locator('progress')).toHaveJSProperty('value',0);
});
