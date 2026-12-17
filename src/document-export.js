import { escape as e, safeSource } from './shared.js';

// Pass only client-facing checklist fields. Never serialize the CRM record or a private URL.
export function exportTools(heading, rows, source='', staff=false) {
  if (!rows.length) return '';
  const items=rows.map(item=>typeof item==='string'?{label:item}:{label:item.label,note:item.note});
  const payload={heading,items,source:safeSource(source),staff};
  return '<div class="sg-export" data-export="'+e(JSON.stringify(payload))+'">'+
    '<div style="display:flex;gap:8px;flex-wrap:wrap;margin:12px 0">'+
    [['save','Download PDF'],['share','Share PDF'],['wa','WhatsApp'],['mail','Email']].map(([key,title])=>
      '<button type="button" data-doc-action="'+key+'" style="font:600 14px system-ui;min-height:44px;padding:10px 14px;border:1px solid #b8a582;border-radius:9px;'+
      (key==='save'?'background:#242a49;color:#fff':'background:#fffaf0;color:#242a49')+'">'+title+'</button>').join('')+
    '</div><small>'+(staff?'Review the checklist and confirm the recipient before sharing. ':'')+
    'Share PDF opens the device share menu where supported. WhatsApp and Email prepare a message for manual attachment.</small>'+
    '<p aria-live="polite" data-export-result></p></div>';
}

let ready;
function loadAsset(path){
  return new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src='/assets/'+path+'.js';
    script.onload=resolve;
    script.onerror=()=>{script.remove();reject(Error('Could not load document tools'));};
    document.head.append(script);
  });
}
function prepare(){
  return ready ||= Promise.all([window.jspdf || loadAsset('checklist-jspdf'),window.SG_CHECKLIST_BRAND || loadAsset('checklist-brand')])
    .catch(error=>{ready=undefined;throw error});
}
const clean = value => String(value??'').normalize('NFKC').replaceAll('₹','INR ').replaceAll('₱','PHP ')
  .replace(/[–—−]/g,'-').replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/→/g,' to ').replace(/•/g,'-')
  .replace(/\s+/g,' ').trim();

function createPDF(model){
  const lib=window.jspdf, brand=window.SG_CHECKLIST_BRAND;
  const pdf=new lib.jsPDF({unit:'mm',format:'a4',compress:false});
  const navy=[36,42,73],gold=[231,195,140],paper=[250,248,243],tan=[238,231,217];
  const [place,...titleParts]=model.heading.split(' · ');
  const title=clean(titleParts.join(' · ')||place);
  const country=titleParts.length?clean(place):'Shiksha Guide';
  const line=(str,x,y,size,color=navy,bold=false,align='left')=>{
    pdf.setFont('helvetica',bold?'bold':'normal');pdf.setFontSize(size);pdf.setTextColor(...color);
    pdf.text(str,x,y,{align});
  };
  const wrap=(text,width,size,bold=false)=>{
    pdf.setFont('helvetica',bold?'bold':'normal');pdf.setFontSize(size);
    return pdf.splitTextToSize(clean(text),width);
  };
  const fill=(x,y,w,h,color,r=0)=>{
    pdf.setFillColor(...color);
    if(r)pdf.roundedRect(x,y,w,h,r,r,'F');else pdf.rect(x,y,w,h,'F');
  };
  let y=0,page=0,number=0;
  function header(){
    if(page++)pdf.addPage();
    fill(0,0,210,297,paper);fill(0,0,210,25,navy);fill(0,25,210,1,gold);
    pdf.addImage(brand.logo,'PNG',13,1,68,23,'sg','FAST');
    line('Your Compass To Success',196,11,10,gold,false,'right');
    line('Prepare  /  Tick  /  Connect',196,18,9,tan,false,'right');
    pdf.setFont('helvetica','bold');pdf.setFontSize(9);
    const width=Math.min(122,pdf.getTextWidth(country)+9);
    fill(14,31,width,7,country==='Canada'?[151,69,65]:[55,89,126],1.5);
    line(country,18,35.8,9,[255,255,255],true);
    line('Your Document Guide',18+width,35.8,9,[122,91,39],true);
    pdf.setFont('times','bold');pdf.setFontSize(23);pdf.setTextColor(...navy);
    const lines=pdf.splitTextToSize(title,182);
    pdf.text(lines,14,48,{lineHeightFactor:1.1});y=48+(lines.length-1)*9;
    line('Prepare the documents that apply to you. Tick each box as you review it.',14,y+7,10.5,[86,87,95]);
    if(page===1){
      line('Applicant name',14,y+16,10);
      const field=new lib.AcroFormTextField();
      field.fieldName='Applicant_Name';field.Rect=[44,y+11,106,7];field.fontSize=11;field.value='';
      fill(44,y+11,106,7,[255,255,255],1);pdf.addField(field);
      line('Digital checklist',196,y+16,10,[122,91,39],true,'right');y+=24;
    }else y+=13;
  }
  header();
  function section(name,rows,boxes=false){
    if(!rows.length)return;
    number++;
    let needsHeading=true;
    for(const [i,row] of rows.entries()){
      const label=wrap(row.label,boxes?164:172,11.5);
      const note=row.note?wrap(row.note,boxes?164:172,10):[];
      let lines=[...label.map(t=>[t,false]),...note.map(t=>[t,true])];
      let first=true;
      while(lines.length){
        if(y+(needsHeading?16:0)+7+Math.min(30,lines.length)*5>269){header();needsHeading=true;}
        if(needsHeading){
          fill(14,y,182,13,tan,2);pdf.setFillColor(...navy);pdf.circle(21,y+6.5,4.4,'F');
          line(String(number).padStart(2,'0'),21,y+7.8,9,gold,true,'center');
          line(name+(i||!first?' (continued)':''),29,y+8.2,12,navy,true);
          y+=16;needsHeading=false;
        }
        const chunk=lines.splice(0,Math.max(1,Math.floor((269-y-7)/5)));
        const height=5+chunk.length*5;
        fill(14,y,182,height,[255,255,255],1.5);
        if(boxes&&first){
          const box=new lib.AcroFormCheckBox();
          box.fieldName='Document_'+(i+1);box.Rect=[17,y+2.4,5,5];box.fontSize=12;
          box.value=box.appearanceState=row.checked?'On':'Off';
          pdf.setDrawColor(151,136,107);pdf.roundedRect(17,y+2.4,5,5,.6,.6);pdf.addField(box);
        }
        for(const [j,[t,muted]] of chunk.entries())line(t,boxes?25:18,y+6+j*5,muted?10:11.5,muted?[90,92,99]:navy);
        y+=height+2;first=false;
      }
    }
  }
  section('Document checklist',model.items,true);
  section('Before you file',model.notes.map(label=>({label})));
  if(model.costs.length){
    const blockHeight=16+model.costs.reduce((n,t)=>n+7+5*wrap(t,172,11.5).length,0);
    if(y+blockHeight>269 && blockHeight<=207)header();
    section('Application costs',model.costs.map(label=>({label})));
  }
  const links=[...new Set(model.sources.filter(Boolean))];
  if(links.length){
    if(y+Math.min(3,links.length)*7+7>270)header();
    for(const [i,href] of links.entries()){
      if(y+7>270)header();
      const label='Official reference '+(i+1)+'  /  '+new URL(href).hostname;
      line(label,15,y+4,9,[44,81,121],true);
      pdf.link(14,y,182,6,{url:href});y+=7;
    }
  }
  const count=pdf.getNumberOfPages();
  const subject=clean(model.heading)+' checklist';
  for(let i=1;i<=count;i++){
    pdf.setPage(i);pdf.setDrawColor(208,184,137);pdf.line(14,273,196,273);
    fill(14,277,88,11,navy,2);fill(108,277,88,11,tan,2);
    line('WhatsApp Shiksha Guide',58,284,10.5,gold,true,'center');
    line('Email Shiksha Guide',152,284,10.5,navy,true,'center');
    pdf.link(14,277,88,11,{url:'https://wa.me/'+brand.phone+'?text='+encodeURIComponent('Please guide me on the '+subject+'.')});
    pdf.link(108,277,88,11,{url:'mailto:'+brand.email+'?subject='+encodeURIComponent(subject)});
    line('Save your copy in a PDF reader that supports forms. Check current rules before applying.',14,293,8.5,[99,95,87]);
    line(i+' / '+count,196,293,8.5,navy,false,'right');
  }
  pdf.setProperties({title:subject,author:'Shiksha Guide'});
  return new File([pdf.output('blob')],'SG-'+subject.replace(/[^a-z0-9]+/gi,'-').slice(0,110)+'.pdf',{type:'application/pdf'});
}

function collect(root){
  const model=JSON.parse(root.dataset.export);
  const list=root.closest('.sg-documents') || root.closest('article.sg-selected')?.querySelector('.sg-documents');
  const article=list?.closest('article');
  const ticks=list?.querySelectorAll('input[type=checkbox]');
  model.items.forEach((row,i)=>row.checked=Boolean(ticks?.[i]?.checked));
  model.notes=Array.from(list?.querySelectorAll('.route-notes li')||[],li=>li.textContent);
  model.sources=[model.source,safeSource(list?.querySelector('.route-notes a')?.href)];
  model.costs=[];
  // Read only the public tariff attached to this service. Never pull CRM billing or other cards.
  if(article?.querySelector('.sg-documents')===list){
    const ref=article.querySelector('.visitor-tariff');
    if(ref){
      model.costs.push(...Array.from(ref.querySelectorAll('p,li'),el=>el.textContent));
      model.sources.push(...Array.from(ref.querySelectorAll('a'),a=>safeSource(a.href)));
      const reviewed=ref.querySelector('small')?.textContent.match(/Reviewed [0-9-]+/)?.[0];
      if(reviewed)model.costs.push(reviewed);
    }
    for(const entry of article.querySelectorAll('.fee-lines dt')){
      const amount=entry.nextElementSibling;
      if(!amount)continue;
      const copy=amount.cloneNode(true);
      copy.querySelector('small')?.remove();
      const checked=amount.querySelector('small')?.textContent.match(/Checked [0-9-]+/)?.[0];
      model.costs.push(entry.textContent+' - '+copy.textContent+(checked?' ('+checked+')':''));
      model.sources.push(safeSource(amount.querySelector('a')?.href));
    }
    if(model.costs.length)model.costs.push('Check which charges apply before payment. Options may be alternatives.');
  }
  return model;
}
function download(file){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(file);a.download=file.name;
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}

async function exportDocument(button){
  const root=button.closest('.sg-export');
  const status=root.querySelector('[data-export-result]');
  const action=button.dataset.docAction;
  if(root.hasAttribute('aria-busy'))return;
  root.setAttribute('aria-busy','true');status.textContent='Preparing your PDF…';
  try {
    await prepare();
    if(!root.isConnected)return;
    const model=collect(root);
    const file=createPDF(model);
    const title=model.heading+' checklist';
    const message=model.staff?'Please review the attached document checklist and let us know if you have questions.':
      'Hello Shiksha Guide, please help me review the attached '+title+'.';
    if(action==='share'&&navigator.share&&navigator.canShare?.({files:[file]})){
      try{
        await navigator.share({files:[file],title,text:message});
        status.textContent='Share menu closed. Check the selected app to confirm delivery.';return;
      }catch(error){if(error.name==='AbortError'){status.textContent='Sharing cancelled.';return;}}
    }
    download(file);
    if(action==='save'){status.textContent='Check your downloads for '+file.name+'.';return;}
    status.textContent='Attach '+file.name+' from Downloads before sending. ';
    const link=document.createElement('a');
    link.rel='noopener noreferrer';link.target='_blank';
    const brand=window.SG_CHECKLIST_BRAND;
    const wa='https://wa.me/'+(model.staff?'':brand.phone)+'?text='+encodeURIComponent(message);
    const mail='mailto:'+(model.staff?'':brand.email)+'?subject='+encodeURIComponent(title)+'&body='+encodeURIComponent(message);
    for(const [key,name,href] of [['wa','WhatsApp',wa],['mail','email',mail]]){
      if(action!=='share'&&action!==key)continue;
      const a=link.cloneNode();a.href=href;a.textContent='Open '+name;status.append(a,' ');
    }
  } catch {status.textContent='PDF unavailable. Reload this page and try again.';}
  finally {root.removeAttribute('aria-busy');}
}
if(typeof document!=='undefined'){
  document.addEventListener('click',event=>{
    const button=event.target.closest('button[data-doc-action]');
    if(button)void exportDocument(button);
  });
}
