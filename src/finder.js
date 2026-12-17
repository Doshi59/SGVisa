import {priority,continents} from './visitor-priority.js';
import { featuredCountries as popular, matchesDestination, directory, purposes, pathFor, escape as e } from './shared.js';
import { visaEntryResources } from './indian-passport-entry.js';

import { journeyFields } from './journey.js';
const regionNames = [...new Set(directory.map(item => item.region))].sort();
const purposeLabels = { 'Tourist / Visitor': 'Visitor', Student: 'Study', 'Family / Dependent': 'Family or dependent', Work: 'Work' };
const illustratedAssets = new Set(["AR","AU","AZ","BB","BH","BR","BT","CN","DE","EG","ES","FJ","GE","ID","IE","JM","JO","JP","KE","KH","KR","KW","LA","LK","MA","MM","MN","MT","MU","MV","MX","MY","NP","NZ","OM","PH","QA","RS","RU","SA","SC","SG","TH","TR","TZ","VN","ZA"]);
const flag = code => /^[A-Z]{2}$/.test(code)
  ? String.fromCodePoint(...[...code].map(letter => letter.charCodeAt(0) - 65 + 0x1f1e6))
  : '';

export function flagMarkup(code) {
  if (illustratedAssets.has(code)) {
    return '<span class="finder-flag" aria-hidden="true">' + flag(code) + '</span>';
  }
  // Missing flags are sourced from Flagpedia's public-domain SVG collection.
  if (import.meta.env.VITE_STAGING_DESTINATION_MEDIA !== 'false') {
    return '<img class="finder-flag-image" src="/staging-destination-media/flags/' + code.toLowerCase() +
      '.svg" width="44" height="30" alt="" loading="lazy">';
  }
  return '<span class="finder-flag" aria-hidden="true">' + flag(code) + '</span>';
}

function cards(items, purpose, offered) {
  return items.map(({ name, code, region }) =>
    '<article class="tile finder-card">' +
    '<a class="finder-card-heading" href="' + e(pathFor('visa', code) + '?purpose=' + encodeURIComponent(purpose)) + '">' + flagMarkup(code) +
    '<div><strong>' + e(name) + '</strong><small>' + e(region) + ' · ' + (offered.get(code)===0?'Information only':(purposeLabels[purpose] || e(purpose))) + '</small></div><span aria-hidden="true">↗</span></a>' +
    '<div class="finder-actions">' +
    '<a class="button" href="' + e(pathFor('visa', code) + '?purpose=' + encodeURIComponent(purpose)) + '">Visa guidance</a>' +
    '<a class="button" href="' + e(pathFor('travel', code) + '?purpose=' + encodeURIComponent(purpose)) + '">Travel checklist</a>' +
    '</div></article>'
  ).join('');
}

export function finderPage(purpose) {
  return '<div class="finder-intro sx-finder-hero">' +
    '<div class="eyebrow">Visa Guide &amp; Checklist</div><h1>Which documents <em>do you need?</em></h1>' +
    '<p>Choose where you’re going and why to see your visa checklist.</p></div>' +
    '<section class="panel" aria-label="Filter destinations"><div class="finder-filters">' +
    '<label class="field">Search destination<input id="finder-search" type="search" autocomplete="off" placeholder="Type a country or territory"></label>' +
    '<label class="field">Region<select id="finder-region"><option value="">All regions</option>' +
    regionNames.map(name => '<option value="' + e(name) + '">' + e(name) + '</option>').join('') + '</select></label>' +
    '<label class="field sg-purpose-select">Purpose of travel<select id="finder-purpose">' +
    purposes.map(name => '<option value="' + e(name) + '"' + (name === purpose ? ' selected' : '') + '>' + e(purposeLabels[name] || name) + '</option>').join('') +
    '</select></label></div></section>' +
    '<p id="finder-count" role="status">Checking available destinations…</p>' +
    '<div class="grid finder-grid" id="finder-results"></div>' + '<details class="finder-profile"><summary>Personalise guidance for your application</summary>' + journeyFields() + '</details>' + visaEntryResources();
}

export function refreshFinder(purpose, catalogue) {
  const search = document.querySelector('#finder-search');
  const region = document.querySelector('#finder-region');
  const results = document.querySelector('#finder-results');
  const count = document.querySelector('#finder-count');
  if (!search || !region || !results || !count || !catalogue) return;
  const offered = new Map();
  for (const row of catalogue) if (row.purpose === purpose) offered.set(row.country_code, (offered.get(row.country_code) || 0) + 1);
  const term = search.value.trim();
  const visitor=purpose==='Tourist / Visitor';
  const featured=visitor && priority.some(c=>offered.has(c)) && offered.size>10;
  const grouped=featured && !region.value && !term;
  if(featured)offered.set('AU',0);
  const items = directory.filter(item => offered.has(item.code) && (!region.value || item.region === region.value) &&
    matchesDestination(item, term));
  if (!term) items.sort((a, b) => {
    const rank = code => popular.includes(code) ? popular.indexOf(code) : popular.length;
    return rank(a.code) - rank(b.code) || a.name.localeCompare(b.name);
  });
  if(grouped) {
    const first=items.filter(d=>priority.includes(d.code)).sort((a,b)=>priority.indexOf(a.code)-priority.indexOf(b.code));
    const rest=items.filter(d=>!priority.includes(d.code) && !['CA','US'].includes(d.code));
    const pinned=items.filter(x=>['CA','US'].includes(x.code));
    results.innerHTML=cards(pinned,purpose,offered)+continents.map(region=>{
      const rows=first.filter(x=>x.region===region && !pinned.includes(x));
      return rows.length?'<h2 class="priority-region">'+e(region)+'</h2>'+cards(rows,purpose,offered):'';
    }).join('')+(rest.length?'<h2 class="priority-region">More destinations</h2>'+cards(rest,purpose,offered):'');
  } else results.innerHTML = cards(items, purpose, offered);
  limitDestinations(results);
  count.textContent = items.length
    ? ''
    : 'No matching destinations. Try another country or service type.';
}

// Keep the full filtered list searchable and reveal it in manageable groups.
export function limitDestinations(list) {
  if(!list) return;
  list.parentElement.querySelector('[data-expand="'+list.id+'"]')?.remove();
  const cards = [...list.querySelectorAll('.tile')];
  if (cards.length<=8) return;
  const more=document.createElement('button');
  more.type='button';
  more.className='sg-more';
  more.dataset.expand=list.id;
  more.setAttribute('aria-controls',list.id);
  more.textContent='Show more destinations';
  list.after(more);
  let limit=8;
  function reveal(){
    cards.forEach((card,index)=>card.hidden=index>=limit);
    list.querySelectorAll('.priority-region').forEach(h=>h.hidden=Boolean(h.nextElementSibling?.hidden));
    more.hidden=limit>=cards.length;
  }
  more.onclick=()=>{
    const next=cards[limit];
    limit+=16;
    reveal();
    (next?.querySelector('a') || next)?.focus();
  };
  reveal();
}
