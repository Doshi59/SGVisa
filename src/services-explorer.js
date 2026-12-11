import './services-explorer.css';
import { bindPublicEnquiry, enquiryForm } from './public-enquiry.js';
import { db } from './client.js';
import { countryServicesMarkup, mountCountryServices } from './country-services.js';
import { flagMarkup } from './finder.js';
import { loadCatalogue, loadServiceChecklists, serviceCards } from './services.js';
import { directory, escape as e, pathFor } from './shared.js';

bindPublicEnquiry();

const contact = document.querySelector('[data-visa-contact]');
if (contact) {
  contact.innerHTML = enquiryForm(new URLSearchParams(location.search));
  document.querySelectorAll('footer a[href^="https:"], footer a[href^="http:"], #whatsapp-float').forEach(link => link.remove());
}

const views = { country: 'By country', type: 'By visa type' };
const types = {
  'Tourist / Visitor': 'Visitor',
  Student: 'Study',
  'Family / Dependent': 'Family or dependent',
  Work: 'Work permit',
};
const featured = ['US', 'CA', 'GB', 'AU', 'SG', 'AE'];
const normalize = value => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
const countryNames = new Map(directory.map(item => [item.code, item]));
const section = document.querySelector('#services-experience');
if (section) start(section);
const legacy = document.querySelector('[data-legacy-visa-country]');
const oldCategories = document.querySelector('#categories .cards');
if (legacy && oldCategories) {
  oldCategories.insertAdjacentHTML('beforebegin', countryServicesMarkup(legacy.dataset.legacyVisaCountry));
  oldCategories.remove();
  const panel = document.querySelector('[data-country-catalogue]');
  mountCountryServices(panel, loadCatalogue(db));
  document.querySelector('.countryhero .destination-photo')?.remove();
  const verified = document.querySelector('.stage-landmark');
  const hero = document.querySelector('.countryhero');
  if (verified && hero) hero.after(verified);
}

async function start(panel) {
  const controls = panel.querySelector('#sx-controls');
  const results = panel.querySelector('#sx-results');
  controls.setAttribute('aria-busy', 'true');
  let offers;
  try {
    offers = await loadCatalogue(db);
    if (!offers?.length) return;
  } catch {
    controls.insertAdjacentHTML('afterbegin', '<p>Live service availability could not be loaded.</p>');
    return;
  } finally {
    controls.removeAttribute('aria-busy');
  }
  const countries = Map.groupBy(offers, offer => offer.country_code);
  const categoryHeadings = { 'Tourist / Visitor': 'Visitor & tourist visas', Student: 'Study visas & permits', 'Family / Dependent': 'Family & dependent visas', Work: 'Work permits' };
  const availableTypes = [...new Set(offers.map(offer => offer.purpose).filter(Boolean))];
  const typeLabel = value => types[value] || value;
  const countLabel = count => count === 1 ? '1 service' : count + ' services';
  const pageSize = 12;
  const params = new URL(location.href).searchParams;
  let mode = params.get('type') ? 'type' : 'country';
  let visaType = availableTypes.includes(params.get('type')) ? params.get('type') : '';
  let selected = countries.has(params.get('country')) ? params.get('country') : '';
  let limit = pageSize;
  let revision = 0;

  const overview = panel.querySelector('#sx-service-overview');
  const byPurpose = Map.groupBy(offers, offer => offer.purpose || 'Other visa services');
  overview.innerHTML = '<div class="sx-service-grid">' + [...byPurpose].sort(([a], [b]) => {
    const rank = key => Object.keys(categoryHeadings).includes(key) ? Object.keys(categoryHeadings).indexOf(key) : 9;
    return rank(a) - rank(b) || a.localeCompare(b);
  }).map(([purpose, rows]) => {
    const titles = [...new Set(rows.map(row => row.title))].sort();
    return '<article class="sx-service-group"><h3>' + e(categoryHeadings[purpose] || purpose) + '</h3><ul>' +
      titles.map(title => '<li>' + e(title) + '</li>').join('') + '</ul>' + (availableTypes.includes(purpose) ?
        '<a data-sx-overview="' + e(purpose) + '" href="?type=' + encodeURIComponent(purpose) + '#find-services">Browse destinations <span class="sr-only">for ' + e(categoryHeadings[purpose] || purpose) + '</span></a>' : '') + '</article>';
  }).join('') + '</div>';
  const regions = [...new Set(directory.filter(item => countries.has(item.code)).map(item => item.region))].sort();
  controls.innerHTML =
    '<div class="sx-modes" role="group" aria-label="Browse visa services">' +
    Object.entries(views).map(([key, title]) => '<button type="button" data-sx-mode="' + key + '">' + title + '</button>').join('') +
    '</div><div class="sx-types" role="group" aria-label="Visa type" hidden>' +
    availableTypes.sort((a, b) => Object.keys(types).indexOf(a) - Object.keys(types).indexOf(b)).map(value =>
      '<button type="button" data-sx-type="' + e(value) + '">' + e(typeLabel(value)) + '</button>').join('') + '</div>' +
    '<div class="sx-destination-filters"><label class="sx-search">Search destinations<input id="sx-query" type="search" placeholder="e.g. Canada or Dubai" autocomplete="off"></label>' +
    '<label class="sx-search">Region<select id="sx-region"><option value="">All regions</option>' +
    regions.map(region => '<option>' + e(region) + '</option>').join('') + '</select></label></div>' +
    '<p class="sx-status" role="status"></p>';

  const search = controls.querySelector('#sx-query');
  const region = controls.querySelector('#sx-region');
  const status = controls.querySelector('.sx-status');

  function urlFor() {
    const query = new URL(location.href);
    for (const [key, value] of [['country', selected], ['type', visaType]]) {
      if (value) query.searchParams.set(key, value);
      else query.searchParams.delete(key);
    }
    return query.pathname + query.search + query.hash;
  }

  function showSelection() {
    const active = ++revision;
    const country = countryNames.get(selected);
    const matching = countries.get(selected).filter(offer => !visaType || offer.purpose === visaType);
    status.textContent = country.name + ' · ' + countLabel(matching.length);
    results.innerHTML = '<div class="sx-selected"><div class="sx-country-title">' +
      flagMarkup(selected) + '<h3 tabindex="-1">' + e(country.name) + '</h3></div>' +
      '<button type="button" class="sx-back" data-sx-reset>← All matching destinations</button></div>' +
      '<div class="sx-offers">' + serviceCards(matching, [], true) + '</div>' +
      '<p class="sx-country-links"><a href="' + pathFor('visa', selected) + '">Read the ' + e(country.name) +
      ' visa guide</a></p>';
    const outlet = results.querySelector('.sx-offers');
    loadServiceChecklists(db, matching.map(offer => offer.id), true).then(versions => {
      if (revision !== active || !versions.length) return;
      outlet.innerHTML = serviceCards(matching, versions, true);
    }).catch(() => {});
  }

  function showDestinations() {
    revision++;
    if (mode === 'type' && !visaType) {
      status.textContent = 'Choose a visa type to see the destinations we support.';
      results.replaceChildren();
      return;
    }
    const q = normalize(search.value.trim());
    const matches = directory.filter(country => {
      const name = country.name + (country.code === 'AE' ? ' Dubai UAE' : '') + (country.code === 'GB' ? ' UK' : '') +
        (country.code === 'US' ? ' USA' : '');
      return (!region.value || country.region === region.value) &&
        (!q || normalize(name).includes(q) || country.code.toLowerCase() === q) &&
        countries.get(country.code)?.some(offer => !visaType || offer.purpose === visaType);
    });
    if (!q) matches.sort((a, b) => {
      const priority = code => featured.includes(code) ? featured.indexOf(code) : featured.length;
      return priority(a.code) - priority(b.code) || a.name.localeCompare(b.name);
    });
    status.textContent = matches.length ? matches.length + (matches.length === 1 ? ' destination' : ' destinations') +
      (visaType ? ' for ' + typeLabel(visaType).toLowerCase() : '') : 'No matching destinations.';
    results.innerHTML = matches.length ? '<div class="sx-country-grid">' + matches.slice(0, limit).map(country => {
      const relevant = countries.get(country.code).filter(offer => !visaType || offer.purpose === visaType);
      const category = [...new Set(relevant.map(offer => typeLabel(offer.purpose)).filter(Boolean))].join(' · ');
      return '<a href="' + pathFor('visa', country.code) + '" data-sx-country="' + country.code + '">' +
        flagMarkup(country.code) + '<span><strong>' + e(country.name) + '</strong><small>' + e(category) +
        '</small></span><span class="sx-arrow" aria-hidden="true">↗</span></a>';
    }).join('') + '</div>' + (matches.length > limit ? '<button class="sx-more" type="button" data-sx-more>Show more destinations</button>' : '') :
      '<p class="sx-empty">Try another destination or <a href="/indian-passport-entry/">check Indian passport entry options</a>.</p>';
  }

  function render() {
    controls.querySelector('.sx-types').hidden = mode !== 'type';
    search.closest('.sx-destination-filters').hidden = (mode === 'type' && !visaType) || Boolean(selected);
    controls.querySelectorAll('[data-sx-mode]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.sxMode === mode)));
    controls.querySelectorAll('[data-sx-type]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.sxType === visaType)));
    if (selected) showSelection();
    else showDestinations();
  }

  function select(code, isFeatured) {
    if (!countries.has(code)) return false;
    if (isFeatured) {
      mode = 'country';
      visaType = '';
    }
    selected = code;
    render();
    history.pushState({}, '', urlFor());
    results.querySelector('h3').focus({ preventScroll: true });
    if (isFeatured) controls.closest('section').scrollIntoView({ block: 'start' });
    else if (results.getBoundingClientRect().top < 100) results.scrollIntoView({ block: 'start' });
    return true;
  }

  panel.addEventListener('click', event => {
    const category = event.target.closest('[data-sx-overview]');
    if (category && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      mode = 'type';
      visaType = category.dataset.sxOverview;
      selected = '';
      search.value = region.value = '';
      limit = pageSize;
      render();
      history.pushState({}, '', urlFor());
      controls.closest('section').scrollIntoView({ block: 'start' });
      search.focus({ preventScroll: true });
      return;
    }
    const countryLink = event.target.closest('[data-sx-country]');
    if (countryLink && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      if (select(countryLink.dataset.sxCountry, countryLink.classList.contains('sx-feature-link'))) event.preventDefault();
      return;
    }
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.sxMode) {
      if (mode === button.dataset.sxMode) return;
      mode = button.dataset.sxMode;
      visaType = '';
    } else if (button.dataset.sxType) {
      visaType = button.dataset.sxType;
    } else if (button.hasAttribute('data-sx-more')) {
      const oldLimit = limit;
      limit += pageSize;
      showDestinations();
      results.querySelectorAll('[data-sx-country]')[oldLimit]?.focus();
      return;
    } else if (!button.hasAttribute('data-sx-reset')) return;
    selected = '';
    limit = pageSize;
    search.value = '';
    region.value = '';
    render();
    history.pushState({}, '', urlFor());
    if (button.hasAttribute('data-sx-reset')) search.focus();
  });
  for (const [control, event] of [[search, 'input'], [region, 'change']]) {
    control.addEventListener(event, () => {
      limit = pageSize;
      showDestinations();
    });
  }
  window.addEventListener('popstate', () => {
    const current = new URL(location.href).searchParams;
    selected = countries.has(current.get('country')) ? current.get('country') : '';
    visaType = availableTypes.includes(current.get('type')) ? current.get('type') : '';
    mode = visaType ? 'type' : 'country';
    search.value = '';
    region.value = '';
    render();
  });
  render();
}
