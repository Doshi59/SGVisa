import { directory, escape as e } from './shared.js';

const key = 'sg-indian-journey';
const countries = Object.fromEntries(directory.map(d => [d.code, d.name]));
export const routeFields = {
  residence: ['Applicant’s country of residence', countries],
  filing: ['Country of application', countries],
  status: ['Status where the applicant lives', ['Citizen','Student','Worker','Permanent resident','Dependent','Visitor','Other']],
  host: ['Person inviting the applicant', ['No invitation','Child studying abroad','Spouse studying abroad','Spouse or partner','Other family or friend','Organisation']],
  permit: ['Existing visa or residence permit', ['None','US','Canada','UK','Schengen area','Other or multiple']]
};
const examples = {
  parents:{residence:'IN',filing:'IN',status:'Citizen',host:'Child studying abroad'},
  spouse:{residence:'IN',filing:'IN',status:'Citizen',host:'Spouse studying abroad'},
  student:{residence:'US',filing:'US',status:'Student'}
};
const entries = values => Array.isArray(values) ? values.map(x => [x,x]) : Object.entries(values);
const initial = () => {
  if (typeof window === 'undefined') return {};
  try {
    const url = new URL(location.href);
    const plan = url.searchParams.get('plan');
    if (Object.hasOwn(examples,plan)) {
      url.searchParams.delete('plan');
      history.replaceState({},'',url);
      sessionStorage.setItem(key,JSON.stringify(examples[plan]));
      return {...examples[plan]};
    }
    const saved = JSON.parse(sessionStorage.getItem(key) || '{}');
    return Object.fromEntries(Object.entries(routeFields).filter(([k,[,vs]]) =>
      entries(vs).some(([v]) => v === saved[k])).map(([k]) => [k,saved[k]]));
  } catch { return {}; }
};
let profile = initial();
export function clearJourney() {
  profile = {};
  try { sessionStorage.removeItem(key); } catch {}
}
export function journeyFields() {
  return '<section class="journey panel"><h2>Where are you applying from?</h2>' +
    '<p>For Indian passport holders worldwide. Enter the traveller’s details, even if someone else is inviting them. These optional choices stay in this tab.</p>' +
    '<div class="journey-fields">' + Object.entries(routeFields).map(([k,[label,vs]]) =>
      '<label class="field">' + label + '<select data-journey="' + k + '"><option value="">Choose if relevant</option>' +
      entries(vs).map(([v,text]) => '<option value="' + e(v) + '"' + (profile[k]===v?' selected':'') + '>' + e(text) + '</option>').join('') +
      '</select></label>').join('') + '</div><button type="button" data-clear-journey>Clear choices</button>' +
    '<div data-journey-notes aria-live="polite"></div></section>';
}
export function updateJourney(input) {
  if (!input) clearJourney();
  else {
    const k = input.dataset.journey;
    if (!Object.hasOwn(routeFields,k)) return;
    if (input.value) profile[k] = input.value;
    else delete profile[k];
    try { sessionStorage.setItem(key,JSON.stringify(profile)); } catch {}
  }
}
export function routeTasks(destination, purpose) {
  const {residence,filing,status,host,permit} = profile;
  const tasks = [];
  if (residence && residence !== 'IN') tasks.push('Check proof of lawful residence in ' + countries[residence] + ' and permission to return after the trip');
  if (filing) tasks.push('Confirm the office serving your address in ' + countries[filing] + ' and whether it accepts applications from your status category');
  if ((filing && residence && filing !== residence) || status === 'Visitor') tasks.push('Confirm that a non-resident can apply here before paying fees or booking appointments');
  if (status === 'Student') tasks.push('Prepare proof of enrolment, term dates and evidence of permission to resume studies');
  if (status === 'Worker') tasks.push('Check employment evidence and approved leave dates');
  if (status === 'Dependent') tasks.push('Check relationship documents and the principal applicant’s immigration status');
  if (host && host !== 'No invitation') {
    tasks.push('Confirm the invitation, relationship to the host, stay dates, accommodation and who pays');
    if (host.includes('studying')) tasks.push('Ask the student host for current enrolment evidence, local address and proof of status');
    if (host.startsWith('Spouse')) tasks.push('Prepare relationship evidence and distinguish a short visit from permission to live or work abroad');
    if (destination === 'CA' && host === 'Spouse studying abroad') tasks.push('For work in Canada, check the student’s programme and permit against current spouse work permit criteria. Marriage alone does not establish eligibility');
    if (destination === 'CA' && host === 'Child studying abroad') tasks.push('For a family visit to Canada, prepare evidence of the parents’ plans to return. An invitation does not guarantee a visa');
  }
  if (permit && permit !== 'None') tasks.push('Check the issuing authority, expiry and remaining entries on existing visas or permits before relying on any exemption');
  if (destination && destination === residence) tasks.push('Check whether this is a return to your country of residence and confirm re-entry conditions');
  if (destination && purpose === 'Tourist / Visitor' && 'AT BE BG CH CZ DE DK EE ES FI FR GR HR HU IS IT LI LT LU LV MT NL NO PL PT RO SE SI SK'.split(' ').includes(destination))
    tasks.push('For a Schengen trip, identify the main destination and the consulate responsible for your legal residence');
  return tasks;
}
export function refreshJourney(code,purpose) {
  const node = document.querySelector('[data-journey-notes]');
  if (!node) return;
  const tasks = routeTasks(code,purpose);
  node.innerHTML = tasks.length ? '<h3>What to check before applying</h3><ul>' +
    tasks.map(t=>'<li>'+e(t)+'</li>').join('') + '</ul><small>Preparation only. Confirm eligibility and filing rules for your exact route.</small>' : '';
}
export function journeySummary() {
  return Object.entries(routeFields).filter(([k]) => profile[k]).map(([k,[label]]) =>
    label + ' — ' + (countries[profile[k]] || profile[k])).join('\n');
}

export function relevantToFiling(item) {
  const location = profile.filing || profile.residence;
  if (!location || location === 'IN') return true;
  // Worldwide comparisons explicitly cover both local and overseas applicants.
  if (/Indian passport holders living abroad/i.test(item.content)) return true;
  return !/new delhi|from india|residents of india|in india|in bengaluru|in mumbai/i.test(item.title+' '+item.content);
}
