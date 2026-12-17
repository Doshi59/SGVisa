import {exportTools} from './document-export.js';
import { checkNewPassword } from './password-check.js';
import { mountReview } from './checklist-review.js';
import countryColours from './country-colours.json';
import {interactiveChecklist} from './checklist-ui.js';
import auGuide from './au-visitor.json';
function australiaGuide(code,selected){
  return code==='AU' && selected==='Tourist / Visitor' ? '<section class="panel"><h2>Australia visitor documents</h2>'+interactiveChecklist({items:auGuide.items,source_url:auGuide.url},'Australia · Visitor visa (information only)')+'</section>' : '';
}
import { isForeignAdvisory } from './shared.js';
import { clientTracking } from './applications.js';
import { relevantToFiling, journeyFields, refreshJourney, updateJourney, routeTasks, clearJourney } from './journey.js';
import { bindReview } from './screened.js';
import { askPage, bindAsk } from './ask.js';
import './style.css';
import { bindPublicEnquiry, enquiryForm } from './public-enquiry.js';
import './services-explorer.css';
import { countryServicesMarkup, mountCountryServices } from './country-services.js';
import { landmarkFigure } from './landmark-media.js';
import { finderPage, refreshFinder, flagMarkup } from './finder.js';
import { db, result, knowledgeFields } from './client.js';
import { directory, matchesDestination, purposes, pathFor, pageFor, pageTitle, publicHeader, publicFooter, publicNavigationSection, moduleNames, checklistGroups, checklistExtras, escape as e, safeSource } from './shared.js';
import { workspace, handleWorkspace } from './workspace.js';
import { downloadCaseFile } from './case-files.js';
import { checklistDetails, loadCatalogue, catalogueFilters, fillDocuments, loadServiceChecklists, serviceCards } from './services.js';
import { entryPage, entryResults, visaEntryResources } from './indian-passport-entry.js';

bindPublicEnquiry();

const app = document.querySelector('#app');
const routeSummary = app.querySelector('[data-route-summary]')?.outerHTML || '';
import { studyGuide, supportsStudy } from './studies.js';
const page = pageFor(location.pathname);
const params = new URLSearchParams(location.search);
const reviewOnly = page.pathname === '/workspace/' && params.get('checklists') === '1';
let purpose = purposes.includes(params.get('purpose')) ? params.get('purpose') : 'Tourist / Visitor';
if (purpose === 'Student' && page.destination && !supportsStudy(page.destination.code)) purpose = 'Tourist / Visitor';
let finderCatalogue;
const invite = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(params.get('invite') || '') ? params.get('invite') : null;
let account = null;
let role = 'visitor';
let authReady = !db;
let workspaceState = {};
let workspaceSaving = false;

let authMessage = '';
let request = 0;

function stored(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback; }
  catch { return fallback; }
}
function store(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; }
  catch { return false; }
}

const button = (text, href, style = '') => '<a class="button ' + style + '" href="' + e(href) + '">' + e(text) + '</a>';
const purposeOptions = value => purposes.filter(x=>x!=="Student" || !page.destination || supportsStudy(page.destination.code)).map(item => '<option' + (item === value ? ' selected' : '') + '>' + e(item) + '</option>').join('');
const countryOptions = selected => directory.map(({ code, name }) => '<option value="' + code + '"' + (selected === code ? ' selected' : '') + '>' + e(name) + '</option>').join('');
const shell = body => '<a class="skip" href="#main">Skip to content</a>' +
  publicHeader(publicNavigationSection(page)) +
  '<main class="wrap" id="main">' + body +
  '</main>' + publicFooter();

const preferred=['AE','TH','SG','MY','VN','GB','US','CA'];
const destinationRank=code=>preferred.includes(code)?preferred.indexOf(code):preferred.length;
function directoryCards(module, items) {
  return [...items].sort((a,b)=>destinationRank(a.code)-destinationRank(b.code)).map(({ code, name, region }) => '<a class="tile sg-country-tile" href="' + pathFor(module, code) +
    '">' + flagMarkup(code) + '<strong>' + e(name) + '</strong><small>' + e(region) + '</small></a>').join('');
}

function directoryPage() {
  if (page.module === 'visa') return '<h1>' + e(page.heading) + '</h1><p>Find visa services by destination or purpose of travel.</p>' +
    button('Find visa requirements', '/visa-finder/') + visaEntryResources();
  const regions = [...new Set(directory.map(item => item.region))].sort();
  return '<div class="sg-scene sg-directory-hero"><div class="eyebrow">Travel Essentials</div><h1>Ready for <em>takeoff?</em></h1><p>Check your travel documents, baggage and arrival preparations before you leave for the airport.</p><a class="intro-action" href="#search">Build my travel checklist →</a></div><h2>Search destinations</h2>' +
    '<div class="row no-print"><label class="field">Search destinations<input id="search" type="search" autocomplete="off"></label>' +
    '<label class="field">Region<select id="region"><option value="">All regions</option>' +
    regions.map(item => '<option>' + e(item) + '</option>').join('') + '</select></label></div>' +
    '<p id="directory-count" role="status"></p>' +
    '<div class="grid" id="destinations">' + directoryCards(page.module, directory) + '</div>' +
    '<details class="finder-profile"><summary>Personalise your travel checklist</summary>'+journeyFields()+'</details>'+visaEntryResources();
}

function destinationPage() {
  const { code, name, region } = page.destination;
  const module = page.module;
  const sectionLink = (id,label) => '<a href="#'+id+'">'+label+'</a>';
  return '<div class="country-guide" style="--country-accent:'+ (countryColours[code] || '#345264') +'">' +
    '<nav class="country-crumb" aria-label="Breadcrumb"><a href="/visa-finder/">Choose a country</a> / '+e(region)+' / '+e(name)+'</nav>'+
    '<header class="sg-scene country-hero">'+landmarkFigure(code)+'<div class="country-heading">'+flagMarkup(code)+
    '<h1>'+e(page.heading)+'</h1><p>Visa documents and travel preparation for Indian passport holders.</p></div></header>'+
    '<nav class="country-sections" aria-label="On this page">'+sectionLink('country-services','Visas, fees &amp; documents')+
    sectionLink('country-rules','Entry guidance')+sectionLink('checklist','Travel checklist')+sectionLink('country-profile','Application details')+'</nav>'+
    '<div class="row country-purpose no-print"><label class="field">Purpose of travel<select id="purpose">'+purposeOptions(purpose)+'</select></label>'+
    '</div>'+
    '<section id="country-services">'+countryServicesMarkup(code)+'</section>'+
    (code==='AU'?'<div id="au-information">'+australiaGuide(code,purpose)+'</div>':'')+
    (supportsStudy(code)?'<div id="study-process">'+(purpose==='Student'?studyGuide(code):'')+'</div>':'')+
    '<section class="panel" id="country-rules"><h2>'+e(name)+' entry guidance</h2>'+routeSummary+'<div id="guidance" aria-live="polite">Loading guidance…</div></section>'+
    '<div id="checklist" class="country-checklist"></div>'+
    '<section id="country-profile">'+journeyFields()+'</section></div>';
}

function home() {
  return '<section class="hero"><h1>Explore. Prepare. Travel with Confidence.</h1><p>Visa guidance and practical international travel preparation for Indian passport holders.</p>' +
    '<div class="row">' + button('Explore Visa Guide', '/visa-guide/') +
    button('Explore Travel Essentials', '/travel-essentials/', 'secondary') +
    button('Find my destination', '/visa-finder/', 'secondary') + '</div></section>' +
    '<h2>Popular destinations</h2><div class="grid">' + directoryCards('visa',
      ['CA', 'US', 'GB', 'AE', 'NZ', 'SG'].map(code => directory.find(item => item.code === code))) + '</div>';
}

function accountPage() {
  const teamLogin = page.pathname === '/workspace/' || params.get('next') === '/workspace/';
  const reset = params.has('reset');
  if (account && reset) return '<h1>Set your password</h1><form class="panel stack" id="set-password"><label class="field">New password<input type="password" name="password" autocomplete="new-password" required minlength="12" maxlength="128"></label><button class="primary">Save password</button><p role="status"></p></form>';
  const savedHelp = '<p>Travel checklists saved while signed in follow your account. Guest progress stays in this browser. Your <a href="/student-plan.html">study plan</a> can be saved to this account and reopened on another device.</p>';
  if (account) return '<h1>Your account</h1><p>Signed in as ' + e(account.email) + '.</p><div class="row">' +
    button('Find a travel checklist', '/travel-essentials/') + (role !== 'visitor' ? button('Open team workspace', '/workspace/') + button('Set team password','/account/?reset=1') : '') +
    '<button type="button" data-signout>Sign out</button></div><p class="status" role="status">' + e(authMessage) +
    '</p>' + savedHelp + (teamLogin && role === 'visitor' ? '<p role="alert">This account has no CRM access. Sign out and use your authorised team email.</p>' : '') + '<section class="panel"><h2>My visa cases</h2><div id="account-cases" aria-live="polite">Checking your cases…</div></section>';
  const help = teamLogin ? 'Only the Super Admin can invite team members. Sign in with your authorised email and password.' :
    invite ? 'Use the email address on your invitation. After verification you can set your team password.' :
    'Use the same email each time. New here? Choose Email me a sign-in link to create your account.';
  return '<h1>' + (teamLogin ? 'Team sign in' : invite ? 'Accept your team invitation' : 'Sign in') + '</h1><p>' + help +
    '</p><p><a href="/privacy.html" target="_blank" rel="noopener">How we use your information</a></p><form class="stack panel" id="login"><label class="field">Email address<input name="email" type="email" autocomplete="username" required maxlength="254"></label>' +
    '<label class="field">Password<input name="password" type="password" autocomplete="current-password" maxlength="128"></label>' +
    '<div class="row"><button class="primary" value="password">Sign in</button>' +
    (teamLogin ? '' : '<button value="link">Email me a sign-in link</button>') +
    '<button value="reset">Forgot password?</button></div><p role="status" class="status">' + e(authMessage) + '</p></form>' +
    (teamLogin || invite ? '' : savedHelp);

}

function contact() {
  return '<h1>Send a visa enquiry</h1><p>Tell us what you need help with and we’ll reply by email.</p>' +
    '<section class="panel" aria-label="Visa enquiry">' + enquiryForm(params, account?.email) + '</section>';
}

function render() {
  if (['/contact/', '/enquire/'].includes(page.pathname) && app.querySelector('[data-public-enquiry]')) return;
  let body;
  if (page.missing) body = '<h1>Page not found</h1>' + button('Go to the homepage', '/');
  else if (page.module) body = page.destination ? destinationPage() : directoryPage();
  else if (page.pathname === '/') body = home();
  else if (page.pathname === '/visa-finder/') body = finderPage(purpose);
  else if (page.pathname === '/indian-passport-entry/') body = entryPage();
  else if (['/contact/', '/enquire/'].includes(page.pathname)) body = contact();
  else if (page.pathname === '/ask.html/') body = askPage();
  else if (page.pathname === '/account/') body = accountPage();
  else if (page.pathname === '/workspace/') body = !account
    ? (reviewOnly ? '<p>Owner checklist review</p>' : '') + accountPage()
    : reviewOnly ? '<button type="button" data-signout>Sign out</button><p class="status"></p><section id="list-review">Checking access…</section>'
    : workspace(role, workspaceState, { countryOptions, purposeOptions });
  else if (page.pathname === '/insights/') body = '<h1>Insights</h1><p>' + e(page.description) + '</p><div id="guidance" aria-live="polite">Checking for reviewed guidance…</div>';
  else if (page.pathname === '/about/') body = '<h1>About Shiksha Guide</h1><p>Shiksha Guide was founded by Chirag Doshi in Surat, Gujarat. The Global Visa &amp; Travel Hub helps Indian passport holders research destinations and prepare for international travel.</p>' + button('Explore visa guidance', '/visa-guide/');
  else body = '<h1>Service catalogue</h1><div id="services-catalogue" aria-live="polite"><p>Check with Shiksha Guide for current availability.</p></div>' + button('Contact us', '/contact.html');
  const teamEntry = !account && (page.pathname === '/workspace/' ||
    (page.pathname === '/account/' && params.get('next') === '/workspace/'));
  app.innerHTML = page.pathname === '/service-catalogue/' && params.has('embed')
    ? '<main class="wrap" id="main" aria-label="Visa services"><div id="services-catalogue" aria-live="polite">Checking available services…</div></main>'
    : teamEntry ? '<main id="main" class="team-entry"><img src="/assets/sg-logo.png" alt="Shiksha Guide">' + body + '</main>'
    : shell(body);
  if (role === 'super_admin') bindReview(app.querySelector('#screened-review'), db);
  if (page.pathname === '/ask.html/') bindAsk(app);
  if (page.pathname === '/visa-finder/') {
    refreshFinder(purpose, finderCatalogue);
    if (!finderCatalogue) loadCatalogue(db).then(rows => {
      if (!rows) throw new Error('Catalogue unavailable');
      finderCatalogue = rows;
      refreshFinder(purpose, finderCatalogue);
    }).catch(() => {
      const status = document.querySelector('#finder-count');
      if (status) status.textContent = 'Available destinations could not be loaded. Try again shortly.';
    });
  }
  if (page.pathname === '/service-catalogue/') refreshServices();
  refreshJourney(page.destination?.code,purpose);
  if (page.module && !page.destination) return;
  if (page.destination || page.pathname === '/insights/') loadGuidance();
  if (page.destination) loadChecklist();
  if (page.destination) mountCountryServices(document.querySelector('[data-country-catalogue]'), loadCatalogue(db));
  if (account && page.pathname === '/account/' && !params.has('reset')) { loadCases(); loadSavedTrips(); }
}

async function refreshServices() {
  const outlet = document.querySelector('#services-catalogue');
  const country = directory.find(item => item.code === params.get('country'))?.code || '';
  const type = purposes.includes(params.get('type')) ? params.get('type') : '';
  try {
    const rows = await loadCatalogue(db);
    if (!outlet.isConnected) return;
    if (!rows) throw new Error('Catalogue unavailable');
    const priority = code => code === 'CA' ? 0 : code === 'US' ? 1 : 2;
    const matches = rows.filter(row => (!country || row.country_code === country) && (!type || row.purpose === type));
    const names = new Map(directory.map(item => [item.code, item.name]));
    matches.sort((a, b) => priority(a.country_code) - priority(b.country_code) ||
      (names.get(a.country_code) || '').localeCompare(names.get(b.country_code) || '') || a.title.localeCompare(b.title));
    const filters = catalogueFilters(rows, country, type, params.has('embed'), params.get('embed') === 'country');
    outlet.innerHTML = filters + '<div data-offers>' + serviceCards(matches) + '</div>';
    try {
      const versions = await loadServiceChecklists(db, matches.map(row => row.id), true);
      if (outlet.isConnected) fillDocuments(outlet, matches, versions);
    } catch {
      fillDocuments(outlet, matches, false);
    }
  } catch {
    outlet.textContent = 'The service catalogue is temporarily unavailable. Contact Shiksha Guide to check availability.';
  }
}

function guidanceCards(items) {
  return items.map(item => {
    const source = safeSource(item.source_url);
    if ((item.purpose === 'Student' && !supportsStudy(item.country_code)) || !source || isForeignAdvisory(source) || !relevantToFiling(item)) return '';
    return '<article class="panel"><h3>' + e(item.title) + '</h3><p class="prose">' + e(item.content) + '</p>' +
      '<p>Source checked <time datetime="' +
      e(item.checked_on) + '">' + e(item.checked_on) + '</time></p>' + (page.destination ? '' :
      '<a href="' + pathFor(item.module, item.country_code) + '?purpose=' + encodeURIComponent(item.purpose) + '">Open destination guide</a>') + '</article>';
  }).join('');
}

async function loadGuidance() {
  const element = document.querySelector('#guidance');
  const active = ++request;
  try {
    if (!db) throw new Error('Connection unavailable');
    let query = db.from('knowledge').select(knowledgeFields).eq('status', 'published').eq('nationality', 'IN')
      .gte('checked_on', new Date(Date.now() - 90 * 864e5).toISOString().slice(0,10))
      .gte('verified_at', new Date(Date.now() - 90 * 864e5).toISOString()).order('verified_at', { ascending: false }).limit(30);
    if (page.destination) query = query.eq('country_code', page.destination.code).in('module', ['visa','travel']).eq('purpose', purpose);
    const articles = guidanceCards(await result(query));
    if(active===request && !articles && purpose==='Student' && page.module==='visa' && supportsStudy(page.destination?.code)){
      element.innerHTML='<a href="#study-process">Review the student visa process and official sources</a>';
      return;
    }
    if (active === request) element.innerHTML = articles ||
      '<p>No current reviewed guidance is available for this selection. Confirm requirements with the relevant immigration authority, airline or airport.</p>';
  } catch {
    if (active === request) element.textContent = 'Reviewed guidance is temporarily unavailable. Check official sources before you travel.';
  }
}

function renderChecklist(element, items, owner, locked = false) {
  const groups = { ...checklistGroups, 'Purpose-specific preparation': checklistExtras[purpose] };
  const extra = routeTasks(page.destination.code,purpose);
  if (extra.length) groups['Your application route'] = extra;
  const all = Object.values(groups).flat();
  const checked = new Set(Array.isArray(items) ? items : []);
  element.innerHTML = '<h2>Your travel checklist</h2><p>General preparation for this trip. Confirm exact requirements with the relevant authorities.</p>' +
    '<p id="checklist-progress" role="status">' + all.filter(item => checked.has(item)).length + ' of ' + all.length + ' completed</p>' +
    Object.entries(groups).map(([group, entries]) => '<section class="panel"><h3>' + e(group) + '</h3>' +
      entries.map(item => '<label class="check"><input type="checkbox" data-task="' + e(item) + '"' +
        (checked.has(item) ? ' checked' : '') + (locked ? ' disabled' : '') + '>' + e(item) + '</label>').join('') + '</section>').join('') +
    '<div class="row no-print"><button type="button" data-print>Print checklist</button>' +
    button('Ask about this trip', '/enquire/?country=' + page.destination.code + '&purpose=' + encodeURIComponent(purpose), 'secondary') +
    (!owner ? button('Sign in for cloud saving', '/account/?next=' + encodeURIComponent(location.pathname + location.search)) : '') +
    '</div><p class="status" id="checklist-status" role="status">' +
    (locked ? 'Unable to load your cloud checklist. Refresh to try again.' : owner ? 'Saved to your account when you make a change.' : 'Progress is stored in this browser.') + '</p>';
}

async function loadChecklist() {
  const element = document.querySelector('#checklist');
  const subject = purpose;
  const country = page.destination.code;
  const local = stored('sg-checklists', {});
  if (!authReady) { element.textContent = 'Loading your checklist…'; return; }
  const session = account;
  if (!session || !db) {
    renderChecklist(element, local[country + '|' + subject] || [], null);
    return;
  }
  element.textContent = 'Loading your checklist…';
  try {
    const row = await result(db.from('checklists').select('items').eq('user_id', session.id)
      .eq('country_code', country).eq('purpose', subject).maybeSingle());
    if (element.isConnected && account?.id === session.id && purpose === subject) renderChecklist(element, row?.items ?? [], session);
  } catch {
    if (element.isConnected && account?.id === session.id && purpose === subject) renderChecklist(element, [], session, true);
  }
}

async function saveChecklist(checkbox) {
  const element = checkbox.closest('#checklist');
  const items = [...element.querySelectorAll('[data-task]:checked')].map(input => input.dataset.task);
  const total = element.querySelectorAll('[data-task]').length;
  const status = element.querySelector('#checklist-status');
  const country = page.destination.code;
  const subject = purpose;
  const owner = account?.id;
  element.querySelector('#checklist-progress').textContent = items.length + ' of ' + total + ' completed';
  if (!owner) {
    const local = stored('sg-checklists', {});
    local[country + '|' + subject] = items;
    status.textContent = store('sg-checklists', local) ? 'Saved in this browser.' : 'Browser storage is unavailable.';
    return;
  }
  const controls = [...element.querySelectorAll('[data-task]')];
  controls.forEach(input => { input.disabled = true; });
  try {
    await result(db.from('checklists').upsert({ user_id: owner, country_code: country, purpose: subject, items },
      { onConflict: 'user_id,country_code,purpose' }));
    status.textContent = 'Saved to your account.';
  } catch {
    checkbox.checked = !checkbox.checked;
    element.querySelector('#checklist-progress').textContent = element.querySelectorAll('[data-task]:checked').length + ' of ' + total + ' completed';
    status.textContent = 'Could not save the change. Please try again.';
  } finally { controls.forEach(input => { input.disabled = false; }); }
}

async function loadSavedTrips() {
  const section = document.createElement('section');
  section.className = 'panel';
  section.innerHTML = '<h2>My saved checklists</h2><div role="status">Loading…</div>';
  document.querySelector('#main').append(section);
  const target = section.lastElementChild;
  try {
    const rows = await result(db.from('checklists').select('country_code,purpose').eq('user_id', account.id).order('country_code').order('purpose'));
    target.innerHTML = rows.length ? '<ul>' + rows.map(row => '<li><a href="' + e(pathFor('travel', row.country_code) + '?purpose=' + encodeURIComponent(row.purpose)) + '">' + e(directory.find(x => x.code === row.country_code)?.name || row.country_code) + ' · ' + e(row.purpose) + '</a></li>').join('') + '</ul>' : 'No saved checklists yet.';
  } catch { target.textContent = 'Saved checklists are temporarily unavailable.'; }
}

function clientDetails(update, destination) {
  if (!update) return '';
  const date = value => new Date(value).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short'
  });
  return (update.checklist ? '<h4>Document checklist · Version ' + e(update.checklist.version) +
    '</h4>' + checklistDetails(update.checklist) + exportTools((destination || "Visa")+" · Document guide · Version "+update.checklist.version, update.checklist.items) : '') +
    (update.appointments?.length ? '<h4>Upcoming appointments (India time)</h4><ul>' +
      update.appointments.map(a => '<li>' + e(a.kind.replaceAll('_',' ')) + ' · ' +
        e(date(a.starts_at)) + ' to ' + e(date(a.ends_at)) + '</li>').join('') + '</ul>' : '');
}

async function loadCases() {
  const target = document.querySelector('#account-cases');
  try {
    const rows = await result(db.rpc('hub_client_cases'));
    const updates = rows.length ? await db.rpc('hub_client_updates') : { data: [] };
    const tracking = rows.length ? await db.rpc('hub_client_tracking') : { data: [] };
    const cards = new Map((tracking.data || []).map(item => [item.case_id, item.details]));
    const summaries = new Map((updates.data || []).map(item => [item.case_id, item]));
    const stages = { assessment:'Initial assessment', documents:'Preparing documents', submitted:'Application submitted',
      decision:'Decision stage', closed:'Closed' };
    target.innerHTML = rows.length ? rows.map(row => '<article class="tile"><h3>Case ' + e(row.id.slice(0,8)) + '</h3>' +
      '<p>Opened ' + e(row.created_at?.slice(0,10)) + ' · <strong>' + e(stages[row.stage] || row.stage) + '</strong></p>' +
      '<ol class="case-tracker" aria-label="Case progress">' + Object.entries(stages).map(([stage,label]) =>
        '<li' + (row.stage === stage ? ' aria-current="step"' : '') + '>' + label + '</li>').join('') +
      '</ol>' + clientTracking(cards.get(row.id)) + clientDetails(summaries.get(row.id),cards.get(row.id)?.destination) + '</article>').join('') +
      (tracking.error ? '<p>Application tracking is temporarily unavailable.</p>' : '') +
      (updates.error ? '<p>Appointment and checklist updates are temporarily unavailable.</p>' : '') + '<p>This shows the stage recorded by our team. Please contact us for the official outcome.</p>' :
      'No cases are linked to this account. For an enquiry sent as a guest, contact our team for an update.';
  } catch { target.textContent = 'Your cases are temporarily unavailable.'; }
}

async function userChanged(session) {
  const currentUser = session?.user ?? null;
  authReady = true;
  account = currentUser;
  role = 'visitor';
  workspaceState = {};
  if (account) {
    try {
      const nextRole = await result(db.rpc('hub_claim_access', { p_invite: invite }));
      if (account !== currentUser) return;
      role = nextRole;
      if (invite) history.replaceState({}, '', '/account/');
    } catch {
      if (account !== currentUser) return;
      authMessage = invite ? 'This invitation could not be accepted. Check that you are signed in with the invited email.' :
        'Team access could not be checked. Reload to try again.';
    }
  }
  const next = params.get('next');
  if (account && !invite && next === '/student-plan.html') { location.replace(next); return; }
  if (account && !invite && role !== 'visitor' && next === '/workspace/') {
    location.replace('/workspace/');
    return;
  }
  if (account && !invite && next && /^\/(contact|enquire|travel-essentials)(\/[a-z]{2})?\/(?:\?.*)?$/.test(next)) {
    location.replace(next);
    return;
  }
  render();
  if (reviewOnly && account) return mountReview(document.getElementById('list-review'), db, role);
  if (page.pathname === '/workspace/' && role !== 'visitor') await refreshWorkspace();
}

// Refresh only the reminder panel so a user editing a case never loses work.
async function refreshReminders() {
  const panel = document.getElementById('followup-inbox');
  const current = account;
  if (!panel || document.hidden || !current || !['super_admin','staff'].includes(role)) return;
  const markup = await handleWorkspace.reminders(db);
  if (account === current && panel.isConnected && !panel.contains(document.activeElement) &&
      panel.innerHTML !== markup) panel.innerHTML = markup;
}
if (page.pathname === '/workspace/') {
  setInterval(refreshReminders, 60000);
  document.addEventListener('visibilitychange', refreshReminders);
}

async function refreshWorkspace() {
  const current = account;
  try {
    const data = await handleWorkspace.load(db, role, current.id);
    if (account !== current) return;
    workspaceState = data;
  } catch {
    if (account !== current) return;
    workspaceState = { error: 'Workspace data is temporarily unavailable. Reload to try again.' };
  }
  render();
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}

app.addEventListener('input', ({ target }) => {
  if (target.id === 'entry-search' || target.id === 'entry-type') {
    document.querySelector('#entry-results').innerHTML = entryResults(
      document.querySelector('#entry-search').value, document.querySelector('#entry-type').value);
    return;
  }
  if (target.id === 'finder-search' || target.id === 'finder-region') {
    refreshFinder(purpose, finderCatalogue);
    return;
  }
  if (target.id !== 'search' && target.id !== 'region') return;
  const query = document.querySelector('#search').value;
  const region = document.querySelector('#region').value;
  const items = directory.filter(item => (!region || item.region === region) &&
    matchesDestination(item, query));
  document.querySelector('#destinations').innerHTML = directoryCards(page.module, items);
  document.querySelector('#directory-count').textContent = items.length ? '' : 'No matching destinations.';
});
app.addEventListener('change', ({ target }) => {
  if (target.matches('[data-journey]')) {
    updateJourney(target);
    refreshJourney(page.destination?.code,purpose);
    if (page.destination) loadGuidance();
    if (page.destination) loadChecklist();
    return;
  }
  if (target.id === 'finder-region' || target.id === 'priority-only') refreshFinder(purpose, finderCatalogue);
  if (target.id === 'finder-purpose') {
    purpose = target.value;
    refreshJourney(page.destination?.code,purpose);
    const next = new URL(location.href);
    next.searchParams.set('purpose', purpose);
    history.replaceState({}, '', next);
    refreshFinder(purpose, finderCatalogue);
  }
  if (target.id === 'purpose') {
    const au=document.querySelector('#au-information'); if(au) au.innerHTML=australiaGuide('AU',target.value);
    const guide = document.querySelector('#study-process'); if (guide) guide.innerHTML = target.value === 'Student' ? studyGuide(page.destination.code) : '';
    purpose = target.value;
    refreshJourney(page.destination?.code,purpose);
    const next = new URL(location.href);
    next.searchParams.set('purpose', purpose);
    history.replaceState({}, '', next);
    app.querySelector('[data-country-catalogue]')?.dispatchEvent(new CustomEvent('purpose-change', { detail: purpose }));
    loadGuidance();
    if (page.destination) loadChecklist();
  }
  if (target.matches('[data-task]')) saveChecklist(target);
});
app.addEventListener('click', async ({ target }) => {
  if (target.closest('[data-clear-journey]')) {
    updateJourney();
    app.querySelectorAll('[data-journey]').forEach(input => { input.value = ''; });
    refreshJourney(page.destination?.code,purpose);
    if (page.destination) loadGuidance();
    if (page.destination) loadChecklist();
    return;
  }
  const access = target.closest('[data-logins]');
  if (access && role === 'super_admin') {
    const panel = document.getElementById('signins');
    const outlet = panel.querySelector('#signin-list');
    const index = Number(access.dataset.logins);
    const historyMode = access.hasAttribute('data-history');
    const mode = historyMode ? ' data-history' : '';
    panel.querySelector('#signin-mode').textContent = historyMode ? 'Successful sign-in history' : 'Latest per account';
    const version = String(Number(outlet.dataset.version || 0) + 1);
    outlet.dataset.version = version;
    panel.hidden = false;
    panel.scrollIntoView();
    outlet.textContent = 'Loading sign-ins…';
    try {
      const rows = await result(db.rpc(historyMode ? 'hub_signin_history' : 'hub_account_access', {p_page:index}));
      if (version !== outlet.dataset.version) return;
      const when = value => new Date(value).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kolkata'});
      outlet.innerHTML = (rows.length ? '<ul>' + rows.slice(0,25).map(row =>
        '<li style="overflow-wrap:anywhere"><strong>' + e(row.account_email) + '</strong> · ' + e(row.account_role) + ' · ' + e(when(row.last_login)) + ' IST</li>').join('') + '</ul>' : '<p>No sign-ins found.</p>') +
        (index ? '<button' + mode + ' data-logins="' + (index-1) + '">Previous</button>' : '') +
        (rows.length > 25 ? '<button' + mode + ' data-logins="' + (index+1) + '">Next</button>' : '');
    } catch { if (version !== outlet.dataset.version) return; outlet.textContent = 'Sign-ins are unavailable. Try again from your owner account.'; }
    return;
  }
  const filter = target.closest('[data-finder-purpose]');
  if (filter) {
    const dropdown = document.querySelector('#finder-purpose');
    dropdown.value = filter.dataset.finderPurpose;
    dropdown.dispatchEvent(new Event('change', { bubbles: true }));
    return;
  }
  if (target.closest('[data-print]')) window.print();
  if (target.closest('[data-signout]') && db) {
    try { clearJourney(); await result(db.auth.signOut({ scope: 'local' })); }
    catch { app.querySelector('.status').textContent = 'Could not sign out. Please try again.'; }
  }
  const download = target.closest('[data-case-file]');
  if (download && db && !download.disabled) {
    download.disabled = true;
    const status = download.closest('li').querySelector('p.status:last-child');
    try {
      if (status) status.textContent = '';
      await downloadCaseFile(db, download);
    } catch {
      if (status) status.textContent = 'Unable to download this case file.';
    } finally { download.disabled = false; }
  }
  const copy = target.closest('[data-copy]');
  if (copy) {
    const field = copy.parentElement.querySelector('input');
    try { await navigator.clipboard.writeText(field.value); copy.textContent = 'Copied'; }
    catch { field.select(); }
  }
});
app.addEventListener('submit', async event => {
  const form = event.target;
  if (form.id === 'ask-search') return;
  if (form.matches('[data-workspace-filter]')) {
    event.preventDefault();
    const url = new URL(location.href);
    for (const [key, value] of new FormData(form)) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    const review = form.dataset.workspaceFilter === 'review';
    url.searchParams.delete(review ? 'reviewPage' : 'page');
    url.hash = review ? 'review' : form.dataset.workspaceFilter === 'catalogue' ? 'catalogue' : '';
    location.assign(url);
    return;
  }
  if (form.id === 'service-search' || form.matches('[data-public-enquiry]')) return;
  event.preventDefault();
  const data = new FormData(form, event.submitter);
  const submit = event.submitter || form.querySelector('button[type=submit],button:not([type])');
  const status = form.querySelector('[role=status]') || document.querySelector('#auth-status');
  const workspaceMutation = Boolean(form.dataset.taskForm);
  if (!submit || !status || form.dataset.pending === 'true' || (workspaceMutation && workspaceSaving)) return;
  if (workspaceMutation) {
    workspaceSaving = true;
    const workspaceStatus = document.querySelector('#workspace-status');
    if (workspaceStatus) workspaceStatus.textContent = 'Saving…';
  }
  form.dataset.pending = 'true';
  submit.disabled = true;
  status.classList.remove('error');
  try {
    if (!db) throw new Error('The Supabase connection is not configured for this preview.');
    if (form.id === 'login') {
      const email = String(data.get('email')).trim().toLowerCase();
      const action = event.submitter?.value;
      if (action === 'reset') {
        await result(db.auth.resetPasswordForEmail(email,{redirectTo:location.origin+'/account/?reset=1'}));
        status.textContent = 'If this email is registered, check your inbox for a password reset link.';
      } else if (action === 'link' && page.pathname === '/account/' && params.get('next') !== '/workspace/') {
        const back = new URL('/account/', location.origin);
        if (invite) back.searchParams.set('invite',invite);
        else if (params.get('next') === '/student-plan.html') back.searchParams.set('next','/student-plan.html');
        await result(db.auth.signInWithOtp({email,options:{emailRedirectTo:back.href}}));
        status.textContent = 'Open the confirmation or sign-in link in your inbox. No code is required.';
      } else {
        const password = String(data.get('password') || '');
        if (!password) throw new Error('Enter your password to sign in.');
        await result(db.auth.signInWithPassword({email,password}));
      }
    } else if (form.id === 'set-password' && account) {
      const password=String(data.get('password'));
      checkNewPassword(password,account.email);
      await result(db.auth.updateUser({password}));
      location.replace(role === 'visitor' ? '/account/' : '/workspace/');
    } else {
      await handleWorkspace.submit(db, form.dataset.taskForm, data);
      await refreshWorkspace();
      const message = document.querySelector('#workspace-status');
      if (message) message.textContent = 'Changes saved.';
      if (form.dataset.taskForm === 'review') document.querySelector('#review')?.scrollIntoView();
    }
  } catch (error) {
    status.classList.add('error');
    status.textContent = error.message;
    if (workspaceMutation) {
      const workspaceStatus = document.querySelector('#workspace-status');
      if (workspaceStatus) workspaceStatus.textContent = '';
    }
  } finally {
    if (workspaceMutation) workspaceSaving = false;
    delete form.dataset.pending;
    submit.disabled = false;
  }
});

document.title = pageTitle(page);
document.querySelector('meta[name=description]').content = page.description;
if ((page.private || page.missing) && !document.querySelector('meta[name=robots]')) {
  const robots = document.createElement('meta');
  robots.name = 'robots';
  robots.content = 'noindex, nofollow';
  document.head.append(robots);
}
render();
if (db) {
  db.auth.onAuthStateChange((event, session) => {
    if (event === 'INITIAL_SESSION' && !session) {
      authReady = true;
      if (page.destination) loadChecklist();
      return;
    }
    if (event === 'PASSWORD_RECOVERY' || event === 'INITIAL_SESSION' || event === 'SIGNED_OUT' || (event === 'SIGNED_IN' && account?.id !== session?.user?.id)) {
      if (event === 'SIGNED_OUT') { authMessage = ''; }
      setTimeout(() => userChanged(session), 0);
    }
  });
}
