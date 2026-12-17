import research from './visitor-research.json' with {type:'json'};
import reviewQuestions from './visitor-review-questions.json' with { type: 'json' };
import { routeNotes } from './route-notes.js';
import { visitorFeeGuide, feeQuestion } from './visitor-fee-guide.js';
import {interactiveChecklist} from './checklist-ui.js';
import { supportsStudy } from './studies.js';
import { feeEditor, publicFees } from './fees.js';
import { preparation } from './preparation.js';
import { suggestedChecklist } from './checklist-drafts.js';
import { suggestedAuthority } from './authority-links.js';
import { directory, serviceDestination, escape as e, safeSource, pathFor } from './shared.js';

const serviceFields = 'id,title,country_code,purpose,included,excluded,allow_visitor_note,official_source_url,active,public_visible,hub_fee_lines(id,kind,amount,currency,conditions,source_url,checked_on,status,public_visible,version)';
const noCatalogue = new Set(['42P01', 'PGRST205']);
const input = (row, name, attrs) => '<input name="' + name + '" ' + attrs + ' value="' + e(row[name]) + '">';
const area = (row, name, max, required = false) => '<textarea name="' + name + '" maxlength="' + max + '"' +
  (required ? ' required' : '') + '>' + e(row[name]) + '</textarea>';
const label = (text, html) => '<label class="field">' + text + html + '</label>';
const checked = (row, name, text) => '<label><input type="checkbox" name="' + name + '"' +
  (row[name] ? ' checked' : '') + '> ' + text + '</label>';

export async function loadServices(db, forOwner = false, offset = 0, pageSize = 25, country = '', legacy = false) {
  if (!db) return null;
  const query = db.from('hub_services').select(legacy ? serviceFields.replace('allow_visitor_note,', '') : serviceFields).order('title').order('id');
  if (forOwner && country) query.eq('country_code', country);
  if (!forOwner) query.eq('active', true).eq('public_visible', true);
  const { data, error } = await query.range(offset, offset + pageSize);
  // Older previews can still serve the catalogue. Never infer permission to show an editorial price.
  if (!legacy && !forOwner && ['42703','PGRST204'].includes(error?.code) && error.message.includes('allow_visitor_note'))
    return loadServices(db, false, offset, pageSize, country, true);
  if (error && noCatalogue.has(error.code)) return null;
  if (error) throw new Error(error.message);
  return data;
}

export async function loadCountryVisibility(db, owner = false) {
  const query = db.from('hub_country_visibility').select('country_code,visible').order('country_code');
  if (!owner) query.eq('visible', true);
  const { data, error } = await query;
  if (error && noCatalogue.has(error.code)) return null;
  if (error) throw new Error(error.message);
  return data;
}

export async function loadCatalogue(db) {
  if (!db) return null;
  const countries = await loadCountryVisibility(db);
  if (!countries?.length) return [];
  const rows = [];
  const pageSize = 100;
  for (let offset = 0; ; offset += pageSize) {
    const batch = await loadServices(db, false, offset, pageSize);
    if (!batch) return [];
    rows.push(...batch.slice(0, pageSize));
    if (batch.length <= pageSize) break;
  }
  const visible = new Set(countries.filter(row => row.visible && serviceDestination(row.country_code)).map(row => row.country_code));
  return rows.filter(row => visible.has(row.country_code) && (row.purpose !== 'Student' || supportsStudy(row.country_code)) && (row.country_code !== 'AU' || row.purpose === 'Student'));
}

export async function loadServiceChecklists(db, ids, published = false) {
  if (!ids.length) return [];
  // Keep URLs small when browsing the entire service catalogue.
  if (ids.length > 30) {
    const chunks = [];
    for (let i = 0; i < ids.length; i += 30) chunks.push(loadServiceChecklists(db, ids.slice(i, i+30), published));
    return (await Promise.all(chunks)).flat();
  }
  const query = db.from('hub_service_checklist_versions').select('id,service_id,version,items,source_url,state,updated_at').in('service_id', ids).order('version', { ascending: false });
  if (published) query.eq('state', 'published').gte('updated_at', new Date(Date.now() - 90 * 86400000).toISOString());
  const { data, error } = await query;
  if (error && noCatalogue.has(error.code)) return [];
  if (error) throw new Error(error.message);
  return data;
}

export function catalogueFilters(rows, country, type, embedded, fixedCountry) {
  const codes = new Set(rows.map(row => row.country_code));
  const destinations = directory.filter(item => codes.has(item.code) || item.code === country && serviceDestination(country));
  const option = (value, name, selected) => '<option value="' + e(value) + '"' + (value === selected ? ' selected' : '') + '>' + e(name) + '</option>';
  const pinned = ['CA','US'];
  const rank = code => pinned.includes(code) ? pinned.indexOf(code) : pinned.length;
  const countryOptions = destinations.sort((a,b) => rank(a.code)-rank(b.code) || a.name.localeCompare(b.name))
    .map(item => option(item.code, item.name, country)).join('');
  const types = [...new Set(rows.map(row => row.purpose).filter(Boolean))].sort();
  return '<form id="service-search" class="row" action="/service-catalogue/" method="get" aria-label="Search services">' +
    (embedded ? '<input type="hidden" name="embed" value="' + (fixedCountry ? 'country' : '1') + '">' : '') +
    (fixedCountry ? '<input type="hidden" name="country" value="' + e(country) + '">' :
      label('Destination', '<select name="country"><option value="">All destinations</option>' + countryOptions + '</select>')) +
    label('Service type', '<select name="type"><option value="">All service types</option>' + types.map(value => option(value, value, type)).join('') + '</select>') +
    '<button type="submit">Search services</button></form>';
}

export function checklistDetails(version, staff = false) {
  const source = safeSource(version.source_url);
  return '<ul>' + version.items.map(item => '<li>' + e(item) + '</li>').join('') + '</ul>' +
    (staff && source ? '<p><a href="' + e(source) + '" target="_blank" rel="noopener noreferrer">Official checklist source</a></p>' : '');
}

// Keep the summary, keyboard focus and other expanded panels intact while data arrives.
function documentContent(row, versions) {
  if (versions === null) return '<p role="status">Loading document checklist…</p>';
  if (versions === false) return '<p role="status">Document checklists are temporarily unavailable. Reload to try again.</p>';
  const checklist = versions.find(version => version.service_id === row.id);
  const country = directory.find(item => item.code === row.country_code)?.name;
  if (checklist) {
    const notes = routeNotes(row);
    const guide = ({
      'CA|Visitor visa':'ca-visitor','CA|Student visa':'ca-student','CA|Study permit extension':'ca-extension',
      'US|F-1 student visa':'us-student','US|B1/B2 visitor visa':'us-visitor'
    })[row.country_code+'|'+row.title];
    const personal = guide ? '<p><a class="sg-personal" href="/SG_Visa_Document_Guide.html?service='+guide+'">Personalise this checklist</a> · Answer questions about your circumstances.</p>' : '';
    return personal + interactiveChecklist(checklist, [country, row.title].filter(Boolean).join(' · '), notes);
  }
  const query = new URLSearchParams({ country: row.country_code, purpose: row.purpose || '', service: row.title });
  const source = safeSource(row.official_source_url);
  return '<p>A reviewed document checklist is not available online for this service. ' +
    (source ? '<a href="' + e(source) + '" target="_blank" rel="noopener noreferrer">Check the official instructions</a> · ' : '') +
    '<a data-enquiry-link href="/enquire/?' + e(query.toString()) + '">Ask for the document checklist</a>.</p>';
}

export function fillDocuments(container, rows, versions) {
  const services = new Map(rows.map(row => [row.id, row]));
  container.querySelectorAll('[data-document-service]').forEach(el => {
    const row = services.get(el.dataset.documentService);
    if (!row) return;
    el.innerHTML = documentContent(row, versions);
    const slot = el.closest('article.sg-selected')?.querySelector('[data-service-actions]');
    const actions = el.querySelector('.sg-export');
    if (slot) slot.replaceChildren(...(actions ? [actions] : []));
  });
}

function serviceDescription(row) {
  // Keep destination-specific conditions and any custom wording from the CRM.
  if (row.included !== 'Shiksha Guide can help with application preparation and document guidance for this service.') return row.included;
  if (row.title==='Study permit extension') return 'We help you prepare your extension application and organise your current permit and study records.';
  return ({
    'Tourist / Visitor':'We help you prepare your visitor application and organise evidence of your trip, funding and invitation, if applicable.',
    Student:'We help you prepare your student application and organise your admission and funding documents.',
    'Family / Dependent':'We help you prepare your application and organise proof of your relationship and supporting documents.',
    Work:'We help you prepare your work permit application and organise supporting documents.'
  })[row.purpose] || row.included;
}

function sgServiceCharge(row) {
  const title = row.title.trim().toLowerCase();
  const canada = row.country_code === 'CA';
  let rate = 'Service charge applicable';
  if (canada && /^(post-graduation work permit|pgwp|study permit extension)$/.test(title)) {
    rate = '₹15,000 per applicant per application';
  } else if (canada && /^(spousal open work permit|(spouse|spousal) dependent( visa)?)$/.test(title)) {
    rate = '₹30,000';
  } else if ((canada && ['visitor visa','entry visa renewal — trv','visitor visa renewal','entry visa renewal','trv renewal'].includes(title)) ||
             (row.country_code === 'US' && ['b1/b2 visitor visa','visitor visa','visitor visa renewal','b1/b2 visitor visa renewal'].includes(title))) {
    rate = '₹7,500 per applicant per application';
  } else if ((canada || row.country_code === 'US') && /^(f-1 )?student visa$|^study permit$/.test(title)) {
    rate = 'Service charge applicable. Request a personalised quote.';
  }
  return '<dl class="fee-lines"><dt>Shiksha Guide service charge</dt><dd><strong>' + rate +
    '</strong> · Government and third-party fees are separate.</dd></dl>';
}

export function serviceCards(rows, versions = null, compact = false) {
  if (!rows.length) return '<p>Contact Shiksha Guide to check which services are available for your trip.</p>';
  return '<div class="grid">' + rows.map(row => {
    const country = directory.find(item => item.code === row.country_code)?.name;
    const prepare = (row.purpose === 'Student' ? '<p><a class="sg-study-link" style="display:block;padding:14px 16px;border-radius:10px;background:#edf3fa;color:#172c43!important;font-weight:700;text-decoration:underline" href="/visa-guide/'+row.country_code.toLowerCase()+'/?purpose=Student#study-process">Student visa process, costs and tests</a></p>' : '') + '<details><summary>What to prepare</summary><p>' + e(preparation(row.country_code, row.purpose, row.title)) + '</p><small>Planning notes only. Your personal document list may differ.</small></details>';
    const enquiry = new URLSearchParams({ country: row.country_code, purpose: row.purpose || '', service: row.title });
    const link = '/enquire/?' + e(enquiry.toString());
    const reference = visitorFeeGuide(row, new Date(Date.now()+19800000).toISOString().slice(0,10));
    const fees = (reference || feeQuestion(row)) + sgServiceCharge(row) + publicFees(row.hub_fee_lines, link);
    const documents = '<details class="sg-document-panel"><summary>Visa application checklist</summary>' +
      '<div data-document-service="' + e(row.id) + '">' + documentContent(row, versions) + '</div></details>';
    const trip = row.country_code && row.purpose ? '<p><a href="' + e(pathFor('travel', row.country_code) +
      '?purpose=' + encodeURIComponent(row.purpose)) + '">Travel preparation checklist</a></p>' : '';
    if (compact === 'guided') return '<article class="tile sg-selected"><h2>' + e(row.title) + '</h2>' +
      '<p>' + e(serviceDescription(row) || 'Check your documents and fees before you apply.') + '</p>' +
      (row.excluded ? '<p><strong>Outside this service</strong> ' + e(row.excluded) + '</p>' : '') +
      documents + '<details' + (!row.purpose ? ' open' : '') + '><summary>Visa fees and charges</summary>' + fees + '</details>' +
      prepare + '<div data-service-actions></div><p><a class="sg-enquire" data-enquiry-link href="' + link + '">Enquire about ' + e(row.title) + '</a></p>'+trip+'</article>';
    if (compact) return '<article class="tile"><p class="sx-offer-type">' + e(row.purpose) + '</p><h2>' + e(row.title) + '</h2>' +
      documents + '<details><summary>What’s included and fees</summary><p>' + e(serviceDescription(row)) + '</p>' +
      (row.excluded ? '<p><strong>Exclusions</strong> ' + e(row.excluded) + '</p>' : '') + fees + '</details>' +
      prepare + trip +
      '<p><a class="sx-primary" data-enquiry-link href="' + link + '">Enquire about ' + e(row.title) + '</a></p></article>';
    return '<article class="tile"><h2>' + e(row.title) + '</h2>' +
      ([country, row.purpose].some(Boolean) ? '<p>' + [country, row.purpose].filter(Boolean).map(e).join(' · ') + '</p>' : '') +
      '<p class="prose">' + e(serviceDescription(row)) + '</p>' +
      (row.excluded ? '<p class="prose"><strong>Exclusions</strong> ' + e(row.excluded) + '</p>' : '') +
      fees +
      prepare +
      documents + trip +
      '<p><a data-enquiry-link href="/enquire/?' + e(enquiry.toString()) + '" target="_top">Enquire about this service</a></p></article>';
  }).join('') + '</div>';
}

function serviceForm(row, controls) {
  const selected = code => row.country_code === code ? ' selected' : '';
  return '<form class="stack" data-task-form="service-save"><input type="hidden" name="id" value="' + e(row.id) + '">' +
    label('Service name', input(row, 'title', 'required maxlength="120"')) +
    label('Destination', '<select name="country_code"><option value="">Any destination</option>' + directory.map(({ code, name }) =>
      '<option value="' + code + '"' + selected(code) + '>' + e(name) + '</option>').join('') + '</select>') +
    label('Visa purpose', '<select name="purpose"><option value="">Any purpose</option>' +
      controls.purposeOptions(row.purpose || '') + '</select>') +
    label('Included support', area(row, 'included', 2000, true)) +
    label('Excluded support', area(row, 'excluded', 2000)) +
    (!row.official_source_url && suggestedAuthority(row) ? '<p><a href="' + e(suggestedAuthority(row)) +
      '" target="_blank" rel="noreferrer">Open suggested authority</a> · Confirm the scope for this service before saving a source or checklist.</p>' : '') +
    label('Official visa information URL', input(row, 'official_source_url', 'type="url" maxlength="1000"')) +
    (row.purpose === 'Tourist / Visitor' ? checked(row, 'allow_visitor_note', 'Allow the matching dated visitor fee note when no catalogue fees exist') : '') +
    checked(row, 'active', 'Service is active') + checked(row, 'public_visible', 'Show service on the public website') +
    '<div><button class="primary" type="submit">Save service</button></div><p class="status" role="status"></p></form>';
}

function checklistEditor(row, version = {}) {
  const service = row.id;
  return '<form class="stack" data-task-form="service-checklist-save">' +
    '<input type="hidden" name="service" value="' + e(service) + '"><input type="hidden" name="id" value="' + e(version.id) + '">' +
    label('Official source URL', input(version, 'source_url', 'type="url" required maxlength="1000"')) +
    label('Documents, one per line', area({ items: version.items?.join('\n') }, 'items', 12050, true)) +
    '<div><button type="submit">Save checklist draft</button></div><p class="status" role="status"></p></form>';
}

export function researchPanel(row) {
  if(row.purpose !== 'Tourist / Visitor' || row.title !== 'Visitor visa' || !Object.hasOwn(research,row.country_code))return '';
  const evidence = research[row.country_code];
  const source = safeSource(evidence.source_url);
  return '<aside><strong>Research only · 17 December 2026</strong><p>Check the filing office, passport and route before drafting. These notes do not populate the public checklist.</p><ul>' +
    evidence.items.map(item=>'<li>'+e(item)+'</li>').join('')+'</ul>' +
    (source ? '<a href="'+e(source)+'" target="_blank" rel="noopener noreferrer">Review supporting source</a>' : '')+'</aside>';
}

function checklistVersions(row, versions) {
  const current = versions.find(v => v.state === 'published');
  const expired = current && Date.parse(current.updated_at) < Date.now() - 90 * 86400000;
  const question = row.purpose === 'Tourist / Visitor' && row.title === 'Visitor visa' &&
    Object.hasOwn(reviewQuestions, row.country_code) ? reviewQuestions[row.country_code] : '';
  const extra = row.purpose === 'Tourist / Visitor' && row.title === 'Visitor visa' && safeSource(researchLinks[row.country_code]);
  const start = current ? { items: current.items, source_url: current.source_url } : suggestedChecklist(row);
  return '<p>' + (expired ? 'Review overdue. This version is hidden from new visitors.' :
    current ? 'Published checklist' : 'No published checklist') + ' · ' +
    versions.filter(v => v.state === 'draft').length + ' drafts</p>' +
    '<details><summary>Create checklist draft</summary><p>' +
    (current ? 'Copied from the published version. Recheck each item against the current source.' :
      start ? 'Editorial suggestions only. Check Indian passport eligibility, local office, exceptions and every required document. Save a draft only after checking the route.' :
      question ? e(question) : 'Use the destination authority’s document list for this purpose. Entry summaries alone do not establish document requirements.') +
    '</p>' + (!current && extra ? '<p><a href="' + e(extra) + '" target="_blank" rel="noopener noreferrer">Additional reference · ' + e(new URL(extra).hostname) + '</a></p>' : '') + (current ? '' : researchPanel(row)) + checklistEditor(row, start) + '</details>' +
    versions.map(version => '<details><summary>Checklist version ' + version.version + ' · ' + e(version.state) + '</summary>' +
      (version.state === 'draft' ? checklistEditor(row, version) : checklistDetails(version, true)) +
      (version.state === 'archived' ? '' : '<form data-task-form="service-checklist-state">' +
        '<input type="hidden" name="id" value="' + e(version.id) + '"><div class="row">' +
        (version.state === 'draft' ? '<button name="action" value="publish">Publish reviewed checklist</button>' : '') +
        '<button name="action" value="archive">Archive checklist</button></div><p class="status" role="status"></p></form>') + '</details>').join('');
}

function countryVisibility(countries) {
  const options = directory.map(({code, name}) => {
    const visible = countries.some(item => item.country_code === code && item.visible);
    return '<option value="' + e(code) + '">' + e(name) + (!serviceDestination(code) ? ' · travel only' : visible ? ' · visible' : ' · hidden') + '</option>';
  }).join('');
  return '<details><summary>Show or hide a destination</summary><form class="row" data-task-form="service-country-visibility">' +
    label('Destination', '<select name="country" required><option value="">Choose a destination</option>' + options + '</select>') +
    label('Website visibility', '<select name="visibility"><option value="show">Show approved services</option><option value="hide">Hide all services</option></select>') +
    '<button type="submit">Save visibility</button><p class="status" role="status"></p></form></details>';
}

export const researchLinks = {
  "AU": "https://india.highcommission.gov.au/ndli/vm_visitaus.html",
  "BO": "https://embajadas.cancilleria.gob.bo/india/arancel-consular/",
  "CD": "https://www.incovisa.co.in/travel_visa",
  "CL": "https://www.chile.gob.cl/en/nueva-delhi/visas/visas",
  "CM": "https://www.diplocam.cm/e-visa/",
  "CU": "https://www.cuba.travel/destinos/villaclara/informacionutil/informacionturistica",
  "CY": "https://www.gov.cy/mfa-highcomnewdelhi/en/consular-services/visa-information/",
  "KG": "https://www.evisa.e-gov.kg/get_information.php?ing=en",
  "MN": "https://delhi.embassy.mn/subcategory/845",
  "MR": "https://www.eoinouakchott.gov.in/pdf/E-visa%20by%20Mauritania_0001_0002.pdf#page=1",
  "MM": "https://evisa.moip.gov.mm/",
  "NG": "https://immigration.gov.ng/wp-content/uploads/2026/04/SERVICE-LEVEL-AGREEMENT-2026_.pdf#page=23",
  "PE": "https://www.consulado.pe/es/NuevaDelhi/tramite/Paginas/Visas/Issuance-of-Tourist-Visa.aspx",
  "SR": "https://gov.sr/ministeries/ministerie-van-buitenlandse-zaken-internationale-handel-samenwerking/reizen-naar-suriname/",
  "TJ": "https://www.mfa.tj/en/ashgabat/masalahoi-konsuli/khizmatrasonihoi-konsuli/standard-visa",
  "UY": "https://medios.presidencia.gub.uy/legal/2026/resoluciones/11/mrree_501.pdf#page=2"
};

export function reviewQueue(rows, versions) {
  const groups = new Map();
  for (const row of rows) {
    if (!row.active || !row.public_visible) continue;
    const history = versions.filter(v => v.service_id === row.id);
    if (history.some(v => v.state === 'published')) continue;
    const saved = history.find(v => v.state === 'draft');
    const suggestion = suggestedChecklist(row);
    const key = row.country_code;
    const visitor = row.purpose === 'Tourist / Visitor' && row.title === 'Visitor visa';
    const question = visitor && Object.hasOwn(reviewQuestions,key) && reviewQuestions[key];
    const label = saved ? 'Saved drafts' : suggestion ? 'Suggestions to verify' : 'Research needed';
    const url = safeSource(saved?.source_url || suggestion?.source_url || (question && (research[key]?.source_url || researchLinks[key])) || row.official_source_url);
    const name = directory.find(d => d.code === key)?.name || key;
    if (!groups.has(label)) groups.set(label, []);
    groups.get(label).push('<li><a href="#review-' + e(row.id) + '">' + e(name) + ' · ' + e(row.title) + '</a>' +
      (question ? '<p>' + e(question) + '</p>' : '') +
      (url ? ' <a target="_blank" rel="noopener noreferrer" href="' + e(url) + '">Check ' + e(new URL(url).hostname) + '</a>' : '') + '</li>');
  }
  if (!groups.size) return '';
  return '<section aria-label="Checklist review"><h3>Unpublished checklists on this page</h3>' +
    [...groups].map(([label,items]) => '<details><summary>' + label + ' (' + items.length + ')</summary><ul>' + items.join('') + '</ul></details>').join('') + '</section>';
}

export function serviceCatalogue(rows, controls, countries, versions = [], country = '') {
  if (!rows) return '';
  return '<section class="panel"><h2>Service catalogue</h2><p>List only the services Shiksha Guide is authorised to offer.</p>' +
    '<form class="row" data-workspace-filter="catalogue">' +
    label('Filter services by destination', '<select name="serviceCountry"><option value="">All destinations</option>' +
      directory.map(d => '<option value="' + e(d.code) + '"' + (country === d.code ? ' selected' : '') +
        '>' + e(d.name) + '</option>').join('') + '</select>') +
    '<button type="submit">Filter services</button></form>' +
    (!rows.length ? '<p>No services on this page.</p>' : '') +
    (countries ? reviewQueue(rows, versions) + countryVisibility(countries) : '') +
    '<details><summary>Add a service</summary>' + serviceForm({}, controls) + '</details>' +
    rows.map(row => '<details id="review-' + e(row.id) + '"><summary>' + e(row.title) + ' · ' + e(row.country_code || 'No destination') + ' · ' +
      (!serviceDestination(row.country_code) && row.country_code ? 'Travel only' : row.public_visible ? 'Public' : row.active ? 'Internal' : 'Inactive') + '</summary>' + serviceForm(row, controls) + feeEditor(row) + (countries ? checklistVersions(row, versions.filter(version => version.service_id === row.id)) : '') + '</details>').join('') +
    '</section>';
}

export function servicePayload(data) {
  const values = Object.fromEntries(['title', 'country_code', 'purpose', 'included', 'excluded']
    .map(key => [key, data.get(key)?.trim() || null]));
  const officialSource = data.get('official_source_url')?.trim();
  if (officialSource && !safeSource(officialSource)) throw new Error('Use an HTTPS URL for official visa information.');
  const active = data.has('active');
  const visible = data.has('public_visible');
  if (visible && !values.country_code) throw new Error('Choose a destination before showing this service publicly.');
  if (visible && (!serviceDestination(values.country_code) || (values.country_code === 'AU' && values.purpose !== 'Student') || (values.purpose === 'Student' && !supportsStudy(values.country_code)))) throw new Error('This destination and service combination is unavailable.');
  if (visible && !active) throw new Error('Activate this service before showing it publicly.');
  return { ...values, allow_visitor_note: values.purpose === 'Tourist / Visitor' && data.has('allow_visitor_note'), official_source_url: officialSource || null, active, public_visible: visible };
}
