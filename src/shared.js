import { regions } from './destinations.js';

export const purposes = ['Student', 'Tourist / Visitor', 'Business', 'Work', 'Family / Dependent',
  'Medical', 'Transit'];
export const publicNav = [
  ['Home', '/'], ['About Us', '/about.html'], ['Services', '/services.html'], ['Visa Guide & Checklist', '/visa-finder/'],
  ['Travel Help', '/travel-essentials/'], ['Contact Us', '/contact.html'],
];

export function publicNavLinks(current = '') {
  const groups = {
    '/about.html': [['Our story','/about.html#our-story'],['Vision & mission','/about.html#vision'],['Founder and team','/about.html#team'],['Why choose us','/about.html#why-us']],
    '/services.html': [['Country services','/services.html#visa-service-list'],['Service catalogue','/service-catalogue/'],['Study visas','/visa-finder/?purpose=Student']],
    '/visa-finder/': [['Country visa guides','/visa-guide/'],['Visa categories','/visa-finder/'],['Document checklist','/checklist.html'],['Entry requirements','/indian-passport-entry/']],
    '/travel-essentials/': [['Travel essentials','/travel-essentials/'],['Travel guides','/guides.html'],['Blogs','/blogs.html'],['FAQs','/faqs.html'],['Travel updates','/indian-passport-entry/']],
    '/contact.html': [['Contact details and location','/contact.html'],['Enquiry form','/enquire/']]
  };
  return publicNav.map(([name,href]) => {
    const link='<a class="navigation-link'+(current===href?' active':'')+'" href="'+href+'"'+(current===href?' aria-current="page"':'')+'>'+escape(name)+'</a>';
    const children=groups[href];
    if(!children)return link;
    return '<div class="sg-navgroup">'+link+'<details><summary aria-label="'+escape(name)+' submenu">⌄</summary><div>'+children.map(([label,url])=>'<a href="'+url+'">'+escape(label)+'</a>').join('')+'</div></details></div>';
  }).join('');
}

export function publicNavigationSection({ pathname, module }) {
  if (module === 'visa' || ['/services/', '/service-catalogue/', '/visa-finder/', '/indian-passport-entry/'].includes(pathname)) return '/visa-finder/';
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
    '<nav class="links" id="links" aria-label="Main">' + publicNavLinks(current) + '</nav><a class="sg-account" href="/account/">Client Login</a><button type="button" class="sg-theme" aria-label="Switch light or dark theme" title="Switch theme">◐</button></div></header>';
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
      '/indian-passport-entry/': 'Look up visa-free, arrival, ETA, eVisa and regular visa options for short visits on an ordinary Indian passport.',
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
export const serviceDestination = code => Boolean(code);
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

// Identical absolute links on static articles, directory aliases and client-rendered pages.
export function publicFooter() {
  return `<footer class="sg-footer">
  <div class="footgrid">
    <div><a href="/" aria-label="Shiksha Guide homepage"><img src="/assets/sg-logo.png" alt="Shiksha Guide" width="218" height="56" loading="lazy"></a>
      <p>Visa guidance and global education pathways.</p>
      <p>Shiksha Guide is independent of government and immigration authorities.</p>
    </div>
    <div><b>Explore</b><a href="/services.html">Our services</a><a href="/guides.html">Travel guides</a><a href="/blogs.html">Blogs</a><a href="/faqs.html">FAQs</a><a href="/photo-credits.html">Photo credits</a><a href="/student-plan.html">My study plan</a></div>
    <div><b>Online tools</b><a href="/visa-finder/">Visa by Destination</a><a href="/service-catalogue/">Available services and fees</a><a href="/ask.html">Ask Shiksha Guide</a><a href="/account/">Client account</a></div>
    <div><b><a href="/contact.html">Contact Shiksha Guide</a></b>
      <a href="tel:+919924619959">+91 99246 19959</a><a href="mailto:chirag@shikshaguide.in">chirag@shikshaguide.in</a>
      <address>C6, 1812, The Junomoneta Tower, Opp. Pal RTO, Pal Gam, Surat 395009, Gujarat, India</address>
      <p>Mon–Sat 10:30 AM–7:30 PM<br>Sunday by appointment</p>
      <a class="sg-map" href="https://www.google.com/maps/search/?api=1&amp;query=Shiksha%20Guide%20C6%201812%20The%20Junomoneta%20Tower%20Pal%20Gam%20Surat%20395009" target="_blank" rel="noopener noreferrer">Get directions ↗</a>
    </div>
  </div>
  <div class="sg-legal">© 2026 Shiksha Guide. Visa rules, fees and processing times can change. Confirm current requirements before applying.</div>
</footer>`;
}
