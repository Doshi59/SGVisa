import { readFile,writeFile } from 'node:fs/promises';
const studies=JSON.parse(await readFile('src/study-data.json','utf8'));
const routes=Object.entries(studies).map(([iso,s])=>({
  iso,id:iso==='GB'?'uk':iso.toLowerCase(),name:s.name,route:s.route,note:s.steps[0],url:s.sources[0]
}));
const ids=new Set(routes.map(d=>d.id));
const read=path=>readFile('dist/'+path,'utf8');
const save=(path,value)=>writeFile('dist/'+path,value);
export async function publishScope(){
  const manifest=JSON.parse(await read('blog-manifest.json')).filter(x=>ids.has(x.country));
  await save('blog-manifest.json',JSON.stringify(manifest));
  for(const [path,key] of [['blogs-data.js','SG_BLOGS'],['programmes.js','SG_PROGRAMS']]){
    const data=await read(path);
    const rows=JSON.parse(data.slice(data.indexOf('['),data.lastIndexOf(']')+1))
      .filter(x=>key==='SG_BLOGS'?ids.has(x.country):Object.hasOwn(studies,x.country));
    if(key==='SG_BLOGS' && rows.length!==manifest.length) throw Error('Guide index mismatch');
    await save(path,'window.'+key+'='+JSON.stringify(rows)+';');
  }
  await save('seo-router.js',(await read('seo-router.js')).replace("a.href='index.html';a.onclick=null","a.href='/';a.onclick=null"));
  await save('final-ui.js',(await read('final-ui.js'))
    .replace(/const STUDY_DESTINATIONS=\[[\s\S]*?\];/,'const STUDY_DESTINATIONS='+JSON.stringify(routes)+';')
    .replace('Explore 11 destinations','Explore '+routes.length+' destinations')
    .replace('BEYOND FOUR COUNTRIES','STUDENT VISAS')
    .replace('500 destination preparation',manifest.length+' destination preparation')
    .replace('${sourceLink(current.url,\'Official study information\')}','<a class="btn" href="/visa-guide/${current.iso.toLowerCase()}/?purpose=Student">Visa process, costs and tests</a>'));
  await save('destinations.js',(await read('destinations.js'))
    .replace('for(const d of STUDY_DESTINATIONS)',"for(const d of [...STUDY_DESTINATIONS,{id:'my',name:'Malaysia'},{id:'mt',name:'Malta'}])")
    .replace('const orderedDestinations',`
      for(const c of ['my','mt']){
        COUNTRIES[c].categories=COUNTRIES[c].categories.filter(([key])=>!key.includes('stud'));
        COUNTRIES[c].desc='Visitor entry and travel preparation.';
        delete OFFICIAL[c].study;
      }
      for(const d of STUDY_DESTINATIONS) COUNTRIES[d.id].region ||= d.id==='nz'?'Oceania':'Europe';
      const orderedDestinations`));
  await save('sg-guides.js',(await read('sg-guides.js'))
    .replace(/const codes = .*;/,'const codes = '+JSON.stringify(routes.map(x=>x.id))+';')
    .replace(/const names = .*;/,'const names = '+JSON.stringify(routes.map(x=>x.name))+';')
    .replace('colors[codes.indexOf(current)]','colors[codes.indexOf(current)%colors.length]')
    .replace(/const label = .*;/,`const label = c => '<span class="sg-place">'+String.fromCodePoint(...[...iso(c)].map(l=>l.charCodeAt(0)-97+127462))+' '+name(c)+'</span>';`)
    .replace("const link = (c,route=path) => route+", "const link = (c,route=path) => !['ca','us','uk','au','ie','de','sg','ae','es'].includes(c) && route==='/guides.html' ? '/visa-guide/'+iso(c)+'/?purpose=Student' : route+")
    .replace('const select=main.querySelector',`if(current)tabs.insertAdjacentHTML('afterend','<div class="shell"><a class="btn" href="/visa-guide/'+iso(current)+'/?purpose=Student">Student visa process, costs and tests</a></div>');
    const select=main.querySelector`));
  await save('checklist-download.js',(await read('checklist-download.js'))
    .replace("['Shiksha Guide Service Fee',ascii(feeText(state.category))],",'')
    .replace("['evisa','eVisa']","['eta','Electronic travel authorisation'],['evisa','eVisa']")
    .replace('const routeSteps={','const routeSteps={eta:"Confirm authorisation before boarding and use the passport linked to the approval.",')
    .replace('repeat(4,1fr)','repeat(auto-fit,minmax(185px,1fr))'));
}
export function scopePage(file,html){
  const retired=file.match(/^(?:blogs\/(my)-|(?:service|prepare)-(my|mt)-(?:student|poststudy)\.html)/);
  if(retired){
    const url='/visa-guide/'+(retired[1]||retired[2])+'/';
    return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url='+url+'"><title>Visitor guidance</title></head><body><a href="'+url+'">Open visitor guidance</a></body></html>';
  }
  if (file.startsWith('SG_Visa_')) {
    html=html.replace(/"fee":(?:null|\d+),/g,'')
      .replace(/(?:<|\\u003c)div class=\\?"sg-fee\\?">[\s\S]*?(?=(?:<|\\u003c)div class=\\?"government)/g,'')
      .replace(/(?:<|\\u003c)div class=\\?"stat\\?">(?:<|\\u003c)span>Shiksha Guide service fee[\s\S]*?(?:<|\\u003c)\/div>/gi,'')
      .replace(/'Shiksha Guide service fee: '[^\n]*?(?=\.\.\.govt\(s\))/g,'')
      .replace(/\['Shiksha Guide Service Fee',[^\n]*?(?=\.\.\.govt\(s\))/g,'')
      .replace(/field\('SG fee in INR[^)]*\)\+/g,'')
      .replace(/if\(s\.fee!==null[^\n]*?blank\.'\);/g,'')
      .replace(/\$\{check\('Show GST on SG fees'.*?gstRate','number'\):''\}/g,'');
  }
  return html.replace(/function feeText\(id\)\{[^}]*\}/g,'')
    .replace(/Government fees: verify officially\. Shiksha Guide consulting:[^<]+<\/p>/g,'Contact us for the latest visa fees and applicable charges.</p>')
    .replace(/Are government fees included in consulting charges\?/g,'Which charges should I budget for?')
    .replace(/No\. Government fees and Shiksha Guide consulting fees[^']+otherwise\./g,'Check the government fee and applicable third-party charges for your visa category.')
    .replace(/<button class="blog-card" data-country="my"[\s\S]*?<\/button>/g,'')
    .replace(/<option value="(?:my|mt)-(?:student|poststudy)">[^<]*<\/option>/g,'')
    .replace(/<option value="(?:MY|MT)">[^<]*<\/option>/g,'')
    .replace(/<button class="study-country[^"]*"[^>]*>[\s\S]*?<\/button>/g,x=>/Malaysia|Malta/.test(x)?'':x)
    .replace(/<a [^>]*href="(?:service|prepare)-(?:my|mt)-(?:student|poststudy)\.html"[\s\S]*?<\/a>/g,'')
    .replace(/Visitor, study and family-related preparation/g,'Visitor and family travel preparation')
    .replaceAll('Explore 11 destinations','Explore 17 destinations');
}
