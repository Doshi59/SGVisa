import { test, expect } from '@playwright/test';
import {readFileSync} from 'node:fs';
const routes=JSON.parse(readFileSync('src/study-data.json'));
test('17 country study routes and retired destinations', async ({page})=>{
  test.setTimeout(70000);
  await page.setViewportSize({width:390,height:844});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/rest/v1/**',r=>r.fulfill({json:[]}));
  await page.goto('/study.html');
  await expect(page.locator('.study-country')).toHaveCount(17);
  for(const [code,data] of Object.entries(routes)){
    await page.goto('/visa-guide/'+code.toLowerCase()+'/?purpose=Student');
    await expect(page.locator('#study-process')).toContainText(data.route);
    await expect(page.locator('#study-process li').first()).toContainText(data.steps[0]);
    await page.locator('#study-process summary').click();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth),code).toBeLessThanOrEqual(390);
  }
  for(const code of ['my','mt','jp']){
    await page.goto('/visa-guide/'+code+'/?purpose=Student');
    await expect(page.locator('#purpose')).toHaveValue('Tourist / Visitor');
    await expect(page.locator('#purpose option[value=Student]')).toHaveCount(0);
    await expect(page.locator('#study-process')).toHaveCount(0);
  }
  await page.goto('/blogs/my-define-your-study-purpose.html');
  await page.waitForURL('**/visa-guide/my/');
  expect(errors).toEqual([]);
});
test('worldwide routes cover the directory without assigning exceptions to ordinary categories',async({page})=>{
  await page.clock.setFixedTime(new Date('2026-12-15T12:00:00Z'));
  await page.goto('/indian-passport-entry/');
  await expect(page.locator('#entry-type option')).toHaveCount(6);
  const codes=await page.locator('#entry-results tbody th').allTextContents();
  expect(new Set(codes).size).toBe(249);
  for(const [type,name] of Object.entries({free:'Malaysia',arrival:'Maldives',other:'Kenya',evisa:'Vietnam',regular:'Canada'})){
    await page.locator('#entry-type').selectOption(type);
    await expect(page.locator('tbody')).toContainText(name);
  }
});
