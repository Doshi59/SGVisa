import { directory, featuredCountries, matchesDestination, escape as e, pathFor } from './shared.js';
import { loadCatalogue, serviceCards, loadServiceChecklists, fillDocuments } from './services.js';
import { verifiedLandmarks } from './landmark-media.js';
import { flagMarkup } from './finder.js';
import styles from './simple-navigation.css?inline';

if (!document.querySelector('#sg-navigation-style')) {
  const sheet = document.createElement('style');
  sheet.id = 'sg-navigation-style';
  sheet.textContent = styles;
  document.head.append(sheet);
}

const labels = {'Tourist / Visitor':'Visitor', Student:'Study', 'Family / Dependent':'Family', Work:'Work'};
const goals = {
  'Schengen visitor visa':'Visit the Schengen area',
  'Standard Visitor visa':'Visit the UK',
  'Dubai visitor visa':'Visit Dubai',
  'Visitor visa':'Visit family or go on holiday',
  'B1/B2 visitor visa':'Visit for tourism, family or business',
  'Student visa':'Study abroad',
  'F-1 student visa':'Study in the US',
  'Study permit extension':'Extend my study permit',
  'Post-graduation work permit':'Work after graduation (information only)',
  'Open work permit':'Apply for an open work permit',
  'Dependent visa':'Join a family member'
};
const places = new Map(directory.map(place=>[place.code,place]));
const rank = (code,list) => list.includes(code) ? list.indexOf(code) : list.length;

export async function mountPicker(root, db, hero) {
  let heading = hero ? 'h2' : 'h1';
  const intro = 'We help Indian passport holders prepare visa applications. Choose a country to check documents and fees.';
  if (hero) {
    hero.querySelector('h1').innerHTML = 'Visa <em>services</em>';
    hero.querySelector('p').textContent = 'We help Indian passport holders prepare visa applications and organise documents.';
    hero.querySelector('a')?.remove();
  }
  root.classList.add('sg-picker');
  root.removeAttribute('aria-live');
  root.innerHTML = '<p role="status">Finding available destinations…</p>';
  let rows;
  try {
    rows = await loadCatalogue(db);
    if (!root.isConnected) return;
    if (!rows) throw Error('Availability');
  } catch {
    root.innerHTML = '<p>We couldn’t load the visa options. <a href="">Try again</a> or <a href="/contact.html">contact Shiksha Guide</a>.</p>';
    return;
  }
  if (!rows.length) {
    root.innerHTML = serviceCards([]) + '<a href="/contact.html">Contact us</a>';
    return;
  }
  const countries = new Map();
  for (const row of rows) {
    if (!countries.has(row.country_code)) countries.set(row.country_code, []);
    countries.get(row.country_code).push(row);
  }
  let search = '', region = '', limit = 6, typeMode = false;
  const types = [...new Set(rows.map(row=>row.purpose).filter(Boolean))];
  const priority = [...featuredCountries,'AU','NZ','FR','IT','DE','MY','CH'];
  const currentURL = () => new URL(location.href);
  function url(code='',type='',service='') {
    const u=currentURL();
    for (const key of ['country','purpose','type','service']) u.searchParams.delete(key);
    if (code) u.searchParams.set('country',code);
    if (type) u.searchParams.set('type',type);
    if (service) u.searchParams.set('service',service);
    return e(u.pathname+u.search);
  }
  const title = text => '<'+heading+' tabindex="-1" class="sg-question">'+text+'</'+heading+'>';
  const link = (href,txt) => '<a data-step href="'+href+'">'+txt+'</a>';
  function render(focus=false) {
    const q=currentURL().searchParams;
    const code=q.get('country')?.toUpperCase() || (countries.size===1 ? countries.keys().next().value : '');
    const type=q.get('type') || q.get('purpose') || '';
    const id=q.get('service');
    const place=places.get(code);
    const relevant=offer=>!type || type===offer.purpose;
    const options=(countries.get(code)||[]).filter(relevant).sort((a,b)=>rank(a.purpose,Object.keys(labels))-rank(b.purpose,Object.keys(labels)) || a.title.localeCompare(b.title));
    const selected=id ? options.find(o=>o.id===id || o.title===id) : options.length===1 ? options[0] : null;
    if(hero) hero.hidden=Boolean(code);
    heading=hero && !code?'h2':'h1';
    if(!code) {
      destinations(type);
    } else {
      const back = countries.size>1 || type ? link(url('',countries.size>1?type:''),'← Change country') : '';
      const change = id && options.length>1 ? link(url(code,type),'Change service') :
        type && countries.get(code)?.some(o=>!relevant(o)) ? link(url(code),'All services for this country') : '';
      root.innerHTML='<div class="sg-step-nav">'+back+change+'</div>';
      if(!options.length || (id && !selected)) {
        root.innerHTML+=title('This option is unavailable')+'<p>Please choose another service or <a href="/enquire/">ask us about your trip</a>.</p>'+link(url(countries.has(code)?code:''),'See available options');
      } else if (!selected) {
        root.innerHTML+='<div class="sg-place">'+flagMarkup(code)+e(place.name)+'</div>'+title('What would you like to do?')+
          '<div class="sg-goals">'+options.map(o=>link(url(code,type,o.id),'<strong>'+e(goals[o.title] || o.title)+'</strong>'+(goals[o.title]?'<small>'+e(o.title)+'</small>':''))).join('')+'</div>';
      } else {
        root.innerHTML+=title(flagMarkup(code)+e(place.name))+'<div class="sx-offers">'+serviceCards([selected],null,'guided')+'</div>'+
          '<p><a href="'+pathFor('visa',code)+'?purpose='+encodeURIComponent(selected.purpose||'')+'">Read the '+e(place.name)+' visa guide</a></p>';
        const outlet=root.querySelector('.sx-offers');
        loadServiceChecklists(db,[selected.id],true).then(versions=>{
          if(outlet.isConnected) fillDocuments(outlet,[selected],versions);
        }).catch(()=>{if(outlet.isConnected) fillDocuments(outlet,[selected],false)});
      }
    }
    if(focus) {
      root.querySelector('.sg-question')?.focus({preventScroll:true});
      root.scrollIntoView({block:'start'});
    }
  }
  function destinations(type) {
    typeMode=Boolean(type);
    const regions=[...new Set(directory.filter(d=>countries.get(d.code)?.some(r=>!type||r.purpose===type)).map(d=>d.region))].sort();
    const chip=(key,value,label)=>'<button type="button" data-'+key+'="'+e(value)+'">'+e(label)+'</button>';
    if (!regions.includes(region)) region='';
    root.innerHTML=title('Where are you going?')+(!hero?'<p class="sg-lead">'+intro+'</p>':'')+
      '<div class="sg-search"><input type="search" aria-label="Search destinations" id="sx-query" autocomplete="off" placeholder="Search by country">'+
      (types.length>1?'<button type="button" aria-controls="sg-types" aria-expanded="'+typeMode+'" data-switch>'+(typeMode?'By country':'By visa type')+'</button>':'')+'</div>'+
      '<div id="sg-types" class="sg-chips" '+(typeMode?'':'hidden')+'>'+types.map(t=>chip('type-filter',t,labels[t]||t)).join('')+'</div>'+
      '<div class="sg-chips sg-continents">'+(regions.length>1?['',...regions].map(r=>chip('region',r,r||'All')).join(''):'')+'</div>'+
      '<div id="sx-results"><div id="sx-service-overview"></div></div>';
    const input=root.querySelector('#sx-query');
    input.value=search;
    const results=root.querySelector('#sx-service-overview');
    function show() {
      for (const b of root.querySelectorAll('[data-region],[data-type-filter]')) {
        b.setAttribute('aria-pressed', String(b.hasAttribute('data-region') ? b.dataset.region===region : b.dataset.typeFilter===type));
      }
      const matches=directory.filter(p=>(!region || p.region===region) && matchesDestination(p,search) && countries.get(p.code)?.some(r=>!type||r.purpose===type));
      matches.sort((a,b)=>rank(a.code,priority)-rank(b.code,priority)||a.name.localeCompare(b.name));
      const cards=matches.slice(0,limit).map(({code,name})=>{
        const categories=[...new Set(countries.get(code).filter(r=>!type||r.purpose===type).sort((a,b)=>rank(a.purpose,Object.keys(labels))-rank(b.purpose,Object.keys(labels))).map(r=>labels[r.purpose]||r.purpose).filter(Boolean))];
        const image=Object.hasOwn(verifiedLandmarks,code)?'<span class="sg-landscape" style="background-image:url(/staging-destination-media/photos/'+code.toLowerCase()+'.jpg)"></span>':'';
        return '<article class="sg-service-card"><a data-step data-sx-country="'+code+'" href="'+url(code,type)+'">'+image+
          '<div class="sg-choice">'+flagMarkup(code)+'<div><h3>'+e(name)+'</h3><small>'+categories.map(e).join(' · ')+'</small></div></div></a></article>';
      });
      results.innerHTML='<span class="sg-sr" role="status">'+matches.length+' destinations</span>'+(cards.length?'<div class="sx-country-grid">'+cards.join('')+'</div>'+
        (matches.length>limit?'<button class="sg-more" type="button">Show more destinations</button>':''):
        '<p>No destinations match. '+link(url(),'Clear filters')+' or <a href="/enquire/">ask about your destination</a>.</p>');
      results.querySelector('.sg-more')?.addEventListener('click',()=>{
        const old=limit;
        limit+=12; show();
        results.querySelectorAll('a')[old]?.focus();
      });
    }
    input.addEventListener('input',()=>{search=input.value;region='';limit=6;show()});
    input.addEventListener('keydown',event=>{
      if(event.key==='Enter' && results.querySelectorAll('[data-sx-country]').length===1) results.querySelector('[data-sx-country]').click();
    });
    root.querySelectorAll('[data-region]').forEach(b=>b.onclick=()=>{
      region=b.dataset.region;search=input.value='';limit=6;show();
    });
    root.querySelector('[data-switch]')?.addEventListener('click',event=>{
      if(typeMode) {navigate(url());return}
      typeMode=true;
      root.querySelector('#sg-types').hidden=false;
      event.currentTarget.setAttribute('aria-expanded','true');
      event.currentTarget.textContent='By country';
    });
    root.querySelectorAll('[data-type-filter]').forEach(b=>b.onclick=()=>navigate(url('',b.dataset.typeFilter)));
    show();
  }
  function navigate(href) {
    const next=new URL(href,location.href);
    if(!next.searchParams.has('country') && !currentURL().searchParams.has('country')) {region=search='';limit=6}
    history.pushState({},'',next);
    render(true);
  }
  root.addEventListener('click',event=>{
    const a=event.target.closest('a[data-step]');
    if(!a||event.defaultPrevented||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    event.preventDefault();navigate(a.href);
  });
  window.addEventListener('popstate',function onBack(){
    if(root.isConnected)render();else window.removeEventListener('popstate',onBack);
  });
  render();
}
