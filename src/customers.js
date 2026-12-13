import { directory, escape as e } from './shared.js';
import { result } from './client.js';

const fields = 'id,full_name,email,phone,citizenship,residence,family_id,family_role';
const roles = { '': 'Select if grouped', primary: 'Primary applicant', spouse: 'Spouse', dependent: 'Dependent', other: 'Other' };
const input = (record, name, attrs = '') => '<input name="' + name + '" ' + attrs + ' value="' + e(record[name]) + '">';
const label = (text, html) => '<label class="field">' + text + html + '</label>';
const options = (choices, value) => Object.entries(choices).map(([id, text]) =>
  '<option value="' + e(id) + '"' + (id === (value || '') ? ' selected' : '') + '>' + e(text) + '</option>').join('');
const countries = { '': 'Select if known', ...Object.fromEntries(directory.map(({ code, name }) => [code, name])) };
const select = (name, choices, value) => '<select name="' + name + '">' + options(choices, value) + '</select>';
const missing = new Set(['42P01','PGRST205']);

export async function customersFor(db, search, offset) {
  const people = db.from('hub_customers').select(fields).order('full_name').order('id');
  if (search) people.or(['full_name','email','phone'].map(column => column + '.ilike."*' + search + '*"').join(','));
  const [records, families] = await Promise.all([
    people.range(offset, offset + 25), db.from('hub_families').select('id,label').order('label').order('id').limit(100),
  ]);
  if (records.error && missing.has(records.error.code)) return null;
  const error = records.error || families.error;
  if (error) throw new Error(error.message);
  return { records: records.data, families: families.data };
}

export async function applicantFor(db, caseId) {
  const link = await db.from('hub_case_applicants').select('customer_id').eq('case_id', caseId).maybeSingle();
  if (link.error && missing.has(link.error.code)) return undefined;
  if (link.error) throw new Error(link.error.message);
  if (!link.data) return null;
  return result(db.from('hub_customers').select('id,full_name,email,phone').eq('id', link.data.customer_id).maybeSingle());
}

function form(action, record, fieldsHtml, button) {
  return '<form class="stack" data-task-form="' + action + '">' +
    '<input type="hidden" name="id" value="' + e(record.id) + '">' + fieldsHtml +
    '<div><button type="submit" class="primary">' + button + '</button></div><p class="status" role="status"></p></form>';
}

function editCustomer(record, data) {
  const groups = { '': 'No family group', ...Object.fromEntries(data.families.map(f => [f.id, f.label])) };
  if (record.family_id && !groups[record.family_id]) groups[record.family_id] = 'Current family';
  return form('customer-save', record, label('Customer full name', input(record, 'full_name', 'required maxlength="150"')) +
    label('Email', input(record, 'email', 'type="email" maxlength="254"')) +
    label('Phone', input(record, 'phone', 'type="tel" maxlength="40"')) +
    label('Citizenship', select('citizenship', countries, record.citizenship)) +
    label('Residence', select('residence', countries, record.residence)) +
    label('Family group', select('family_id', groups, record.family_id)) +
    label('Family relationship', select('family_role', roles, record.family_role)), 'Save customer');
}

export function customerDirectory(data, search, workspaceLink) {
  if (!data) return '';
  return '<section class="panel" id="customer-directory"><h2>Customers and families</h2>' +
    '<form class="row" method="get" action="/workspace/" data-workspace-filter>' +
    label('Search customers', '<input name="customers" type="search" maxlength="120" value="' + e(search) + '">') +
    '<button type="submit">Search customers</button><a href="' + workspaceLink({ customers: '', page: '' }) + '">Clear customer search</a></form>' +
    '<details><summary>Add a family group</summary>' + form('family-create', {},
      label('Family name or reference', '<input name="title" maxlength="120" required>'), 'Save family') + '</details>' +
    '<details><summary>Add a customer</summary>' + editCustomer({}, data) + '</details>' +
    data.records.slice(0, 25).map(person => '<details><summary>' + e(person.full_name) +
      '</summary>' + editCustomer(person, data) + '</details>').join('') + '</section>';
}

export function applicantPanel(data, caseId) {
  if (data.applicant === undefined) return '';
  const person = data.applicant;
  const people = data.customers;
  const linked = person ? '<p>' + [person.full_name, person.email, person.phone].filter(Boolean).map(e).join(' · ') + '</p>' :
    '<p>No customer profile is linked.</p>';
  if (!people) return '<h3>Applicant profile</h3>' + linked;
  const choices = { '': 'Unlinked', ...Object.fromEntries(people.records.slice(0, 25).map(item => [item.id,
    [item.full_name, item.email, item.phone].filter(Boolean).join(' · ')])) };
  if (person && !choices[person.id]) choices[person.id] = person.full_name;
  return '<h3>Applicant profile</h3>' + linked +
    form('applicant-set', { id: caseId }, label('Linked customer', select('customer', choices, person?.id)),
      'Save applicant link') + '<p><a href="#customer-directory">Find an existing profile or add a customer</a></p>';
}

export function customerPayload(data) {
  return Object.fromEntries(['full_name','email','phone','citizenship','residence','family_id','family_role']
    .map(key => [key, data.get(key)?.trim() || null]));
}
