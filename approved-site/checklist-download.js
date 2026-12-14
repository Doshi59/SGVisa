// Page-only enhancement: existing public preparation prompts, not imported official rules.
(()=>{'use strict';
let pdfReady=false;
const pageStyle=document.createElement('style');
pageStyle.textContent='.entry-route-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:18px;margin-top:28px}.entry-route-card{padding:22px;background:var(--bg);border:1px solid var(--line);border-radius:14px}.entry-route-card h3{font-size:19px;line-height:1.4;margin:0 0 12px}.entry-route-card strong{display:block;font-size:16px;line-height:1.6;margin-bottom:8px}.entry-route-card a{font-size:15px;font-weight:700;overflow-wrap:anywhere}@media(max-width:1000px){.entry-route-grid{grid-template-columns:repeat(2,1fr)}}@media(max-width:600px){body[data-page="checklist"] #whatsapp-float,body[data-page="checklist-start"] #whatsapp-float{display:none!important}.entry-route-grid{grid-template-columns:1fr}}';
document.head.append(pageStyle);
// Filter only this public worksheet; do not mutate the shared study/visa registry.
const countryKeys=()=>Object.keys(COUNTRIES).filter(c=>c!=='au').sort((a,b)=>{
 const priority=c=>c==='ca'?0:c==='us'?1:2;
 return priority(a)-priority(b)||COUNTRIES[a].name.localeCompare(COUNTRIES[b].name);
});
const categories=c=>!COUNTRIES[c]||c==='au'?[]:COUNTRIES[c].categories.filter(([id])=>['ca','us'].includes(c)||id===c+'-visitor');
window.publicChecklistCountries=countryKeys;
window.publicChecklistCategories=categories;
const ENTRY_ROUTES=[['visa-free','Visa-free entry'],['visa-on-arrival','Visa on arrival'],['evisa','eVisa'],['embassy-sticker','Embassy / sticker visa']];
function entryRouteStatus(country,route){
 const record=window.SG_VERIFIED_ENTRY_ROUTES?.[country]?.[route];
 if(record?.verified===true&&typeof record.status==='string'&&record.status.trim()&&typeof record.source==='string'&&record.source.startsWith('https://'))return {status:record.status.trim(),source:record.source,verified:true};
 return {status:'Check current official authority',source:COUNTRIES[country]?.source||'',verified:false};
}
function entryRoutePanel(){
 const country=COUNTRIES[state.country];
 return `<section class="entry-route-status" aria-labelledby="entry-route-heading"><div class="shell"><div class="eyebrow">ENTRY ROUTE & VISA STATUS</div><h2 class="subhead" id="entry-route-heading">Check which permission applies.</h2><p class="lead">No destination-specific route claim is published for this selection. Your passport, purpose and circumstances determine the applicable route.</p><div class="entry-route-grid">${ENTRY_ROUTES.map(([id,label])=>{const status=entryRouteStatus(state.country,id);return `<div class="entry-route-card"><h3>${label}</h3><strong>${esc(status.status)}</strong>${status.source?`<a class="text-button" href="${esc(status.source)}" target="_blank" rel="noopener">${status.verified?'View verified official source':'Check current '+esc(country.name)+' official authority'} ↗</a>`:''}</div>`}).join('')}</div></div></section>`;
}
window.publicEntryRouteStatus=entryRouteStatus;
window.publicEntryRoutePanel=entryRoutePanel;
function normaliseSelection(){
 if(state.page!=='checklist')return;
 const available=categories(state.country);
 if(!available.length||!available.some(([id])=>id===state.category)){state.page='checklist-start';starterCountry='';return}
 const hash='#checklist/'+state.country+'/'+state.category;
 if(location.hash!==hash)history.replaceState(null,'',hash);
}
const originalPageRender=render;
render=function(){normaliseSelection();originalPageRender();
 if(!['checklist','checklist-start'].includes(state.page))return;
 const destination=document.getElementById('starter-destination')||app.querySelector('select');
 if(destination){destination.innerHTML=(state.page==='checklist-start'?'<option value="">Choose your destination</option>':'')+countryKeys().map(c=>`<option value="${c}" ${(state.page==='checklist'?state.country:starterCountry)===c?'selected':''}>${COUNTRIES[c].name}</option>`).join('');
 if(state.page==='checklist')destination.onchange=function(){state.country=this.value;state.category=categories(this.value)[0][0];theme(this.value);render()};}
 const head=app.querySelector('.pagehead .shell');
 if(head){const source=state.page==='checklist'?COUNTRIES[state.country].source:'';
 head.insertAdjacentHTML('beforeend',`<aside class="notice checklist-readiness" aria-label="Checklist verification status"><strong>Preparation prompts — not an official checklist</strong><p>These prompts have not been verified against official category requirements. Confirm the current document list with the official authority before applying.</p>${source?`<a class="text-button" href="${source}" target="_blank" rel="noopener">Check current ${COUNTRIES[state.country].name} requirements with the official authority ↗</a>`:'<p>Choose a destination to view its preparation prompts and official authority link.</p>'}</aside>`);}
};
updateStarterCategories=function(){const select=document.getElementById('starter-category'),button=document.getElementById('open-checklist-button');if(!select||!button)return;const list=categories(starterCountry);select.disabled=!list.length;button.disabled=!list.length;select.innerHTML=list.length?list.map(([id,n])=>`<option value="${id}">${n}</option>`).join(''):'<option value="">Choose a destination first</option>';};
window.addEventListener('hashchange',()=>{initialisePublicRoute();render()});
const physicalGo=go;
go=function(page,c,cat){if(page==='checklist'){location.hash=['checklist',c,cat].join('/');initialisePublicRoute();render();return}return physicalGo(page,c,cat)};
const load=src=>new Promise((resolve,reject)=>{const script=document.createElement('script');script.src=src;script.onload=resolve;script.onerror=reject;document.head.append(script)});
Promise.all([load('assets/checklist-jspdf.js'),load('assets/checklist-brand.js')]).then(()=>{pdfReady=true;if(state.page==='checklist')render()}).catch(()=>{const el=document.getElementById('checklist-pdf-status');if(el)el.textContent='PDF could not load. Reload this page and try again.'});
const baseChecklist=checklist;
checklist=function(){let html=baseChecklist();
html=html.replace(/<div class="notice">[\s\S]*?<\/div>/,'');
html=html.replace(/(<label>Visa category<\/label><select[^>]*>)[\s\S]*?<\/select>/,`$1${categories(state.country).map(([id,n])=>`<option value="${id}" ${id===state.category?'selected':''}>${n}</option>`).join('')}</select>`);
html=html.replace(/<div class="progress">[\s\S]*?<\/div><\/div><p class="small muted">[^<]*<\/p>/,'');
html=html.replace(/<label class="checkrow"><input type="checkbox"[^>]*><span>/g,'<div class="checkrow"><span>').replace(/<\/span><\/label>/g,'</span></div>');
html=html.replace('Tick items as you organise them. Always check official category-specific requirements.','All currently applicable preparation prompts are shown below. Check official category-specific requirements.');
html=html.replace('<button class="btn" onclick="window.print()">Print / Save as PDF</button>',`<button class="btn" onclick="downloadPublicChecklistPDF()" ${pdfReady?'':'disabled'}>Download checklist PDF</button>`);
html=html.replace('<section class="strip"><div class="shell"><div class="eyebrow">STEP 03 / PROCESS, FEES AND TIMING</div>',entryRoutePanel()+'<section class="strip"><div class="shell"><div class="eyebrow">STEP 03 / PROCESS, FEES AND TIMING</div>');
html=html.replace('Share on WhatsApp','Enquire on WhatsApp');
html=html.replace('<button class="btn outline" onclick="emailChecklist()">Share by Email</button></div>','<button class="btn outline" onclick="emailChecklist()">Share by Email</button></div><p class="small muted">To attach the PDF manually: download it, open WhatsApp, then choose Attach → Document and select the downloaded checklist. WhatsApp enquiry links do not attach PDFs.</p><p id="checklist-pdf-status" class="small muted" role="status" aria-live="polite"></p>');
return html};
function details(){const country=COUNTRIES[state.country];const category=country.categories.find(([id])=>id===state.category)||country.categories[0];return {country:country.name,category:category[1],reference:state.category,docs:DOCS.filter(d=>d.when()),url:new URL('checklist.html#checklist/'+state.country+'/'+state.category,SG_SITE_URL).href}}
function message(){const info=details();return ['Hello Shiksha Guide,','I would appreciate your guidance with my visa preparation.','Country: '+info.country,'Visa category: '+info.category,'Checklist reference: '+info.reference,'Preparation page: '+info.url,'','Applicable preparation prompts (not a verified official document list):',...info.docs.map((d,i)=>(i+1)+'. '+d.name+' — '+d.why),'','Please help me confirm the applicable documents and advise the next steps. Thank you.','I can download the checklist PDF and attach it manually here; this link does not attach a PDF.'].join('\n')}
shareChecklist=function(){window.sgAnalyticsAllowed?.() && window.__lovableEvents?.track?.('project.whatsapp_clicked',{source:'checklist_share',page:state.page});window.open(whatsAppHref(message()),'_blank','noopener')};
const DATA={get brand(){return window.SG_CHECKLIST_BRAND}};
const name=()=>details().country;
const money=n=>'Rs. '+Number(n).toLocaleString('en-IN');
const safePhone=()=>DATA.brand.phone;
const clean=()=>({});
const scope=()=>'';
const govt=()=>[];
const current=()=>({id:state.category,country:state.country.toUpperCase(),label:details().category,fee:null,days:'Confirm the preparation schedule with Shiksha Guide'});
const checklistGroups=()=>[{title:'Applicable preparation prompts',items:details().docs.map(d=>({id:d.id,label:d.name,note:d.why}))}];
const pdfFilename=()=> 'Shiksha_Guide_'+name().replace(/[^a-z0-9]+/gi,'_')+'_'+state.category+'_Checklist.pdf';
const applicationMessage=()=>message();
function makePDF(){
 const lib=window.jspdf;if(!lib?.jsPDF)throw new Error('PDF unavailable');const doc=new lib.jsPDF({unit:'mm',format:'a4',compress:true});const s=current(),a=clean(s);
 const ascii=t=>String(t??'').replace(/₹/g,'Rs. ').replace(/[–—]/g,' - ').replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/·/g,' / ').replace(/[^\x20-\x7e\n]/g,'');
 const titleCase=t=>ascii(t).toLowerCase().replace(/\b[a-z]/g,c=>c.toUpperCase()).replace(/\bTrv\b/g,'TRV').replace(/\bUsa\b/g,'USA').replace(/\bPgwp\b/g,'PGWP');
 const wrap=(t,size,width)=>{doc.setFont('helvetica','normal');doc.setFontSize(size);return doc.splitTextToSize(ascii(t),width)};
 const blocks=[];let number=0;
 for(const g of checklistGroups(s)){const items=g.items.map(d=>{const label=wrap(d.label,12,168);const notes=[scope(d,s,a)?'If applicable: '+scope(d,s,a):'',d.note||''].filter(Boolean).flatMap(t=>wrap(t,10.5,168));return {type:'doc',d,label,notes,height:Math.max(10,label.length*5.0+notes.length*4.2+3)}});if(!items.length)continue;blocks.push({type:'heading',title:titleCase(g.title),number:++number,height:16});blocks.push(...items)}
 const feeLines=[['Shiksha Guide Service Fee',ascii(feeText(state.category))],...govt(s).map(f=>[titleCase(f.label),(f.amount===null?'Confirm':f.currency+' '+f.amount)+(f.note?' - '+f.note:'')]),['File Preparation',s.days]];
 const fees=feeLines.map(([label,value])=>({label,value:wrap(value,11,100)}));blocks.push({type:'fees',fees,height:17+fees.reduce((h,f)=>h+Math.max(9,f.value.length*4.6+3),0)});
 const capacity=199,total=blocks.reduce((h,b)=>h+b.height,0);const units=[];for(let i=0;i<blocks.length;i++){const b=blocks[i];if(b.type==='heading'&&blocks[i+1])units.push([b,blocks[++i]]);else units.push([b])}
 const heights=units.map(u=>u.reduce((n,b)=>n+b.height,0));let columnCount=Math.max(1,Math.ceil(total/capacity));let columns=[];
 for(;;){const prefix=[0];heights.forEach(h=>prefix.push(prefix.at(-1)+h));const n=units.length,target=total/columnCount,dp=Array.from({length:columnCount+1},()=>Array(n+1).fill(Infinity)),prev=Array.from({length:columnCount+1},()=>Array(n+1).fill(-1));dp[0][0]=0;for(let c=1;c<=columnCount;c++)for(let end=c;end<=n;end++)for(let start=c-1;start<end;start++){const height=prefix[end]-prefix[start];if(height>capacity)continue;const score=dp[c-1][start]+(height-target)**2;if(score<dp[c][end]){dp[c][end]=score;prev[c][end]=start}}if(Number.isFinite(dp[columnCount][n])){let end=n;columns=[];for(let c=columnCount;c>0;c--){const start=prev[c][end];columns.unshift(units.slice(start,end).flat());end=start}break}columnCount++;if(columnCount>n){columns=units;break}}
 const pages=columns.map(items=>[items]);
 let fieldIndex=0;
 pages.forEach((page,index)=>{if(index)doc.addPage();
 doc.setFillColor(250,248,243);doc.rect(0,0,210,297,'F');doc.setFillColor(36,42,73);doc.rect(0,0,210,25,'F');doc.setFillColor(231,195,140);doc.rect(0,25,210,1,'F');doc.addImage(DATA.brand.logo,'PNG',13,1,68,23);doc.setFont('helvetica','normal');doc.setTextColor(231,195,140);doc.setFontSize(10);doc.text('Your Compass To Success',196,11,{align:'right'});doc.setTextColor(239,233,220);doc.setFontSize(9);doc.text('Prepare  /  Review  /  Connect',196,18,{align:'right'});
 doc.setFillColor(s.country==='CA'?151:55,s.country==='CA'?69:89,s.country==='CA'?65:126);doc.roundedRect(14,31,18,6,1.5,1.5,'F');doc.setTextColor(255);doc.setFont('helvetica','bold');doc.setFontSize(8);doc.text(name(s.country),23,35.2,{align:'center'});doc.setTextColor(143,113,63);doc.setFontSize(9);doc.text('Your Document Guide',36,35.2);doc.setTextColor(36,42,73);doc.setFont('times','bold');doc.setFontSize(24);const title=doc.splitTextToSize(titleCase(s.label),181);doc.text(title,14,46);let top=46+(title.length-1)*8;doc.setFont('helvetica','normal');doc.setFontSize(10.5);doc.setTextColor(99,101,107);doc.text('Preparation prompts only. Confirm current official requirements.',14,top+7);
 if(index===0){doc.setFontSize(10);doc.setTextColor(106,99,85);doc.text('Applicant Name',14,top+15);doc.setDrawColor(214,201,177);doc.setFillColor(255);doc.roundedRect(44,top+10.5,101,7,1,1,'FD');const applicant=new lib.AcroFormTextField();applicant.fieldName='Applicant_Name';applicant.Rect=[45,top+11,99,6];applicant.fontSize=11;applicant.value=' ';doc.addField(applicant);doc.setFontSize(9);doc.setTextColor(143,113,63);doc.text('Digital Checklist',196,top+15,{align:'right'})}else{doc.setFontSize(10);doc.setTextColor(143,113,63);doc.text(page[0][0]?.type==='doc'?titleCase(checklistGroups(s).find(g=>g.items.some(d=>d.id===page[0][0].d.id))?.title||'Your Checklist')+' (Continued)':'Continue Your Checklist',14,top+15);doc.setTextColor(110);doc.text('Page '+(index+1)+' Of '+pages.length,196,top+15,{align:'right'})}top+=23;
 for(let column=0;column<1;column++){const x=14;let y=top;const items=page[column];const base=items.reduce((h,b)=>h+b.height,0);const extra=Math.max(0,(269-y-base)/Math.max(1,items.filter(b=>b.type==='doc').length));
 for(const b of items){if(b.type==='heading'){doc.setFillColor(238,231,217);doc.roundedRect(x,y,182,13,2,2,'F');doc.setFillColor(36,42,73);doc.circle(x+7,y+7.3,4.4,'F');doc.setTextColor(239,214,169);doc.setFont('helvetica','bold');doc.setFontSize(10);doc.text(String(b.number).padStart(2,'0'),x+7,y+8.5,{align:'center'});doc.setTextColor(36,42,73);doc.setFontSize(13);const heading=doc.splitTextToSize(b.title,165);doc.text(heading,x+14,y+(heading.length>1?5.6:8.4),{lineHeightFactor:1.1});y+=b.height;continue}
 if(b.type==='doc'){doc.setDrawColor(230,224,213);doc.setFillColor(255);doc.roundedRect(x,y-1,182,b.height+extra-2,1.8,1.8,'FD');const box=new lib.AcroFormCheckBox();box.fieldName='Document_'+(++fieldIndex)+'_'+b.d.id;doc.setDrawColor(151,136,107);doc.roundedRect(x+1,y+1,4.8,4.8,.6,.6);box.Rect=[x+1,y+1,4.8,4.8];box.value=false?'Yes':'Off';box.appearanceState=false?'Yes':'Off';box.fontSize=12;doc.addField(box);doc.setFont('helvetica','normal');doc.setFontSize(12);doc.setTextColor(36,42,73);doc.text(b.label,x+10,y+4.5,{lineHeightFactor:1.18});if(b.notes.length){doc.setFontSize(10.5);doc.setTextColor(95);doc.text(b.notes,x+10,y+4.5+b.label.length*5.0,{lineHeightFactor:1.16})}y+=b.height+extra;continue}
 if(b.type==='fees'){doc.setFillColor(239,233,221);doc.setDrawColor(220,208,186);doc.roundedRect(x,y,182,b.height,2,2,'FD');doc.setFillColor(36,42,73);doc.roundedRect(x,y,182,12,2,2,'F');doc.rect(x,y+7,182,5,'F');doc.setFont('helvetica','bold');doc.setFontSize(14);doc.setTextColor(239,214,169);doc.text('Application Costs',x+5,y+8);y+=19;for(const fee of b.fees){doc.setTextColor(36,42,73);doc.setFontSize(11);doc.setFont('helvetica','bold');doc.text(fee.label,x+5,y);doc.setFont('helvetica','normal');doc.setTextColor(86,87,93);doc.text(fee.value,x+78,y,{lineHeightFactor:1.18});y+=Math.max(9,fee.value.length*4.6+3)}}}}
 doc.setDrawColor(208,184,137);doc.line(14,273,196,273);doc.setFillColor(36,42,73);doc.roundedRect(14,277,88,11,2,2,'F');doc.setFillColor(232,221,200);doc.roundedRect(108,277,88,11,2,2,'F');doc.setTextColor(245,223,184);doc.setFontSize(10.5);doc.setFont('helvetica','bold');doc.textWithLink('WhatsApp Shiksha Guide',58,284,{align:'center',url:'https://wa.me/'+safePhone()+'?text='+encodeURIComponent(applicationMessage())});doc.setTextColor(36,42,73);doc.textWithLink('Email Shiksha Guide',152,284,{align:'center',url:'mailto:'+DATA.brand.email+'?subject='+encodeURIComponent(name(s.country)+' - '+s.label)});doc.setFont('helvetica','normal');doc.setFontSize(8.5);doc.setTextColor(112,106,94);doc.text('WhatsApp does not attach this PDF. Download and attach it manually.',14,293);doc.text((index+1)+' / '+pages.length,196,293,{align:'right'});
 });doc.setProperties({title:titleCase(name(s.country)+' - '+s.label)+' Checklist',author:DATA.brand.name});return doc
}



window.downloadPublicChecklistPDF=function(){const status=document.getElementById('checklist-pdf-status');try{if(!pdfReady)throw new Error('PDF not ready');makePDF().save(pdfFilename());
try { window.sgAnalyticsAllowed?.() && window.__lovableEvents?.track?.('project.checklist_download', {source:'worksheet'}); }
catch { /* Analytics must not interfere with the download. */ }
if(status)status.textContent='PDF downloaded. You can attach it manually to your WhatsApp enquiry.'}catch{if(status)status.textContent='PDF download failed. Please reload this page and try again.'}};
render();
})();

