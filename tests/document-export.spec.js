import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
const rows={CA:{"title":"Visitor visa","items":["Select your actual reason for travel in the IRCC application. Follow the resulting personal document list.","Scan the passport identity page in colour and include pages with visas, stamps or markings as directed.","If applying from another country, document your lawful status there.","Prepare an itinerary and evidence of your planned stay. Include an invitation if applicable.","For proof of funds, six months of account activity showing your name and balances can help. Explain any sponsor’s contribution.","If employed, prepare an employer letter confirming your job and return plans. Include travel history where requested.","Upload the requested files, submit and pay online. Follow the biometrics letter if issued. Send your passport only when instructed."],"source_url":"https://www.canada.ca/en/immigration-refugees-citizenship/services/visit-canada/apply-visitor-visa.html"}};
const fees=[{"kind":"courier","currency":"INR","amount":"1802.000","conditions":"Two-way collection and return via VFS India, per package if selected. Choose one option.","source_url":"https://visa.vfsglobal.com/ind/en/can/service-charges","checked_on":"2026-12-14","public_visible":true,"status":"verified"},{"kind":"courier","currency":"INR","amount":"901.000","conditions":"One-way return via VFS India, per package if selected. Choose one option.","source_url":"https://visa.vfsglobal.com/ind/en/can/service-charges","checked_on":"2026-12-14","public_visible":true,"status":"verified"},{"kind":"centre","currency":"INR","amount":"603.000","conditions":"VFS India package transmission if chargeable. One transmission is included with paid biometrics at the same VAC. Check repeat or different-centre submissions.","source_url":"https://visa.vfsglobal.com/ind/en/can/service-charges","checked_on":"2026-12-14","public_visible":true,"status":"verified"},{"kind":"biometrics","currency":"CAD","amount":"85.000","conditions":"Individual rate only when new biometrics and payment are required.","source_url":"https://ircc.canada.ca/english/information/fees/fees.asp","checked_on":"2026-12-14","public_visible":true,"status":"verified"},{"kind":"government","currency":"CAD","amount":"100.000","conditions":"Standard individual application. Status restoration, if needed, is separate.","source_url":"https://ircc.canada.ca/english/information/fees/fees.asp","checked_on":"2026-12-14","public_visible":true,"status":"verified"}];
async function open(page,items){
  await page.clock.setFixedTime(new Date('2026-12-18T09:00:00+05:30'));
  await page.setViewportSize({width:375,height:812});
  await page.route('https://*.supabase.co/**',route=>{
    const path=new URL(route.request().url()).pathname.split('/').pop();
    const json=path==='hub_services'?[{id:'ca',country_code:'CA',title:'Visitor visa',purpose:'Tourist / Visitor',active:true,public_visible:true,included:'Documents',hub_fee_lines:fees}]:
      path==='hub_country_visibility'?[{country_code:'CA',visible:true}]:
      path==='hub_service_checklist_versions'?[{service_id:'ca',state:'published',source_url:rows.CA.source_url,items}]:[];
    return route.fulfill({json});
  });
  await page.goto('/visa-guide/ca/?purpose=Tourist+%2F+Visitor');
  const list=page.locator('.sg-documents').first();
  await page.getByText('Visa application checklist',{exact:true}).first().click();
  await list.getByRole('checkbox').first().check();
  return list;
}
test('download a branded fillable checklist and prepare a manual attachment', async({page},info)=>{
  const list=await open(page,rows.CA.items);
  for(const key of ['save','wa','mail']){
    const pending=page.waitForEvent('download',{timeout:10000});
    await list.locator('[data-doc-action="'+key+'"]').click();
    const file=await pending;
    expect(file.suggestedFilename()).toContain('Canada-Visitor-visa');
    const path=info.outputPath('guide.pdf');
    await file.saveAs(path);
    const raw=readFileSync(path,'latin1');
    for(const text of ['%PDF','/AS /On','Applicant_Name','Document_'+rows.CA.items.length,'wa.me/919924619959','mailto:chirag@shikshaguide.in'])expect(raw.includes(text),text).toBeTruthy();
    if(key!=='save')await expect(list.locator('[data-export-result] a')).toHaveAttribute('href',key==='wa'?/^https:\/\/wa.me\/919924619959/:/^mailto:chirag@shikshaguide.in/);
    if(process.env.SG_PDF_REVIEW)await file.saveAs(process.env.SG_PDF_REVIEW+'/guide.pdf');
  }
  if(process.env.SG_PDF_REVIEW){
    await list.getByRole('checkbox').first().uncheck();
    const pending=page.waitForEvent('download');
    await list.locator('[data-doc-action="save"]').click();
    await (await pending).saveAs(process.env.SG_PDF_REVIEW+'/sample.pdf');
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});
test('native share offers one PDF and cancellation sends nothing',async({page},info)=>{
  await page.addInitScript(()=>{
    navigator.canShare=({files})=>files.length===1;
    navigator.share=async({files})=>{
      window.shared={size:files[0].size,type:files[0].type};
      throw new DOMException('Cancelled','AbortError');
    };
  });
  const list=await open(page,Array.from({length:50},(_,i)=>'Document '+(i+1)+' for this application. '+rows.CA.items[0]));
  await list.locator('[data-doc-action="share"]').click();
  await expect(list.locator('[data-export-result]')).toHaveText('Sharing cancelled.');
  const shared=await page.evaluate(()=>window.shared);
  expect(shared.type).toBe('application/pdf');expect(shared.size).toBeGreaterThan(10000);
  if(process.env.SG_PDF_REVIEW){
    const pending=page.waitForEvent('download');
    await list.locator('[data-doc-action="save"]').click();
    await (await pending).saveAs(process.env.SG_PDF_REVIEW+'/long.pdf');
  }
});
