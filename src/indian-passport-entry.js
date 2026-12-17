import notes from './visitor-routes.json';
const routes = codes => codes.split(' ').map(code=>[code,...notes[code].slice(0,2)]);
import { directory, escape as e } from './shared.js';

const ministry = 'https://www.mea.gov.in/VFFIN.htm';
const checked = '2026-12-08';
const fallback = 'India’s MEA lists this route without detailed conditions. Confirm with the destination authority before booking.';
const free = [
  ['AO', 'Up to 30 days. The MEA also lists an arrival visa. Confirm which rule applies to your trip.'],
  ['BB', 'Up to 90 days for tourism or business.'],
  ['BY', 'Up to 30 days via Minsk with a qualifying, previously used EU or Schengen multiple-entry visa. Insurance, funds and onward travel requirements apply.'],
  ['BT', 'Indian nationals need an entry permit. An Indian passport or voter ID can be used. Apply online or on arrival.', 'https://bhutan.travel/visa'],
  ['DM', 'Up to 180 days according to the MEA.'],
  ['CK', 'Up to 31 days under a visitor permit at entry. Confirm onward travel and transit rules.'],
  ['DO', 'Conditional on being able to enter the EU, US, Canada or UK legally. A tourist card may be required.'],
  ['GD', 'Up to 90 days according to the MEA.'],
  ['HK', 'Up to 14 days per visit after successful online pre-arrival registration. Carry the registration and the linked passport.', 'https://www.immd.gov.hk/eng/services/visas/pre-arrival_registration_for_indian_nationals.html'],
  ['JM', 'Jamaica’s immigration authority lists India as visa-exempt. Confirm the length of stay granted on entry.', 'https://www.pica.gov.jm/immigration/entry-visa-requirements/'],
  ['KZ', 'Up to 14 days per visit, with no extension under this exemption.'],
  ['KG', 'Up to seven days via Manas airport only with a qualifying long-term US, UK or Schengen multiple-entry visa in the current passport. Re-entry limits apply.'],
  ['MY', 'Up to 30 days for tourism, business, social visits or transit through 31 December 2026. Visa applications for travel from 1 January 2027 are open.', 'https://www.kln.gov.my/web/ind_new-delhi/requirement_foreigner', '2026-12-31'],
  ['MO', 'Up to 30 days under the Macao exemption for Indian passport holders.', 'https://www.gov.mo/en/services/ps-1474/ps-1474b/'],
  ['MS', 'Up to 180 days according to the MEA. Check transit permission separately.'],
  ['NP', 'Indian nationals may enter without a visa. Check the accepted identity documents for your route.', 'https://immigration.gov.np/doi-notice-file/Notices-202605080057247933.pdf#page=51'],
  ['NU', 'Up to 30 days, with a return ticket. Confirm visitor-permit and transit arrangements.'],
  ['PH', 'Up to 14 days for tourism with accommodation, funds and onward or return travel. Up to 30 days with a qualifying US, Japanese, Australian, Canadian, Schengen, Singaporean or UK visa or residence permit. Passport validity and other conditions apply.', 'https://manamape.dfa.gov.ph/images/2025/PUBLIC_ADVISORY/PA_AJL-1-2025/Public_Advisory_No._AJL-1-2025_Announcement_on_the_New_PHL_Visa_Policy_for_Indian_Nationals.pdf'],
  ['RW', 'The MEA lists up to 30 days. Confirm any arrival formalities.'],
  ['VC', 'Up to one month for tourism or business. Bring proof of accommodation, funds and return travel and check passport validity.'],
  ['WS', 'For visits under 60 days, check Samoa’s visitor requirements and any permission issued at the border.'],
  ['SN', 'Up to 90 days according to the MEA.'],
  ['SC', 'A paid Seychelles Travel Authorisation is required before departure. The MEA lists stays of up to 90 days.'],
  ['TH', 'Up to 30 days for tourism under the rules effective 15 September 2026. Complete the Thailand Digital Arrival Card before arrival.', 'https://newdelhi.thaiembassy.org/en/page/visa'],
  ['TT', 'Up to 90 days according to the MEA. Confirm the rules for your purpose.'],
  ['UZ', 'Up to 30 days with a qualifying multiple-entry business or tourist visa in your current passport and proof of onward air travel.'],
  ['VU', 'India is on the visa-exempt list. The period depends on the permission granted at entry.', 'https://immigration.gov.vu/visa-exempted-countries/'],
];
const arrival = [
  ['AO', 'The MEA also lists a short-stay visa exemption. Confirm which route applies to your trip.'],
  ['AG', 'The MEA lists visa on arrival for travellers with a qualifying US or UK visa.'],
  ['AM', 'Requires a qualifying visa or residence permit. Check the approved issuers and the required format for residence cards before travelling.'],
  ['BH', 'Depends on a qualifying visa from the US, UK, UAE, Saudi Arabia or Schengen area, or US permanent residence. Check the visa class.'],
  ['BI'],
  ['CV', 'The MEA lists a 30-day tourist visa with EASE pre-registration and payment.'],
  ['KH', 'Tourist and business visas are available on arrival under the listed conditions. Prepare proof of accommodation, onward travel and funds.'],
  ['KM', 'The MEA lists accommodation, a return ticket and a fee among the requirements.'],
  ['DJ'],
  ['EG', 'Requires a qualifying US, UK, Schengen or GCC visa, with prior use of that visa. Confirm the exact rule for your itinerary.'],
  ['ER', 'The MEA lists qualifying groups of four or five. Confirm approval before booking.'],
  ['ET', 'Tourist visa on arrival at Addis Ababa Bole International Airport. Check passport validity and the fee.', 'https://www.evisa.gov.et/'],
  ['FJ', 'Fiji describes a visitor permit issued at the border for visa-exempt visitors. Check the exemption list and documents before departure.', 'https://www.immigration.gov.fj/visitors-permit'],
  ['GA'],
  ['GW', 'The MEA advises obtaining entry authorisation in advance through the host.'],
  ['ID', 'The MEA lists a single-entry 30-day option with one possible extension. Check the entry point and online alternative.'],
  ['JO'],
  ['KI'],
  ['LA'],
  ['MG', 'The MEA lists proof of accommodation, return travel and a fee. Check the current stay options with the destination authority.'],
  ['MV', 'Tourists receive a visa on arrival if they meet entry rules. Submit the IMUGA traveller declaration within 96 hours before arrival.', 'https://www.immigration.gov.mv/visa/tourist-visa'],
  ['MH'],
  ['MN'],
  ['MM', 'Tourist visa on arrival for eligible air arrivals through 29 August 2027. Confirm approved airports and entry documents.', 'https://myanmarbsb.org/_site/wp-content/uploads/2026/09/Visa-on-Arrival-for-Chinese-and-Indian-Nationals.pdf', '2027-08-29'],
  ['OM', 'The MEA lists eligibility based on qualifying visas. Confirm the current visa category and documents before flying.'],
  ['QA', 'Booking conditions can apply, including use of Discover Qatar. Check the approved hotel and arrival rules.'],
  ['CD'],
  ['RE', 'Conditional on a qualifying visit arranged by a licensed agency. Confirm before booking.'],
  ['LC', 'An airport application is possible in some circumstances. Confirm the correct route with the visa office before departure.', 'https://www.govt.lc/services/apply-for-saint-lucia-non-immigrant-visa'],
  ['SA', 'The MEA lists a qualifying, previously used US, UK or Schengen visa. Check the qualifying visa type and evidence requirements.'],
  ['SL'],
  ['SS', 'The MEA lists a one-month option for eligible travellers. Confirm approval and current requirements in advance.'],
  ['KN', 'The MEA lists an arrival visitor visa. Check whether electronic travel authorisation or pre-clearance applies.'],
  ['TJ'],
  ['TZ'],
  ['TL', 'A single-entry tourist visa may be issued for up to 30 days. Confirm authorised entry points and fees.'],
  ['TV'],
  ['ZW'],
  ['AE', 'Eligibility depends on qualifying visas or residence permits and passport validity. Travellers outside the arrival category can check the advance visitor visa route.', 'https://u.ae/en/information-and-services/visa-and-emirates-id/Visa-information/do-you-need-an-entry-permit-or-a-visa-to-enter-the-uae'],
];

const other = [
  ['LK', 'A no-fee tourist ETA for up to 30 days is available to Indian passport holders. Apply before arrival.', 'https://immigration.gov.lk/pages_e.php?id=60'],
];

free.push(...routes('AD AR MU SJ CL PE ME'));
arrival.push(...routes('LR PN'));
other.push(...routes('KE SC SO ZA'));
const electronic = routes('AM AZ CG DJ EG ET GE GN GQ IQ JP KG KH LA MA MM MR MW RU TJ TR TW TZ UG UZ VN SZ MZ NA SH TD SR');
const advance = routes('AT AU BD BE BG BN BO BR BZ CA CH CN CR CY CZ DE DK DZ EE ES FI FR GB GH GR HR HU IE IL IR IS IT KR LI LT LU LV MT MX NL NO NZ PL PT RO SE SG SI SK US AI AL AS AW AX BA BF BJ BL BQ BS BW CI CM CO CW FK FO GF GG GI GL GP GT GU GY HN IM JE KW KY LB LS MC MD MF MK ML MP MQ NC NE NG PA PF PG PM PR PY RS SB SX TC TK TM TN UY VE VG VI WF YT GM NR SM VA ZM TG EC BM');
// A supporting document can affect the route. This filter is not a decision on eligibility.
const conditional = [
  ...free.filter(([iso]) => ['BY','DO','KG','PH','UZ','AR','CL','PE','ME'].includes(iso)),
  ...arrival.filter(([iso]) => ['AG','AM','BH','EG','OM','SA','AE'].includes(iso)),
  ...routes('AL AS BA BS BZ CO CY GL GT MX PA RS VG')
];
const covered = new Set([...free,...arrival,...other,...electronic,...advance].map(([code])=>code));
const exceptions = Object.keys(notes).filter(c=>!covered.has(c)).map(c=>[c,...notes[c].slice(0,2)]);

export function visaEntryResources() {
  return '<section class="panel" aria-label="Indian passport entry options"><h2>Visitor entry requirements worldwide</h2>' +
    '<p>Check short-visit entry options and their conditions for ordinary Indian passports.</p>' +
    '<a class="button" href="/indian-passport-entry/">Search the Indian passport entry lists</a></section>';
}

const destinations = new Map(directory.map(item => [item.code, item.name]));
const nameFor = code => destinations.get(code);
const aliases = { AE: 'Dubai', CV: 'Cape Verde', MO: 'Macau', SZ: 'Swaziland' };
const indiaDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' });
const normalize = value => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
const rowsFor = (entries, query, date) => entries
  .filter(([code]) => !query || normalize([nameFor(code), code, aliases[code]].filter(Boolean).join(' ')).includes(query))
  .sort((a, b) => nameFor(a[0]).localeCompare(nameFor(b[0]), 'en'))
  .map(([code, note, url = ministry, expires]) => {
    const expired = expires && expires < date;
    return '<tr><th scope="row">' + e(nameFor(code)) + '</th><td>' +
      (expired ? 'This published entry window has ended. Request a new route check before travel.' : e(note || notes[code]?.[0] || fallback)) +
      '<br><a target="_blank" rel="noopener noreferrer" data-route-source href="'+e(url)+'">Official source</a> · <a href="/visa-guide/'+code.toLowerCase()+'/">Visa guide</a></td><td><a href="/travel-essentials/' + e(code.toLowerCase()) + '/">Trip checklist</a><br><a href="/enquire/?country=' + code + '&amp;purpose=Tourist%20%2F%20Visitor&amp;topic=fees">Enquire About Visa Fees</a></td></tr>';
  });

export function entryResults(query = '', route = '') {
  const date = indiaDate.format(new Date());
  if (Date.parse(date) - Date.parse(checked) > 90 * 86400000) {
    return '<p>These lists are due for a fresh source check. <a href="/enquire/">Request a route review</a> before making travel plans.</p>';
  }
  const term = normalize(query.trim());
  const groups = [['free', 'Visa-free entry and permits', free], ['arrival', 'Visa on arrival', arrival], ['other','Electronic travel authorisation (ETA)',other], ['evisa','eVisa',electronic], ['regular','Regular visa or advance permission',advance]];
  if (date > '2026-12-31') {
    groups[0][2] = free.filter(([code]) => code !== 'MY');
    groups[4][2] = [...advance, ...routes('MY')];
  }
  if (route === 'conditional') groups.push(['conditional','Entry with a qualifying visa or residence permit',conditional]);
  if (!route) groups.push(['review','Special cases and routes requiring confirmation',exceptions]);
  const warning = route === 'conditional' ? '<p role="note">These destinations may consider a visa or residence permit from another country. Check the issuer, document type, prior use, remaining validity and entry point with the authority. A listing alone does not confirm eligibility.</p>' : '';
  return warning + groups.filter(([key]) => !route || route === key).map(([key, heading, data]) => {
    const rows = rowsFor(data, term, date);
    return '<section class="panel entry-options" aria-labelledby="entry-' + key + '"><h2 id="entry-' + key + '">' + heading +
      '</h2>' + (rows.length ? '<div class="table-scroll"><table><thead><tr><th scope="col">Destination</th><th scope="col">Entry conditions</th>' +
      '<th scope="col">Preparation</th></tr></thead><tbody>' + rows.join('') + '</tbody></table></div>' :
      '<p>No destinations match this search.</p>') + '</section>';
  }).join('');
}

export function entryPage() {
  return '<h1>Worldwide visitor entry for Indian passports</h1>' +
    '<p>For short visits on an ordinary Indian passport. Some entries require advance registration, a permit, or an eligible third-country visa. Check transit, purpose and entry-point rules with the destination before booking.</p>' +
    '<p>Directory reviewed 8–14 December 2026. Routes can overlap. An option listed here may require another visa, prior approval or a specific crossing. All entry types also shows special cases where a standard visitor category cannot be confirmed. ' +
    'For arrival visas, check eligible entry points, registration deadlines and payment methods. Keep your stay address and onward travel details ready.</p>' +
    '<div class="row entry-filters"><label class="field">Search destination<input id="entry-search" type="search" autocomplete="off"></label>' +
    '<label class="field">Entry type<select id="entry-type"><option value="">All entry types</option>' +
    '<option value="free">Visa-free entry and permits</option><option value="arrival">Visa on arrival</option><option value="other">Electronic travel authorisation (ETA)</option><option value="evisa">eVisa</option><option value="regular">Regular visa or advance permission</option><option value="conditional">Conditional entry with another visa or residence permit</option></select></label></div>' +
    '<div id="entry-results" aria-live="polite">' + entryResults() + '</div>';
}
