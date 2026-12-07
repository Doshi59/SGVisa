import { directory, escape as e } from './shared.js';

const serviceFields = 'id,title,country_code,purpose,included,excluded,currency,consulting_fee,government_fee_note,third_party_fee_note,active,public_visible';
const noCatalogue = new Set(['42P01', 'PGRST205']);
const input = (row, name, attrs) => '<input name="' + name + '" ' + attrs + ' value="' + e(row[name]) + '">';
const area = (row, name, max, required = false) => '<textarea name="' + name + '" maxlength="' + max + '"' +
  (required ? ' required' : '') + '>' + e(row[name]) + '</textarea>';
const label = (text, html) => '<label class="field">' + text + html + '</label>';
const checked = (row, name, text) => '<label><input type="checkbox" name="' + name + '"' +
  (row[name] ? ' checked' : '') + '> ' + text + '</label>';

export async function loadServices(db, forOwner = false, offset = 0) {
  if (!db) return null;
  const query = db.from('hub_services').select(serviceFields).order('title').order('id');
  if (!forOwner) query.eq('active', true).eq('public_visible', true);
  const { data, error } = await query.range(offset, offset + 25);
  if (error && noCatalogue.has(error.code)) return null;
  if (error) throw new Error(error.message);
  return data;
}

export function serviceCards(rows) {
  if (!rows.length) return '<p>Contact Shiksha Guide to check which services are available for your trip.</p>';
  return '<div class="grid">' + rows.map(row => {
    const country = directory.find(item => item.code === row.country_code)?.name;
    const fee = row.consulting_fee === null || row.consulting_fee === undefined ? 'Ask for a quotation' :
      new Intl.NumberFormat('en-IN', { style: 'currency', currency: row.currency }).format(Number(row.consulting_fee));
    return '<article class="tile"><h2>' + e(row.title) + '</h2>' +
      ([country, row.purpose].some(Boolean) ? '<p>' + [country, row.purpose].filter(Boolean).map(e).join(' · ') + '</p>' : '') +
      '<p class="prose">' + e(row.included) + '</p>' +
      (row.excluded ? '<p class="prose"><strong>Exclusions</strong> ' + e(row.excluded) + '</p>' : '') +
      '<dl><dt>Consulting fee</dt><dd>' + e(fee) + '</dd>' +
      '<dt>Government fees</dt><dd>' + e(row.government_fee_note || 'Confirm separately') + '</dd>' +
      '<dt>Third-party charges</dt><dd>' + e(row.third_party_fee_note || 'Confirm separately') + '</dd></dl></article>';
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
    '<div class="row">' +
    label('Currency (three-letter code)', input({ currency: 'INR', ...row }, 'currency', 'required maxlength="3" pattern="[A-Za-z]{3}"')) +
    label('Consulting fee', input(row, 'consulting_fee', 'type="number" min="0" max="9999999999.99" step="0.01"')) + '</div>' +
    label('Government fees', area(row, 'government_fee_note', 500)) +
    label('Third-party charges', area(row, 'third_party_fee_note', 500)) +
    checked(row, 'active', 'Service is active') + checked(row, 'public_visible', 'Show service on the public website') +
    '<div><button class="primary" type="submit">Save service</button></div><p class="status" role="status"></p></form>';
}

export function serviceCatalogue(rows, controls) {
  if (!rows) return '';
  return '<section class="panel"><h2>Service catalogue</h2><p>List only the services Shiksha Guide is authorised to offer.</p>' +
    '<details><summary>Add a service</summary>' + serviceForm({}, controls) + '</details>' +
    rows.map(row => '<details><summary>' + e(row.title) + ' · ' +
      (row.public_visible ? 'Public' : row.active ? 'Internal' : 'Inactive') + '</summary>' + serviceForm(row, controls) + '</details>').join('') +
    '</section>';
}

export function servicePayload(data) {
  const values = Object.fromEntries(['title', 'country_code', 'purpose', 'included', 'excluded', 'government_fee_note', 'third_party_fee_note']
    .map(key => [key, data.get(key)?.trim() || null]));
  const active = data.has('active');
  const visible = data.has('public_visible');
  if (visible && !active) throw new Error('Activate this service before showing it publicly.');
  return { ...values, currency: data.get('currency').toUpperCase(), consulting_fee: data.get('consulting_fee') || null,
    active, public_visible: visible };
}
