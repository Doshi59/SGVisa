import countryColours from './country-colours.json';
import { mountPicker } from './visa-picker.js';
import './services-explorer.css';
import { bindPublicEnquiry, enquiryForm } from './public-enquiry.js';
import { db } from './client.js';
import { countryServicesMarkup, mountCountryServices } from './country-services.js';
import { loadCatalogue } from './services.js';

bindPublicEnquiry();

const contact = document.querySelector('[data-visa-contact]');
if (contact) {
  contact.innerHTML = enquiryForm(new URLSearchParams(location.search));
  document.querySelectorAll('#whatsapp-float').forEach(link => link.remove());
}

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
  if (hero) {
    hero.style.setProperty('--country-accent',countryColours[legacy.dataset.legacyVisaCountry]);
    hero.classList.add('sg-scene','country-hero');
  }
}

function start(panel) {
  const shell = panel.querySelector('.sx-body');
  shell.innerHTML = '<div id="visa-service-list"><section id="find-services" aria-label="Choose a visa service"></section></div>';
  mountPicker(shell.querySelector('#find-services'),db,panel.querySelector('.sx-hero'));
}

if (db && document.getElementById('plan-account')) {
  window.dispatchEvent(new CustomEvent('sg-plan-ready', {detail: db}));
}
