import { preparation } from '../src/preparation.js';

const studyCodes = { UK:'GB', Germany:'DE', Malaysia:'MY', Spain:'ES', UAE:'AE', Singapore:'SG', Canada:'CA', USA:'US', Ireland:'IE', Australia:'AU' };
const programme = 'Compare the duration and tuition period shown here. Add compulsory fees, housing and insurance to your budget. Check the intake, campus and entry conditions before paying a deposit.';
const institution = 'Record the campus, awarding institution and exact degree title. Check where teaching takes place and whether a transfer is optional or required.';
const route = 'Compare your passport, travel purpose, length of stay and entry point. Check transit separately. Keep a copy of any advance permission with your itinerary.';
const steps = {
  'visa-free': 'Check the permitted stay, passport validity, purpose and whether pre-registration applies.',
  'visa-on-arrival': 'Check eligible arrival points, fees, payment method and whether advance approval is needed.',
  evisa: 'Match your approval to your passport number, travel dates and intended entry point. Save a copy offline.',
  'embassy-sticker': 'Allow time for appointments and passport return. Check the validity dates and entry count when issued.'
};
const evidence = 'Match dates and names across your passport, application and supporting records. Explain discrepancies and keep readable copies with your submission receipt.';

// Legacy pages contain both prerendered links and templates that replace them on navigation.
export function onsite(html, file) {
  const [, country, purpose] = file.match(/^(?:service|visa|prepare)-(\w{2})(?:-([\w-]+))?\.html/) || [];
  const code = country === 'uk' ? 'GB' : country?.toUpperCase();
  const advice = preparation(code, purpose);
  return html
    .replace('function entryRouteStatus(', () => 'const routeSteps=' + JSON.stringify(steps) + ';function entryRouteStatus(')
    .replace(/<a\b[^>]*?\bhref="([^"]+)"[^>]*>([^<]*?)<\/a>/gi, (anchor, url, label) => {
    if (/^https?:/.test(url)) {
      if (['wa.me','www.google.com','commons.wikimedia.org','creativecommons.org','www.flickr.com'].includes(new URL(url).hostname)) return anchor;
      if (new URL(url).hostname === 'www.shikshaguide.in') return '<a href="/about.html">About Shiksha Guide</a>';
    } else if (!/^\$\{(?:url|a\.source|COUNTRIES\[p\.country\]\.source|esc\(p\.url\)|source|esc\(status\.source\))\}$/.test(url)) return anchor;
    const study = studyCodes[label.split(' ')[0]];
    let message = study ? preparation(study, 'Student') : advice;
    if (url === '${esc(status.source)}') return '<span class="onsite-note">${routeSteps[id]}</span>';
    if (url === '${source}') message = evidence;
    else if (/ApplyBoard/.test(label)) return '';
    else if (/Institution website/.test(label)) message = institution;
    else if (/SEVIS fees/.test(label)) return 'SEVIS fees (keep the payment confirmation with your school records)';
    else if (/Open official source|application instructions/i.test(label)) message = evidence;
    else if (/additional official/i.test(label)) message = route;
    else if (url === '${url}') return '<span class="onsite-note">${localAdvice(label)}</span>';
    return '<span class="onsite-note">' + message + '</span>';
  }).replace('function sourceLink(url,', () => 'function localAdvice(label){const s=String(label).toLowerCase();return /institution/.test(s)?'+JSON.stringify(institution)+':/study|student/.test(s)?'+JSON.stringify(preparation('', 'Student'))+':/appointment|application/.test(s)?'+JSON.stringify(evidence)+':'+JSON.stringify(route)+'}function sourceLink(url,')
    .replaceAll('Verify against linked official sources before applying.', 'Confirm current rules for your route before applying.')
    .replaceAll('the linked official authority', 'the relevant authority')
    .replaceAll(' linked below', '')
    .replaceAll('linked VFS', 'VFS')
    .replaceAll(' linked from the country page', '')
    .replaceAll('The linked authority is the primary reference.', 'Check your route and travel dates before submission.')
    .replaceAll('Use the government source linked to the selected visa category.', 'Allow time for appointments, document requests and passport return.')
    .replaceAll('Recheck availability and fees on the linked programme page.', programme)
    .replaceAll('<p class="small">Confirm the tuition period, total cost, entry requirements and current intakes on the programme page.</p>', '')
    .replaceAll('open the official source for the selected category', 'organise the evidence for your selected category')
    .replaceAll('Not verified in this build. Consult the official source for current timelines.', 'Processing times vary. Allow for biometrics, document requests and passport return before booking travel.')
    .replaceAll('links to government guidance', 'application preparation notes')
    .replaceAll('links to official visitor and student information', 'visitor and student preparation notes')
    .replaceAll('sourced through ApplyBoard', 'by subject and destination')
    .replaceAll('ApplyBoard programme examples', 'programme examples')
    .replaceAll('Check the current official instructions','What to prepare')
    .replaceAll('Continue with official sources','Plan your next steps')
    .replaceAll('links to the relevant official study information','country-specific preparation notes')
    .replaceAll('Choose a destination to view its preparation prompts and official authority link.', 'Choose a destination to view its preparation prompts.')
    .replaceAll('Check current official authority','Route not confirmed')
    .replaceAll('Check Official Guidance ↗','Review your preparation')
    .replaceAll('Tuition shown by ApplyBoard','Indicative tuition')
    .replaceAll('View programme on ApplyBoard ↗','Compare programme costs');
}
