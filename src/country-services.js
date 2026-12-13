import { db } from './client.js';
import { directory, escape as e, pathFor } from './shared.js';
import { flagMarkup } from './finder.js';
import { loadServiceChecklists, serviceCards } from './services.js';

const typeNames = { 'Tourist / Visitor': 'Visitor', Student: 'Study', 'Family / Dependent': 'Family or dependent', Work: 'Work permits' };

export function countryServicesMarkup(code) {
  return '<div class="sx sx-country-experience" data-country-catalogue="' + e(code) + '">' +
    '<div class="sx-country-title">' + flagMarkup(code) + '<h2>Visa services for ' +
    e(directory.find(country => country.code === code)?.name) + '</h2></div>' +
    '<div class="sx-country-content"><p><a href="' + pathFor('visa', code) + '">Open destination guidance</a> · ' +
    '<a href="' + pathFor('travel', code) + '">Open the travel checklist</a></p></div></div>';
}

export async function mountCountryServices(panel, catalogue) {
  const outlet = panel.querySelector('.sx-country-content');
  const code = panel.dataset.countryCatalogue;
  let rows;
  try {
    rows = await catalogue;
    if (!rows || !panel.isConnected) return;
  } catch {
    outlet.insertAdjacentHTML('afterbegin', '<p>Live service availability could not be loaded.</p>');
    return;
  }
  const offers = rows.filter(row => row.country_code === code);
  if (!offers.length) {
    outlet.insertAdjacentHTML('afterbegin', '<p>See the destination guidance and travel checklist, or <a href="/contact.html">ask us about your trip</a>.</p>');
    return;
  }
  const types = [...new Set(offers.map(offer => offer.purpose).filter(Boolean))];
  const selection = document.querySelector('#purpose')?.value || new URLSearchParams(location.search).get('purpose');
  let current = document.querySelector('#purpose') ? selection : types.includes(selection) ? selection : '';
  outlet.innerHTML = '<div class="sx-types" role="group" aria-label="Filter country visa services">' +
    [['', 'All services'], ...types.map(type => [type, typeNames[type] || type])].map(([key, label]) =>
      '<button type="button" data-country-purpose="' + e(key) + '">' + e(label) + '</button>').join('') +
    '</div><p class="sx-status" role="status"></p><div class="sx-offers"></div>' +
    '<p class="sx-country-links"><a href="/visa-finder/">Browse visas by destination</a></p>';
  const cards = outlet.querySelector('.sx-offers');
  const status = outlet.querySelector('.sx-status');
  let versions = [];
  function update() {
    outlet.querySelectorAll('[data-country-purpose]').forEach(button =>
      button.setAttribute('aria-pressed', String(button.dataset.countryPurpose === current)));
    const matched = offers.filter(offer => !current || offer.purpose === current);
    status.textContent = matched.length === 1 ? '1 available service' : matched.length + ' available services';
    cards.innerHTML = serviceCards(matched, versions, true);
  }
  outlet.addEventListener('click', event => {
    const button = event.target.closest('[data-country-purpose]');
    if (!button) return;
    current = button.dataset.countryPurpose;
    const choice = document.querySelector('#purpose');
    if (current && choice && choice.value !== current) {
      choice.value = current;
      choice.dispatchEvent(new Event('change', { bubbles: true }));
      return;
    }
    update();
  });
  panel.addEventListener('purpose-change', event => {
    current = event.detail;
    update();
  });
  update();
  try {
    versions = await loadServiceChecklists(db, offers.map(offer => offer.id), true);
    if (versions.length && panel.isConnected) update();
  } catch {
    status.textContent += ' · Document checklists are temporarily unavailable.';
  }
}
