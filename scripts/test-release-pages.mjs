import { strict as assert } from 'node:assert';
import {readdirSync,readFileSync,existsSync} from 'node:fs';
const site=(process.env.VITE_SITE_URL || '').replace(/\/$/,'');
const published=[];
for(const entry of readdirSync('dist',{recursive:true})){
  if(!entry.endsWith('.html'))continue;
  const path=('/'+entry.replaceAll('\\','/')).replace(/\/index\.html$/,'/');
  const html=readFileSync('dist/'+entry,'utf8');
  assert(!/SG_Visa_Checklist_Editor|sg-portable-editor-v2|Open (original )?checklist editor/i.test(html),path);
  if(html.includes('class="sg-footer"'))assert(html.includes('href="/privacy.html"'),path);
  const canonical=html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  if(canonical){
    assert(site);
    assert.equal(canonical,site+path);
    assert(!/name="robots" content="noindex/.test(html),path);
    assert(!/^\/(account|workspace|enquire|student-plan|prepare-|SG_)/.test(path),path);
    if(/^\/visa-guide\/[a-z]{2}\/$/.test(path))assert(html.includes('data-route-summary'),path);
    published.push(canonical);
  }else assert(html.includes('name="robots" content="noindex'),path);
  for(const [,json] of html.matchAll(/<script type="application\/ld\+json">([^<]*)<\/script>/g))JSON.parse(json);
}
const robots=readFileSync('dist/robots.txt','utf8');
if(site){
  assert(robots.includes('Sitemap: '+site+'/sitemap.xml'));
  const sitemap=readFileSync('dist/sitemap.xml','utf8');
  assert.deepEqual(published.sort(),[...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(x=>x[1]));
  for(const path of ['/','/privacy.html','/visa-guide/us/','/visa-guide/ca/'])assert(published.includes(site+path),path);
}else{
  assert(robots.includes('Disallow: /'));
  assert(!existsSync('dist/sitemap.xml'));
}
console.log('Indexable URLs',published.length);
