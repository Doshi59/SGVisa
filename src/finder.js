import {priority,continents} from './visitor-priority.js';
import { featuredCountries as popular, matchesDestination, directory, purposes, pathFor, escape as e } from './shared.js';
import { visaEntryResources } from './indian-passport-entry.js';

import { journeyFields } from './journey.js';
const regionNames = [...new Set(directory.map(item => item.region))].sort();
const purposeLabels = { 'Tourist / Visitor': 'Visitor', Student: 'Study', 'Family / Dependent': 'Family or dependent', Work: 'Work' };
const approvedFlags = new Set(["AR","AU","AZ","BB","BH","BR","BT","CN","DE","EG","ES","FJ","GE","ID","IE","JM","JO","JP","KE","KH","KR","KW","LA","LK","MA","MM","MN","MT","MU","MV","MX","MY","NP","NZ","OM","PH","QA","RS","RU","SA","SC","SG","TH","TR","TZ","VN","ZA"]);
const flag = code => /^[A-Z]{2}$/.test(code)
  ? String.fromCodePoint(...[...code].map(letter => letter.charCodeAt(0) - 65 + 0x1f1e6))
  : '';

export function flagMarkup(code) {
  if (['DE','IE'].includes(code)) return '<span class="finder-flag" aria-hidden="true">' + flag(code) + '</span>';
  if (approvedFlags.has(code)) {
    return '<img class="finder-flag-image" src="/assets/' + code.toLowerCase() + '.svg" width="44" height="30" alt="" loading="lazy">';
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
    '<div><strong>' + e(name) + '</strong><small>' + e(region) + ' · ' + (offered.get(code)===0?'Information only':offered.get(code) + (offered.get(code) === 1 ? ' service' : ' services')) + '</small></div><span aria-hidden="true">↗</span></a>' +
    '<div class="finder-actions">' +
    '<a class="button" href="' + e(pathFor('visa', code) + '?purpose=' + encodeURIComponent(purpose)) + '">Visa guidance</a>' +
    '<a class="button" href="' + e(pathFor('travel', code) + '?purpose=' + encodeURIComponent(purpose)) + '">Travel checklist</a>' +
    '</div></article>'
  ).join('');
}

export function finderPage(purpose) {
  return '<div class="finder-intro sx-finder-hero">' +
    '<h1>Visa by Destination</h1>' +
    '<p>Choose your destination and purpose. We help Indian passport holders applying from India and abroad.</p><div class="finder-shortcuts" aria-label="Featured destinations">' +
    popular.slice(0, 2).map(code => '<a href="' + pathFor('visa', code) + '">' + flagMarkup(code) + e(directory.find(item => item.code === code).name) + '</a>').join('') +
    '</div></div>' +
    journeyFields() + '<section class="panel" aria-label="Filter destinations"><div class="finder-filters">' +
    '<label class="field">Search destination<input id="finder-search" type="search" autocomplete="off" placeholder="Type a country or territory"></label>' +
    '<label class="field">Region<select id="finder-region"><option value="">All regions</option>' +
    regionNames.map(name => '<option value="' + e(name) + '">' + e(name) + '</option>').join('') + '</select></label>' +
    '<label class="field">Purpose of travel<select id="finder-purpose">' +
    purposes.map(name => '<option value="' + e(name) + '"' + (name === purpose ? ' selected' : '') + '>' + e(name) + '</option>').join('') +
    '</select></label></div><div class="finder-purpose-chips" role="group" aria-label="Quick purpose filters">' +
    Object.entries(purposeLabels).map(([value, label]) => '<button type="button" data-finder-purpose="' + e(value) + '" aria-pressed="' + String(value === purpose) + '">' + e(label) + '</button>').join('') + '</div></section>' +
    '<label id="priority-control" hidden><input type="checkbox" id="priority-only" checked> Show featured visitor destinations first, grouped by continent</label>' +
    '<p id="finder-count" role="status">Checking available destinations…</p>' +
    '<div class="grid finder-grid" id="finder-results"></div>' + visaEntryResources();
}

export function refreshFinder(purpose, catalogue) {
  const search = document.querySelector('#finder-search');
  const region = document.querySelector('#finder-region');
  const results = document.querySelector('#finder-results');
  const count = document.querySelector('#finder-count');
  if (!search || !region || !results || !count || !catalogue) return;
  const offered = new Map();
  for (const row of catalogue) if (row.purpose === purpose) offered.set(row.country_code, (offered.get(row.country_code) || 0) + 1);
  document.querySelectorAll('[data-finder-purpose]').forEach(button =>
    button.setAttribute('aria-pressed', String(button.dataset.finderPurpose === purpose)));
  document.querySelectorAll('.finder-shortcuts a').forEach(link => {
    link.search = new URLSearchParams({ purpose });
    link.hidden = !offered.has(link.pathname.split('/')[2].toUpperCase());
  });
  const term = search.value.trim();
  const toggle=document.querySelector('#priority-only');
  const visitor=purpose==='Tourist / Visitor';
  const featured=visitor && priority.some(c=>offered.has(c)) && offered.size>10;
  document.querySelector('#priority-control').hidden=!featured;
  const grouped=featured && toggle.checked && !term;
  if(featured)offered.set('AU',0);
  const items = directory.filter(item => offered.has(item.code) && (!region.value || item.region === region.value) &&
    matchesDestination(item, term));
  if (!term) items.sort((a, b) => {
    const rank = code => popular.includes(code) ? popular.indexOf(code) : popular.length;
    return rank(a.code) - rank(b.code) || a.name.localeCompare(b.name);
  });
  if(grouped) {
    const first=items.filter(d=>priority.includes(d.code)).sort((a,b)=>priority.indexOf(a.code)-priority.indexOf(b.code));
    const rest=items.filter(d=>!priority.includes(d.code));
    results.innerHTML=continents.map(region=>{
      const rows=first.filter(x=>x.region===region);
      return rows.length?'<h2 class="priority-region">'+e(region)+' · '+rows.length+'</h2>'+cards(rows,purpose,offered):'';
    }).join('')+(rest.length?'<h2 class="priority-region">More destinations</h2>'+cards(rest,purpose,offered):'');
  } else results.innerHTML = cards(items, purpose, offered);
  count.textContent = items.length
    ? items.length + (items.length === 1 ? ' destination' : ' destinations')
    : 'No matching destinations. Try another country or service type.';
}
