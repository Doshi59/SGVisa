import {chromium} from 'playwright';
import {priority} from '../src/visitor-priority.js';
import studies from '../src/study-data.json' with {type:'json'};
const root=process.env.GUIDE_ORIGIN || 'https://sgvisa.lovable.app';
const browser=await chromium.launch({executablePath:process.env.SG_TEST_CHROMIUM,proxy:process.env.HTTPS_PROXY && root.startsWith('https:')?{server:process.env.HTTPS_PROXY}:undefined});
const routes=[...priority.map(code=>[code,'Tourist / Visitor']),...Object.keys(studies).map(code=>[code,'Student'])];
const queue=routes.slice();
let failures=0;
async function worker(){
 const page=await browser.newPage({viewport:{width:390,height:850},ignoreHTTPSErrors:process.env.GUIDE_PROXY_TLS==='1'});
 await page.route('**/*',r=>['image','font','media'].includes(r.request().resourceType())?r.abort():r.continue());
 while(queue.length){
  const [code,purpose]=queue.shift();
  try{
   const url=new URL('/visa-guide/'+code.toLowerCase()+'/',root);
   url.searchParams.set('purpose',purpose);
   await page.goto(url.href,{waitUntil:'domcontentloaded',timeout:60000});
   const lists=page.locator('.sg-documents');
   await lists.first().waitFor({state:'attached',timeout:35000});
   const count=await lists.count();
   if(count!==(purpose==='Student'&&code==='CA'?2:1))throw Error('list count '+count);
   if(purpose==='Student'&&!await page.locator('.study-route').count())throw Error('no study process');
   if(await page.locator('#purpose').inputValue()!==purpose)throw Error('wrong purpose');
   for(const list of await lists.all()){
    await list.evaluate(el=>{const d=el.closest('details');if(d)d.open=true});
    if(!await list.locator('a[href^="https://"]').count())throw Error('missing source');
    await list.locator('input').first().check({timeout:4000});
    if(!/^1 of/.test(await list.locator('[role=status]').innerText()))throw Error('counter');
    if(!await list.locator('[data-print-list]').isVisible())throw Error('print');
   }
   console.log(code,purpose,count,await lists.locator('input').count(),await page.locator('.fee-lines').count());
  }catch(e){console.log('FAIL',code,purpose,e.message.slice(0,100));failures++}
 }
}
try{await Promise.all(Array.from({length:6},worker))}finally{await browser.close()}
console.log(routes.length,'routes,',failures,'failures');
process.exitCode=failures?1:0;
