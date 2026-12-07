import { directory, purposes, pathFor, escape as e } from './shared.js';

const regionNames = [...new Set(directory.map(item => item.region))].sort();
const normalize = text => String(text).normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('en');
const approvedFlags = new Set(["AR","AU","AZ","BB","BH","BR","BT","CN","DE","EG","ES","FJ","GE","ID","IE","JM","JO","JP","KE","KH","KR","KW","LA","LK","MA","MM","MN","MT","MU","MV","MX","MY","NP","NZ","OM","PH","QA","RS","RU","SA","SC","SG","TH","TR","TZ","VN","ZA"]);
const flag = code => /^[A-Z]{2}$/.test(code)
  ? String.fromCodePoint(...[...code].map(letter => letter.charCodeAt(0) - 65 + 0x1f1e6))
  : '';

function flagMarkup(code) {
  if (approvedFlags.has(code)) {
    return '<img class="finder-flag-image" src="/assets/' + code.toLowerCase() + '.svg" width="44" height="30" alt="" loading="lazy">';
  }
  return '<span class="finder-flag" aria-hidden="true">' + flag(code) + '</span>';
}

function cards(items, purpose) {
  return items.map(({ name, code, region }) =>
    '<article class="tile finder-card">' +
    '<div class="finder-card-heading">' + flagMarkup(code) +
    '<div><strong>' + e(name) + '</strong><small>' + e(region) + '</small></div></div>' +
    '<div class="finder-actions">' +
    '<a class="button" href="' + e(pathFor('visa', code) + '?purpose=' + encodeURIComponent(purpose)) + '">Visa guidance</a>' +
    '<a class="button" href="' + e(pathFor('travel', code) + '?purpose=' + encodeURIComponent(purpose)) + '">Travel checklist</a>' +
    '</div></article>'
  ).join('');
}

export function finderPage(purpose) {
  return '<div class="finder-intro"><p class="eyebrow">Shiksha Guide · Destination explorer</p>' +
    '<h1>Find visa and travel guidance</h1>' +
    '<p>Start with your destination and reason for travel. Browse all ' + directory.length +
    ' destinations without assuming visa eligibility or entry permission.</p></div>' +
    '<section class="panel" aria-label="Filter destinations"><div class="finder-filters">' +
    '<label class="field">Search destination<input id="finder-search" type="search" autocomplete="off" placeholder="Type a country or territory"></label>' +
    '<label class="field">Region<select id="finder-region"><option value="">All regions</option>' +
    regionNames.map(name => '<option value="' + e(name) + '">' + e(name) + '</option>').join('') + '</select></label>' +
    '<label class="field">Purpose of travel<select id="finder-purpose">' +
    purposes.map(name => '<option value="' + e(name) + '"' + (name === purpose ? ' selected' : '') + '>' + e(name) + '</option>').join('') +
    '</select></label></div></section>' +
    '<p class="muted finder-warning">Visa-free, eVisa, visa-on-arrival and transit arrangements must be confirmed for your passport type, route, travel purpose and current entry rules. Only owner-approved research is displayed as guidance on destination pages.</p>' +
    '<p id="finder-count" role="status">' + directory.length + ' destinations</p>' +
    '<div class="grid finder-grid" id="finder-results">' + cards(directory, purpose) + '</div>';
}

export function refreshFinder(purpose) {
  const search = document.querySelector('#finder-search');
  const region = document.querySelector('#finder-region');
  const results = document.querySelector('#finder-results');
  const count = document.querySelector('#finder-count');
  if (!search || !region || !results || !count) return;
  const term = normalize(search.value.trim());
  const items = directory.filter(item => (!region.value || item.region === region.value) &&
    (!term || normalize(item.name).includes(term) || item.code.toLocaleLowerCase('en') === term));
  results.innerHTML = cards(items, purpose);
  count.textContent = items.length
    ? items.length + (items.length === 1 ? ' destination' : ' destinations')
    : 'No matching destinations. Try a different country name or region.';
}
