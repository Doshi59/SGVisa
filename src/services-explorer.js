import './services-explorer.css';
import { bindPublicEnquiry, enquiryForm } from './public-enquiry.js';
import { db } from './client.js';
import { countryServicesMarkup, mountCountryServices } from './country-services.js';
import { flagMarkup } from './finder.js';
import { loadCatalogue, loadServiceChecklists, serviceCards } from './services.js';
import { directory, featuredCountries as featured, matchesDestination, escape as e, pathFor } from './shared.js';

bindPublicEnquiry();

const contact = document.querySelector('[data-visa-contact]');
if (contact) {
  contact.innerHTML = enquiryForm(new URLSearchParams(location.search));
  document.querySelectorAll('#whatsapp-float').forEach(link => link.remove());
}

const views = { country: 'By country', type: 'By visa type' };
const types = {
  'Tourist / Visitor': 'Visitor',
  Student: 'Study',
  'Family / Dependent': 'Family or dependent',
  Work: 'Work permit',
};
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
  if (verified && hero) hero.prepend(verified);
  if (verified && hero) hero.classList.add('sg-scene');
}

async function start(panel) {
  const controls = panel.querySelector('#sx-controls');
  const results = panel.querySelector('#sx-results');
  controls.setAttribute('aria-busy', 'true');
  let offers;
  try {
    offers = await loadCatalogue(db);
    if (!offers) throw new Error('Catalogue unavailable');
    if (!offers.length) {
      panel.querySelector('.sx-featured')?.remove();
      panel.querySelector('#sx-service-overview').innerHTML = '<p>There are no published services at present. <a href="/enquire/">Ask our team</a>.</p>';
      return;
    }
  } catch {
    panel.querySelector('.sx-featured')?.remove();
    controls.insertAdjacentHTML('afterbegin', '<p>Live service availability could not be loaded.</p>');
    return;
  } finally {
    controls.removeAttribute('aria-busy');
  }
  const countries = Map.groupBy(offers, offer => offer.country_code);
  for (const link of panel.querySelectorAll('.sx-feature-link')) {
    if (!countries.has(link.dataset.sxCountry)) link.closest('figure').remove();
  }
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
  const featuredCodes = [...new Set([...featured, ...countries.keys()])].filter(code => countries.has(code)).slice(0,8);
  overview.innerHTML = '<div class="sg-service-cards">' + featuredCodes.map(code => {
    const name = countryNames.get(code).name;
    const categories = [...new Set(countries.get(code).map(row => typeLabel(row.purpose)))];
    const photo=['CA','US','GB','SG','AE','FR','JP','DE'].includes(code) ? '<img class="sg-card-photo" src="/staging-destination-media/photos/'+code.toLowerCase()+'.jpg" alt="" loading="lazy">' : '';
    return '<article class="sg-service-card">' + photo + flagMarkup(code) + '<h3>'+e(name)+'</h3><p>'+categories.map(e).join(' · ')+'</p><a href="'+pathFor('visa',code)+'">View visa details</a> · <a href="/enquire/?country='+code+'">Enquire now</a></article>';
  }).join('')+'</div><p><a href="#find-services">View all countries</a> · <a href="/indian-passport-entry/">Filter by entry requirements</a></p>';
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
  const regionPicker = document.createElement('div');
  regionPicker.className = 'sx-regions';
  regionPicker.setAttribute('role', 'group');
  regionPicker.setAttribute('aria-label', 'Quick destination filters');
  regionPicker.innerHTML = ['', ...regions].map(name => '<button type="button" data-region="' + e(name) + '">' +
    e(name || 'All regions') + '</button>').join('');
  controls.querySelector('.sx-status').before(regionPicker);
  regionPicker.addEventListener('click', event => {
    const button = event.target.closest('[data-region]');
    if (!button) return;
    region.value = button.dataset.region;
    search.value = '';
    limit = pageSize;
    showDestinations();
  });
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
    }).catch(() => {
      if (revision === active) status.textContent += ' · Document checklists are temporarily unavailable.';
    });
  }

  function showDestinations() {
    revision++;
    if (mode === 'type' && !visaType) {
      status.textContent = 'Choose a visa type to see the destinations we support.';
      results.replaceChildren();
      return;
    }
    regionPicker.querySelectorAll('button').forEach(button =>
      button.setAttribute('aria-pressed', String(button.dataset.region === region.value)));
    const q = search.value.trim();
    const matches = directory.filter(country => {
      return (!region.value || country.region === region.value) && matchesDestination(country, q) &&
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
    regionPicker.hidden = controls.querySelector('.sx-destination-filters').hidden;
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
      if (control === search && search.value.trim()) region.value = '';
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

if (db && document.getElementById('plan-account')) {
  window.dispatchEvent(new CustomEvent('sg-plan-ready', {detail: db}));
}
