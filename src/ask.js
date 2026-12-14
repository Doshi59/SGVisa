import { directory, escape as e, pathFor } from './shared.js';

const tools = [
  ['Visa services by country', '/services.html', 'visa consultant application fee apply renewal permit family student business tourist visa visitor work dependent'],
  ['Visa application checklist', '/checklist.html', 'pdf documents document preparation visa paperwork passport'],
  ['Indian passport entry options', '/indian-passport-entry/', 'visa free arrival entry tourist indian passport'],
  ['Travel checklist', '/travel-essentials/', 'packing baggage airport travel departure checklist transit'],
  ['My visa cases and saved trips', '/account/', 'login sign in status application case track saved email code'],
  ['My study plan', '/student-plan.html', 'college course tuition university admission study plan budget'],
  ['Guides and frequently asked questions', '/faqs.html', 'faq help questions'],
  ['Contact the Surat office', '/contact.html', 'appointment office email phone contact enquiry address location hours']
];
const ignore = new Set('can how the what where when why who my is me you do for to need will which have about from with should are and'.split(' '));
const words = text => text.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').match(/[\p{L}\d]+/gu) || [];

export function askPage() {
  return '<h1>Ask Shiksha Guide</h1><p>Search our guides and tools. For a personal review, <a href="/enquire/">send a visa enquiry</a>.</p>' +
    '<form id="ask-search" role="search" class="panel"><label class="field">What would you like help with?' +
    '<input type="search" maxlength="180" required placeholder="Try Canada study budget or travel checklist"></label>' +
    '<p>Search runs on this device. Leave out names, passport numbers and other personal details.</p><button class="primary">Search guides</button></form>' +
    '<div id="ask-results" aria-live="polite"></div>';
}

export function bindAsk(root) {
  const form = root.querySelector('#ask-search');
  const outlet = root.querySelector('#ask-results');
  const group = (title, rows) => rows.length ? '<h2>' + title + '</h2><div class="grid">' +
    rows.map(([name, path]) => '<a class="tile" href="' + e(path) + '">' + e(name) + '</a>').join('') + '</div>' : '';
  let articles = [];
  let status = 'Loading the guide library…';
  let terms = [];
  function show() {
    const ranked = rows => rows.map(row => {
      const tokens = new Set(words(row[0] + ' ' + row[2]));
      return { row, score: terms.filter(term => tokens.has(term)).length };
    }).filter(item => item.score).sort((a,b) => b.score - a.score).map(item => item.row);
    const matches = terms.length ? ranked(tools).slice(0, 4) : tools;
    const guides = terms.length ? ranked(articles).slice(0, 6) : [];
    const aliases = { GB:['uk','britain'], US:['usa','america','united states'], AE:['dubai','uae'], NZ:['nz'], AU:['aus'] };
    // Prefer the longest matching name, e.g. South Korea or Papua New Guinea.
    const country = directory.flatMap(item => [item.name, ...(aliases[item.code] || [])]
      .map(name => ({item, tokens:words(name).filter(token => !ignore.has(token))})))
      .filter(({tokens}) => tokens.length && tokens.every(token => terms.includes(token)))
      .sort((a,b) => b.tokens.length - a.tokens.length)[0]?.item;
    const destinations = country ? [[country.name + ' visa guidance', pathFor('visa',country.code)],
      [country.name + ' travel checklist',pathFor('travel',country.code)]] : [];
    const html = group('Destination', destinations) + group('Visa Hub tools', matches) + group('Study preparation guides', guides);
    outlet.innerHTML = (status ? '<p>' + status + '</p>' : '') + (html ||
      '<p>No matching guide found. Try a destination or topic, or <a href="/enquire/">ask our team</a>.</p>');
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    terms = [...new Set(words(form.querySelector('input').value).filter(word => word.length > 1 && !ignore.has(word)))];
    show();
    // Only record the action. Never send search text or destination details.
    if (terms.length) {
      try { window.sgAnalyticsAllowed?.() && window.__lovableEvents?.track?.('project.guide_search', {source:'ask'}); }
      catch { /* Search remains local when analytics is unavailable. */ }
    }
  });
  show();
  fetch('/blog-manifest.json').then(response => response.json()).then(rows => {
    articles = rows.filter(row => /^blogs\/[a-z0-9-]+\.html$/.test(row.path))
      .map(row => [row.title, '/' + row.path, row.category]);
    status = '';
  }).catch(() => { status = 'The article index is unavailable. You can still search the tools.'; }).finally(show);
}
