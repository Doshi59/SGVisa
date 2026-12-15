import fs from 'node:fs';
import {directory} from '../src/shared.js';
import assert from 'node:assert/strict';
const original='AE TH SG MY VN ID JP LK MV NP SA QA OM KW GB FR CH DE IT US CA AU NZ MU'.split(' ');
const additions='CN KR BT TR AZ GE KZ UZ KH PH BH JO AM LA ES NL AT GR PT CZ HU NO SE DK IE RU ZA EG KE SC TZ MA MX BR AR FJ'.split(' ');
const priority=[...original,...additions];
assert.equal(new Set(priority).size,60);
const sql=fs.readFileSync('database/visitor_checklists_01.sql','utf8');
const lists={};
for(const [,code,title,url,items] of sql.matchAll(/\('([A-Z]{2})','([^']+)','([^']+)',array\[([\s\S]+?)\]\)/g)){
 lists[code]={title,url,items:items.split(/',\s*'/).map(x=>x.replace(/^'|'$/g,''))};
}
for(const c of sql.split("string_to_array('")[1].split("'")[0].split(' '))lists[c]=lists.EU;
const batch=JSON.parse(fs.readFileSync('src/priority-checklists.json'));
const studies=JSON.parse(fs.readFileSync('src/study-data.json'));
assert.equal(Object.keys(studies).length,17);
for (const code of priority){
  const entry=batch[code];
  if(entry) lists[code]={...entry,items:lists[code]===lists.EU?[...entry.items,...lists.EU.items.slice(1)]:entry.items};
  assert(lists[code]?.items.length>=3 && lists[code].items.every(item=>item.length<=240));
  assert.equal(new URL(lists[code].url).protocol,'https:');
}
const regions=['Asia','Europe','North America','Oceania','Africa','South America','Antarctica'];
const aliases={TR:'Turkey Istanbul',KR:'South Korea Seoul',CZ:'Czech Republic Prague',AZ:'Baku',KZ:'Almaty',EG:'Cairo',NL:'Holland Amsterdam',TZ:'Zanzibar',AE:'Dubai Abu Dhabi UAE',US:'USA America',GB:'UK London',ID:'Bali',TH:'Bangkok Phuket',CH:'Swiss',VN:'Vietnam',SA:'Saudi Arabia',AU:'Sydney'};
const data=directory.map(d=>({...d,rank:priority.indexOf(d.code),alias:aliases[d.code]||''})).sort((a,b)=>(a.rank<0?999:a.rank)-(b.rank<0?999:b.rank));
assert.equal(data.length,249);
assert.equal(data.filter(x=>x.rank>=0).length,60);
assert.equal(data.filter(x=>lists[x.code]).length,75);
assert.equal(data.filter(x=>x.rank>=0&&lists[x.code]).length,60);
assert(data.every(d=>regions.includes(d.region)));
const packed=JSON.stringify({data,regions,lists,studies}).replaceAll('<','\\u003c');
fs.writeFileSync('SG-Phase-1.html',`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Shiksha Guide | Visitor checklist preview</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f8f7f2;color:#152341;font:16px/1.52 system-ui}header{background:#14213e;color:white;padding:26px max(5%,(100% - 990px)/2)}strong{color:#ffdc88;letter-spacing:.06em}h1{font-size:clamp(27px,5vw,42px);margin:15px 0 5px;line-height:1.14}main{width:min(90%,990px);margin:22px auto}input[type=search]{width:100%;padding:15px;border:1px solid #abafb7;border-radius:12px;font:inherit}nav,section{display:flex;flex-wrap:wrap;gap:9px;margin:15px 0}button,a{color:#153b67}button{padding:10px 14px;background:white;border:1px solid #d4d7de;font:inherit;border-radius:12px;cursor:pointer;text-align:left}button[aria-pressed=true]{color:white;background:#18345b}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,215px),1fr))}section button{padding:16px;font-weight:650}small{display:block;font-size:14px;color:#526079;font-weight:400}b{color:#096458}dialog{overflow-wrap:anywhere;border:none;border-radius:16px;width:min(94%,620px);color:inherit;padding:24px}dialog::backdrop{background:#0c1c39aa}label{display:flex;gap:12px;padding:12px 0;border-top:1px solid #dedede}input[type=checkbox]{width:20px;height:20px;flex:none}a{display:inline-block;margin:10px 18px 10px 0}h2{margin:22px 0 6px}#close{float:right}footer{padding:22px 0;border-top:1px solid #ccc} @media print{body>*:not(dialog),dialog button{display:none}dialog[open]{position:static;overflow-wrap:anywhere;display:block;max-height:none;width:100%;overflow:visible}dialog::backdrop{background:white}}
</style><header><strong>SHIKSHA GUIDE　 /　 PHASE 1</strong><h1>What should I carry?</h1>Visitor and student travel from India · Indian passport holders</header>
<main><input aria-label="Search all 249 destinations" type="search" placeholder="Search all destinations, e.g. Dubai or Bali"><nav></nav><small id="count" aria-live="polite"></small><div id="results"></div><footer>Checklist edition · 15 December 2026<br>Continent filters and search cover the full directory. Priority indicates research order. Check the official requirements before filing. Your ticks last until you reload this page.</footer></main>
<dialog><button id="close">Close</button><article></article></dialog>
<script>
const {data,regions,lists,studies}=${packed}, $=s=>document.querySelector(s),modal=$('dialog'),q=$('input'),ticks=new Set();
let tab='Priority 60';
const status=c=>tab==='Study 17'?studies[c].route:!lists[c]?'Guide only · checklist pending':lists[c].title.startsWith('Schengen')&&lists[c].url===lists.EU.url?'Common Schengen list · local details pending':'Visitor checklist';
function render(){
const query=q.value.trim().toLowerCase();
$('nav').replaceChildren();
for(const t of ['Priority 60','Study 17','Checklist available',...regions,'All 249']){
 const btn=document.createElement('button');btn.textContent=t;btn.setAttribute('aria-pressed',tab===t&&(!query||tab==='Study 17'));btn.onclick=()=>{tab=t;q.value='';render()};$('nav').append(btn);
}
const hits=data.filter(d=>tab==='Study 17'&&!studies[d.code]?false:query?[d.name,d.alias,d.code].some(x=>x.toLowerCase().includes(query)):tab==='Priority 60'?d.rank>=0:tab==='Study 17'?!!studies[d.code]:tab==='Checklist available'?!!lists[d.code]:tab==='All 249'||d.region===tab);
const ready=hits.filter(d=>lists[d.code]&&lists[d.code].url!==lists.EU.url).length;
const shared=hits.filter(d=>lists[d.code]?.url===lists.EU.url).length;
$('#count').textContent=tab==='Study 17'?hits.length+' study destinations':hits.length?hits.length+' destinations · '+ready+' country checklists · '+shared+' shared Schengen lists · '+(hits.length-ready-shared)+' guides only':'No match. Try the country name.';
$('#results').replaceChildren();
for(const r of regions){
 const rows=hits.filter(x=>x.region===r);if(!rows.length)continue;
 const title=document.createElement('h2');title.textContent=r+' · '+rows.length;const grid=document.createElement('section');$('#results').append(title,grid);
 for(const d of rows){const btn=document.createElement('button');btn.textContent=String.fromCodePoint(...Array.from(d.code,c=>127397+c.charCodeAt(0)))+' '+d.name;
 const s=document.createElement('small');s.textContent=status(d.code);if(lists[d.code])s.style.color='#096458';btn.append(s);btn.onclick=()=>openList(d);grid.append(btn)}
}}
function openList(d){
const study=tab==='Study 17'?studies[d.code]:null;
const list=study?{title:'Application steps',items:study.steps,url:study.sources[0]}:lists[d.code],a=$('article');a.replaceChildren();const add=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;a.append(el);return el};
add('h2',d.name);add('b',status(d.code));
if(list){add('p',list.title);const meter=add('p','');const update=()=>meter.textContent=a.querySelectorAll(':checked').length+' of '+list.items.length+' reviewed';
list.items.forEach((text,i)=>{const key=(study?'study':'visitor')+d.code+i,label=add('label',text),box=document.createElement('input');box.type='checkbox';box.checked=ticks.has(key);box.onchange=()=>{box.checked?ticks.add(key):ticks.delete(key);update()};label.prepend(box)});update();
if(study)for(const [key,label] of Object.entries({tests:'Tests',tuition:'Tuition',funds:'Funds',health:'Health cover',work:'Work conditions',timing:'Timing'})){add('h3',label);add('p',study[key])}
add('button','Print / Save PDF').onclick=()=>window.print();add('br','');add('a','Official requirements ↗').href=list.url;if(study)for(const url of study.sources.slice(1))add('a',new URL(url).hostname+' ↗').href=url;
}else add('p','The detailed visitor checklist is still under review. The existing destination guide is available below.');
add('a','Open destination guide ↗').href='https://sgvisa.lovable.app/visa-guide/'+d.code.toLowerCase()+'/'+(study?'?purpose=Student#study-process':'');modal.showModal();modal.scrollTop=0}
$('#close').onclick=()=>modal.close();q.oninput=render;render();
</script></html>`);
