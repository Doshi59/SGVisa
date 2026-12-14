import { regions } from './destinations.js';

export const purposes = ['Student', 'Tourist / Visitor', 'Business', 'Work', 'Family / Dependent',
  'Permanent Residency', 'Medical', 'Transit'];
export const publicNav = [
  ['Home', '/'], ['Visa Services', '/services.html'], ['Guides & FAQs', '/guides.html'],
  ['Travel Help', '/travel-essentials/'], ['About Us', '/about.html'], ['Contact Us', '/contact.html'],
];

export function publicNavLinks(current = '') {
  return publicNav.map(([name, href]) => '<a class="navigation-link' + (current === href ? ' active' : '') +
    '" href="' + href + '"' + (current === href ? ' aria-current="page"' : '') + '>' + escape(name) + '</a>').join('');
}

export function publicNavigationSection({ pathname, module }) {
  if (module === 'visa' || ['/services/', '/service-catalogue/', '/visa-finder/', '/indian-passport-entry/'].includes(pathname)) return '/services.html';
  if (module === 'travel') return '/travel-essentials/';
  if (['/enquire/', '/contact/'].includes(pathname)) return '/contact.html';
  if (pathname === '/ask.html/') return '/guides.html';
  if (pathname === '/about/') return '/about.html';
  return pathname;
}

export function publicHeader(current = '') {
  return '<header class="nav hubnav"><div class="shell navin"><a class="brand" href="/" aria-label="Shiksha Guide Home">' +
    '<img class="sg-logo" src="/assets/sg-logo.png" width="248" height="67" alt="Shiksha Guide — Your Compass to Success"></a>' +
    '<button type="button" class="menu" aria-label="Open menu" aria-controls="links" aria-expanded="false" ' +
    'onclick="this.setAttribute(\'aria-expanded\',this.nextElementSibling.classList.toggle(\'show\'))">☰</button>' +
    '<nav class="links" id="links" aria-label="Main">' + publicNavLinks(current) + '</nav><a class="sg-account" href="/account/">My Account</a></div></header>';
}

export const nav = [
  ['Home', '/'], ['About Us', '/about/'], ['Visa Services', '/services/'], ['Visa by Destination', '/visa-finder/'], ['Visa Guide', '/visa-guide/'],
  ['Travel Essentials', '/travel-essentials/'], ['Insights', '/insights/'], ['Contact Us', '/contact/']
];

const names = new Intl.DisplayNames(['en-GB'], { type: 'region' });
export const directory = Object.entries(regions).flatMap(([region, codes]) =>
  codes.split(' ').map(code => ({ code, name: names.of(code), region }))
).sort((a, b) => a.name.localeCompare(b.name));

export const modules = { visa: '/visa-guide/', travel: '/travel-essentials/' };
export const moduleNames = { visa: 'Visa Guide', travel: 'Travel Essentials' };

export function pathFor(module, code = '') {
  return modules[module] + (code ? code.toLowerCase() + '/' : '');
}

export const escape = (input = '') => String(input ?? '').replace(/[&<>"']/g, value =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[value]
);

export function safeSource(input) {
  try {
    const url = new URL(input);
    if (url.protocol === 'https:' && !url.username && !url.password) return url.href;
  } catch {}
  return '';
}

export function pageFor(inputPath) {
  const pathname = inputPath === '/' ? '/' : inputPath.replace(/\/+$/, '') + '/';
  const module = Object.keys(modules).find(key => pathname.startsWith(modules[key]));
  const code = module ? pathname.slice(modules[module].length).replace(/\/$/, '').toUpperCase() : '';
  const destination = code ? directory.find(item => item.code === code) : undefined;
  const label = Object.fromEntries(nav.map(([name, path]) => [path, name]))[pathname];
  const missing = !label && !destination && !['/ask.html/', '/account/', '/workspace/', '/enquire/', '/service-catalogue/', '/indian-passport-entry/'].includes(pathname);
  const heading = missing ? 'Page not found' : destination ? destination.name + ' ' + moduleNames[module] :
    label || ({ '/ask.html/': 'Ask Shiksha Guide', '/account/': 'Your account', '/workspace/': 'Team workspace', '/enquire/': 'Send an enquiry', '/service-catalogue/': 'Service catalogue', '/indian-passport-entry/': 'Indian passport entry options' })[pathname];
  const description = destination
    ? (module === 'visa' ? 'Browse reviewed visa guidance for ' : 'Plan documents, baggage and arrival for ') +
      destination.name + ' as an Indian passport holder.'
    : ({
      '/': 'Explore the worldwide destination directory, visa guidance and practical travel checklists for Indian passport holders.',
      '/visa-finder/': 'Find destination visa guidance and travel preparation checklists for Indian passport holders by country, region and travel purpose.',
      '/visa-guide/': 'Browse official-source visa guidance by destination and purpose of travel for Indian passport holders.',
      '/travel-essentials/': 'Create a practical international travel checklist for documents, baggage, departure and arrival.',
      '/ask.html/': 'Search the Shiksha Guide visa tools, travel checklists and study preparation guides.',
      '/about/': 'Learn about Shiksha Guide and its Global Visa & Travel Hub.',
      '/services/': 'Explore Shiksha Guide support for visas, documentation and travel preparation.',
      '/insights/': 'See recent visa and travel guidance checked against official sources and approved by Shiksha Guide.',
      '/contact/': 'Contact Shiksha Guide for visa guidance and travel preparation.',
      '/enquire/': 'Send Shiksha Guide an online enquiry about visa guidance and travel preparation.',
      '/indian-passport-entry/': 'Look up visa-free and visa-on-arrival options for short visits on an ordinary Indian passport.',
      '/service-catalogue/': 'Browse currently offered Shiksha Guide support and service fee information.'
    })[pathname] || 'Shiksha Guide Global Visa & Travel Hub.';
  return { pathname, module, destination, heading, description, missing, private: pathname === '/account/' || pathname === '/workspace/' };
}

export const checklistGroups = {
  'Documents': ['Passport', 'Applicable visa or travel authorization', 'Flight itinerary', 'Accommodation details', 'Emergency contacts'],
  'Cabin baggage': ['Essential documents', 'Phone and charger', 'Permitted essential medicines', 'Spare clothing'],
  'Check-in baggage': ['Weather-appropriate clothing', 'Footwear', 'Permitted toiletries'],
  'Before departure': ['Confirm airline baggage rules', 'Check transit and entry rules', 'Check customs restrictions'],
  'After arrival': ['Arrange local transport', 'Confirm accommodation', 'Review applicable reporting obligations'],
};
export const checklistExtras = {
  'Student': ['Admission documents', 'Institution reporting instructions'],
  'Business': ['Meeting itinerary', 'Business invitation if applicable'],
  'Work': ['Employment documents', 'Employer reporting instructions'],
  'Tourist / Visitor': ['Travel itinerary', 'Return or onward travel details if applicable'],
  'Family / Dependent': ['Host contact details', 'Relationship documents if applicable'],
  'Permanent Residency': ['Immigration approval documents', 'Settlement arrangements'],
  'Medical': ['Treatment appointment details', 'Relevant medical documents'],
  'Transit': ['Onward itinerary', 'Transit authorization if applicable'],
};


export const featuredCountries = ['CA','US','GB','SG','AE'];
export const serviceDestination = code => Boolean(code) && code !== 'AU';
const aliases = { AE: 'Dubai UAE', GB: 'UK United Kingdom', US: 'USA United States', CV:'Cape Verde', MO:'Macau', SZ:'Swaziland' };
const normalize = value => value.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
export function matchesDestination(item, query) {
  const term = normalize(query.trim());
  return !term || item.code.toLowerCase() === term || normalize(item.name + ' ' + (aliases[item.code] || '')).includes(term);
}

export function pageTitle(page) {
  if (page.pathname === '/ask.html/') return 'Ask Shiksha Guide | Visa & Travel Help';
  return (page.pathname === '/' ? 'Global Visa & Travel Hub' : page.heading) + ' | Shiksha Guide';
}

// Destination authorities such as IRCC remain useful for Indian applicants.
export function isForeignAdvisory(source) {
  const url = safeSource(source);
  if (!url) return false;
  const { hostname, pathname } = new URL(url);
  return /(^|[.])travel[.]gc[.]ca$/.test(hostname) ||
    (/(^|[.])gov[.]uk$/.test(hostname) && pathname.startsWith('/foreign-travel-advice'));
}
