import { isForeignAdvisory } from './shared.js';
import { result, knowledgeFields } from './client.js';
import { directory, purposes, serviceDestination, escape as e, safeSource, moduleNames } from './shared.js';

import { loadStaffRecords, staffOperations, staffRecordPayload } from './staff-operations.js';
import { templatesPanel, workflowPayload } from './case-workflow.js';
import { quotePayload, receiptPayload } from './case-billing.js';
import { appointmentTimes, contactPayload } from './case-schedule.js';
import { uploadCaseFile, deleteCaseFile } from './case-files.js';
import { customersFor, customerDirectory, customerPayload } from './customers.js';
import { saveFee } from './fees.js';
import { loadServices, serviceCatalogue, servicePayload, loadCountryVisibility, loadServiceChecklists } from './services.js';
import { checklistPayload } from './case-checklist.js';
import { applicationPayload } from './applications.js';
import { caseForm, reminders, crmFilters, workspaceLink, loadCrm, enquirySearch, dashboard, caseWorkspace } from './crm.js';

const enquiryStatuses = { new: 'New', contacted: 'Contacted', converted: 'Converted', closed: 'Closed' };
const enquirySources = { phone: 'Phone', whatsapp: 'WhatsApp', email: 'Email', referral: 'Referral', walk_in: 'Walk-in', other: 'Other' };
const stages = { assessment: 'Assessment', documents: 'Documents', submitted: 'Submitted', decision: 'Decision', closed: 'Closed' };
const jobStatuses = { queued: 'Queued', researching: 'Researching', ready: 'Ready for review', closed: 'Closed' };
const options = (values, active) => Object.entries(values).map(([value, label]) =>
  '<option value="' + e(value) + '"' + (value === active ? ' selected' : '') + '>' + e(label) + '</option>').join('');
const destination = code => directory.find(item => item.code === code)?.name || code || 'Undecided';
const date = value => e(value?.slice(0, 10));
const subStatus = () => '<p class="status" role="status"></p>';
const startForm = task => '<form class="stack" data-task-form="' + task + '">';
const action = (name, value = '') => '<button class="primary" type="submit" name="decision" value="' + e(value) + '">' + e(name) + '</button>';
const hidden = (name, value) => '<input type="hidden" name="' + name + '" value="' + e(value) + '">';
const field = (label, html) => '<label class="field">' + label + html + '</label>';
const select = (name, values) => '<select name="' + name + '">' + values + '</select>';
const empty = (label, rows, card) => rows.length ? rows.map(card).join('') : '<p>' + label + '</p>';
const panel = (title, html) => '<section class="panel"><h2>' + title + '</h2>' + html + '</section>';

function memberOptions(team, active) {
  const available = Object.fromEntries(team.filter(member => member.role === 'staff' && member.active)
    .map(member => [member.user_id, member.display_name || 'Staff']));
  if (active && !available[active]) available[active] = 'Inactive or unavailable assignee';
  return options({ '': 'Unassigned', ...available }, active || '');
}

function crm(data, owner, controls) {
  const manual = owner && !data.crm.pendingMigration ? '<details><summary>Log an enquiry received elsewhere</summary>' +
    startForm('enquiry-create') + field('Customer name', '<input name="name" maxlength="150" required>') +
    field('Customer email', '<input name="email" maxlength="254" type="email" required>') +
    field('Lead source', select('source', options(enquirySources))) +
    field('Destination', select('country', '<option value="">Undecided</option>' + controls.countryOptions())) +
    field('Purpose', select('purpose', controls.purposeOptions('Tourist / Visitor'))) +
    field('Enquiry summary', '<textarea name="message" maxlength="3000"></textarea>') +
    '<label><input type="checkbox" name="consent" required> The customer agreed to be contacted about this enquiry.</label>' +
    '<div>' + action('Log enquiry') + '</div>' + subStatus() + '</form></details>' : '';
  const staffStatuses = { new: 'New', contacted: 'Contacted', closed: 'Closed' };
  const enquiries = empty('No matching enquiries.', data.enquiries, row => '<article class="panel"><h3>' + e(row.name) + '</h3>' +
    '<p class="private-info">Reference ' + e(row.enquiry_ref || row.id) + (row.contact_phone ? ' · ' + e(row.contact_phone) : '') + '</p>' +
    '<p class="private-info">' + e(row.email) + ' · ' + e(destination(row.country_code)) + ' · ' + e(row.purpose) +
    '</p><p class="private-info">' + e(row.message) + '</p><p>' + e(enquiryStatuses[row.status]) + ' · ' + e(enquirySources[row.source] || 'Website') + ' · ' + date(row.created_at) + '</p>' +
    (owner || (!data.crm.pendingMigration && row.status !== 'converted') ? startForm('enquiry-update') + hidden('id', row.id) +
      (row.status === 'converted' ? hidden('status', 'converted') :
        field('Enquiry status', select('status', options(staffStatuses, row.status)))) +
      (owner ? field('Contact phone', '<input type="tel" name="contact_phone" maxlength="40" value="' + e(row.contact_phone) + '">') +
        (row.status === 'converted' ? '' : field('Enquiry queue', select('queue_kind', options({active:'Active', test:'Test', fake:'Fake'}, row.queue_kind || 'active')))) : '') +
      (owner ? (row.status === 'converted' ? '<p>Change the assignment on the linked case.</p>' :
        field('Assigned staff member', select('assignee', memberOptions(data.team, row.assigned_to)))) : '') +
      '<div>' + action('Save enquiry') + '</div>' + subStatus() + '</form>' : '') +
    (owner && (!row.queue_kind || row.queue_kind === 'active') && !['converted', 'closed'].includes(row.status) ? startForm('case-open') + hidden('id', row.id) +
      '<div>' + action('Open visa case') + '</div>' + subStatus() + '</form>' : '') + '</article>');
  const cases = empty('No visa cases yet.', data.cases, row => {
    const lead = data.crm.caseLeads.find(item => item.id === row.enquiry_id);
    return '<article class="panel"><h3>' + e(lead?.name || 'Case ' + row.id.slice(0, 8)) + '</h3><p>' +
      e(destination(lead?.country_code)) + ' · ' + date(row.created_at) + '</p><p><a href="' +
      workspaceLink({ case: row.id }) + '#case-workspace">Open case workspace</a></p>' +
      startForm('case-update') + hidden('id', row.id) +
      field('Case stage', select('stage', options(stages, row.stage))) + (owner ?
        field('Assigned staff member', select('assignee', memberOptions(data.team, row.assigned_to))) : '') +
      '<div>' + action('Save case') + '</div>' + subStatus() + '</form></article>';
  });
  return caseWorkspace({ ...data.crm, team: data.team, customers: data.customers, owner }, data.filters, stages, destination) +
    dashboard(data.crm, data.filters) +
    panel('CRM enquiries', manual + enquirySearch(data.filters, enquiryStatuses, owner) + enquiries) + panel('Visa cases', cases);
}

function team(data) {
  return panel('Team invitations', '<p>Share the link privately with the invited staff member. It expires after seven days, and acceptance requires the same verified email.</p>' +
    startForm('invite-create') +
    field('Staff email', '<input name="email" type="email" maxlength="254" required>') +
    field('Full name', '<input name="name" maxlength="150" required>') +
    field('Designation', '<input name="designation" maxlength="150">') +
    field('Role', select('role', options({ staff: 'Staff', researcher: 'Researcher' }))) +
    '<div>' + action('Create invitation') + '</div>' + subStatus() + '</form>' +
    empty('No staff invitations yet.', data.invitations, row => {
      const expired = ['pending', 'sent'].includes(row.status) && Date.parse(row.expires_at) <= Date.now();
      const link = new URL('/account/', location.origin);
      link.searchParams.set('invite', row.id);
      return '<article class="panel"><h3>' + e(row.display_name) + '</h3><p class="private-info">' + e(row.email) +
        ' · ' + e(row.role) + ' · ' + e(expired ? 'expired' : row.status) + ' · Expires ' + date(row.expires_at) + '</p>' +
        (['pending', 'sent'].includes(row.status) && !expired
          ? '<div class="row"><input readonly aria-label="Staff invitation link" value="' + e(link.href) + '"><button type="button" data-copy>Copy link</button></div>' : '') +
        (row.status !== 'revoked' && !expired ? startForm('invite-revoke') + hidden('id', row.id) +
          '<div>' + action(row.status === 'accepted' ? 'Revoke team access' : 'Revoke invitation') + '</div>' +
          subStatus() + '</form>' : '') + '</article>';
    }));
}

const reviewStatuses = { review: 'Awaiting review', published: 'Published', rejected: 'Rejected', draft: 'Draft' };
const indiaDay = new Intl.DateTimeFormat('sv-SE', { timeZone:'Asia/Kolkata' });
const daysSince = value => (Date.parse(indiaDay.format(new Date())) - Date.parse(value)) / 86400000;

function reviewFilters() {
  const params = new URLSearchParams(location.search);
  const choose = (name, allowed) => allowed.includes(params.get(name)) ? params.get(name) : '';
  return {
    country_code: choose('reviewCountry', directory.map(item => item.code)),
    purpose: choose('reviewPurpose', purposes), module: choose('reviewModule', Object.keys(moduleNames)),
    status: choose('reviewStatus', Object.keys(reviewStatuses)),
    page: Math.max(1, Math.min(100000, parseInt(params.get('reviewPage'), 10) || 1)),
  };
}

function reviewControls(data, controls) {
  const {country_code, purpose, module, status, page} = data.reviewFilters;
  const pageLink = n => workspaceLink({reviewPage:n}) + '#review';
  return '<form class="row" data-workspace-filter="review">' +
    field('Review destination', select('reviewCountry', '<option value="">All destinations</option>' + controls.countryOptions(country_code))) +
    field('Review purpose', select('reviewPurpose', '<option value="">All purposes</option>' + controls.purposeOptions(purpose))) +
    field('Review module', select('reviewModule', options({'':'Both modules', ...moduleNames}, module))) +
    field('Review status', select('reviewStatus', options({'':'All statuses', ...reviewStatuses}, status))) +
    '<button type="submit">Filter guidance</button></form>' +
    '<nav aria-label="Guidance results"><a href="/workspace/?reviewCountry=CA&amp;reviewStatus=review#review">Canada queue</a>' +
    '<a href="/workspace/?reviewCountry=US&amp;reviewStatus=review#review">US queue</a>' +
    (page > 1 ? '<a href="' + pageLink(page-1) + '">Previous guidance</a>' : '') + '<span>Page ' + page + '</span>' +
    (data.moreGuidance ? '<a href="' + pageLink(page+1) + '">Next guidance</a>' : '') + '</nav>';
}

function research(data, owner, controls) {
  const selection = field('Destination', select('country', controls.countryOptions())) +
    field('Purpose', select('purpose', controls.purposeOptions('Tourist / Visitor'))) +
    field('Module', select('module', options(moduleNames)));
  const jobs = startForm('job-create') + selection + '<div>' + action('Queue research') + '</div>' + subStatus() + '</form>' +
    empty('No research jobs yet.', data.jobs, row => {
      const prompt = ['Research ' + moduleNames[row.module] + ' for ordinary Indian passport holders.',
        'Destination: ' + destination(row.country_code) + '. Travel purpose: ' + row.purpose + '.',
        'Use only primary immigration, embassy, airport, airline or government sources appropriate to the claim.',
        'Provide the exact source URLs, the source check date, what is confirmed and any limitations or unresolved questions.',
        'Avoid assuming fees, processing times, eligibility or entry permission where the official source does not support it.',
        'Treat your output as a draft for human review.'].join(' ');
      return '<article class="panel"><h3>' + e(destination(row.country_code)) + ' · ' + e(row.purpose) + '</h3><p>' +
        e(moduleNames[row.module]) + ' · ' + date(row.created_at) + '</p><div class="row"><input readonly aria-label="AI research brief" value="' +
        e(prompt) + '"><button type="button" data-copy>Copy AI research brief</button></div>' +
        startForm('job-update') + hidden('id', row.id) + field('Research status', select('status', options(jobStatuses, row.status))) +
        '<div>' + action('Update research job') + '</div>' + subStatus() + '</form></article>';
    });
  const draft = '<p>Check the source yourself. Include who the guidance applies to and which circumstances need separate verification.</p>' +
    startForm('draft') + selection + field('Title', '<input name="title" maxlength="160" required>') +
    field('Guidance', '<textarea name="content" maxlength="8000" required></textarea>') +
    field('Official source URL', '<input name="source" type="url" maxlength="2048" required placeholder="https://">') +
    field('Source checked on', '<input name="checked" type="date" required>') +
    '<div>' + action('Submit for human review') + '</div>' + subStatus() + '</form>';
  const review = empty('No guidance submitted yet.', data.knowledge, row => {
    const source = safeSource(row.source_url);
    const age = daysSince(row.checked_on);
    const eligible = source && !isForeignAdvisory(source) && age >= 0 && age <= 30;
    const expired = row.status === 'published' && (age > 90 || !row.verified_at || Date.parse(row.verified_at) < Date.now() - 90*864e5);
    const context = isForeignAdvisory(source)
      ? '<p>Internal research only. This advisory addresses another nationality and cannot be published.</p>'
      : source && /(^|\.)mea\.gov\.in$/.test(new URL(source).hostname)
        ? '<p>Indian ministry listing. Confirm any destination-specific conditions with the destination authority.</p>' : '';
    return '<article class="panel"><h3>' + e(row.title) + '</h3><p>' +
      e(destination(row.country_code)) + ' · ' + e(row.purpose) + ' · ' + e(moduleNames[row.module]) + ' · ' + e(row.status) +
      '</p><p class="prose">' + e(row.content) + '</p><p>Source checked ' + date(row.checked_on) + ' · ' +
      (source ? '<a href="' + e(source) + '" target="_blank" rel="noreferrer">Open cited source</a>' : 'Source link unavailable') + '</p>' +
      context + (expired ? '<p>Outside the public display window. Check the source and submit a fresh draft.</p>' : '') +
      (row.status === 'review' && !eligible ? '<p>Recheck the source and submit a new dated draft before approval.</p>' : '') +
      ((owner && (row.status === 'review' || row.status === 'published')) ? startForm('review') + hidden('id', row.id) +
        '<p>Open the source and check it supports the guidance before approving.</p><div class="row">' +
        (row.status === 'review' ? (eligible ? action('Approve guidance', 'publish') : '') + action('Reject', 'reject') : action('Withdraw guidance', 'reject')) + '</div>' + subStatus() + '</form>' : '') + '</article>';
  });
  const bulk = startForm('research-import') + field('Research snapshot (JSON)', '<input type="file" name="snapshot" accept="application/json,.json" required>') + '<div>' + action('Import for review') + '</div>' + subStatus() + '</form>';
  return panel('Bulk research import', bulk) + panel('Research queue', jobs) + panel('Submit sourced guidance', draft) +
    '<section id="review" class="panel"><h2>Guidance review</h2>' +
    (owner ? '<div id="screened-review"><button type="button">Review source-screened drafts</button><p role="status"></p><div></div></div>' : '') +
    reviewControls(data, controls) + review + '</section>';
}

function releasePanel(report) {
  if (!report?.gaps) return '<p>Catalogue totals unavailable. Check the release controls migration.</p>';
  return '<section class="panel"><h2>Publication readiness</h2><p><a href="/workspace/?checklists=1">Review missing checklists together</a></p>' +
    '<p>Across ' + e(report.total) + ' visible services · ' + e(report.current) + ' current checklists · ' +
    e(report.missing) + ' missing · ' + e(report.overdue) + ' overdue</p>' +
    '<p><a href="/workspace/?reviewStatus=review#review">' + e(report.pending) +
    ' guidance records awaiting review</a> · ' + e(report.recheck) + ' need a new source check.</p>' +
    (report.gaps.length ? '<details><summary>Find missing or overdue checklists</summary><ul>' +
      report.gaps.map(gap => '<li><a href="/workspace/?serviceCountry=' + encodeURIComponent(gap.code) +
        '#catalogue">' + e(gap.code) + ' · ' + e(gap.title) + '</a> · ' + e(gap.status) + '</li>').join('') +
      '</ul></details>' : '') + '</section>';
}

export function workspace(role, data, controls) {
  if (role === 'visitor') return '<h1>Team workspace</h1><p>Sign in with your authorised team email.</p><p>This account has no team access. Only the Super Admin can invite members.</p><button data-signout>Sign out</button>';
  let body = '<h1>Team workspace</h1><p>' + e({ super_admin: 'Super Admin', staff: 'Staff', researcher: 'Researcher' }[role]) +
    '</p><p id="workspace-status" class="status" role="status"></p>';
  if (data.error) return body + '<p role="alert">' + e(data.error) + '</p>';
  if (!data.ready) return body + '<p>Loading workspace…</p>';
  const owner = role === 'super_admin';
  body += '<nav class="workspace-nav" aria-label="Workspace sections">' +
    (owner || role === 'staff' ? '<a href="#cases">Cases &amp; enquiries</a>' : '') +
    (owner || role === 'researcher' ? '<a href="#research">Research</a><a href="#review">Guidance review</a>' : '') +
    (owner ? '<a href="#customers">Customers</a><a href="#catalogue">Services</a><a href="#team">Team</a><a href="#signins" data-logins="0">Sign-ins</a>' : '') + '</nav>';
  if (owner) body += '<section id="signins" class="panel" hidden><h2>Account sign-ins</h2><p>All times are in India time. History includes retained and new sessions, with each account’s current role. Signing in does not imply a user is still online.</p><button type="button" data-logins="0">Latest per account</button> <button type="button" data-logins="0" data-history>Full sign-in history</button><p id="signin-mode">Latest per account</p><div id="signin-list" aria-live="polite"></div></section>' + releasePanel(data.report);
  if (owner || role === 'staff') body += '<div id="cases">' + crm(data, owner, controls) + '</div>';
  if (owner || role === 'researcher') body += '<div id="research">' + research(data, owner, controls) + '</div>';
  if (owner) body += templatesPanel(data.crm?.workflow, caseForm)
    + '<div id="customers">' + customerDirectory(data.customers, data.filters.customers, workspaceLink) + '</div>'
    + '<div id="catalogue">' + serviceCatalogue(data.services, controls, data.countryVisibility, data.checklistVersions, data.filters.serviceCountry) + '</div>'
    + '<div id="team">' + team(data) + staffOperations(data.staffRecords, data.team, caseForm) + '</div>';
  const n = data.page;
  if (n > 1 || data.more) body += '<nav aria-label="Workspace pages">' + (n > 1 ? '<a class="button" href="' + workspaceLink({ page: n - 1 }) + '">Previous page</a>' : '') + '<span>Page ' + n + '</span>' + (data.more ? '<a class="button" href="' + workspaceLink({ page: n + 1 }) + '">Next page</a>' : '') + '</nav>';
  return body;
}

async function load(db, role, viewer) {
  const filters = crmFilters();
  const country = new URL(location.href).searchParams.get('serviceCountry');
  filters.serviceCountry = directory.some(item => item.code === country) ? country : '';
  const page = Math.max(1, Math.min(100000, parseInt(new URL(location.href).searchParams.get('page'), 10) || 1));
  const offset = (page - 1) * 25;
  const queries = {};
  const review = reviewFilters();
  const tail = (table, fields = '*', order = 'created_at') => db.from(table).select(fields).order(order, { ascending: false }).order('id').range(offset, offset + 25);
  if (role === 'super_admin' || role === 'staff') {
    queries.enquiries = tail('enquiries').eq('queue_kind', role === 'super_admin' ? filters.bin : 'active');
    queries.cases = tail('visa_cases');
    if (role === 'staff') {
      queries.enquiries.eq('assigned_to', viewer);
      queries.cases.eq('assigned_to', viewer);
    }
    if (Object.hasOwn(enquiryStatuses, filters.status)) queries.enquiries.eq('status', filters.status);
    if (filters.search) {
      const pattern = '"*' + filters.search + '*"';
      const terms = ['name', 'email', 'purpose', 'enquiry_ref'].map(column => column + '.ilike.' + pattern);
      const digits = filters.search.replace(/\D/g, '');
      if (digits.length >= 4 && /^[+0-9. -]+$/.test(filters.search)) terms.push('phone_digits.like.*' + digits + '*');
      queries.enquiries.or(terms.join(','));
    }
  }
  if (role === 'super_admin' || role === 'researcher') {
    queries.jobs = tail('research_jobs');
    const start = (review.page - 1) * 25;
    queries.knowledge = db.from('knowledge').select(knowledgeFields)
      .eq('nationality','IN').not('source_url','ilike','https://travel.gc.ca/%').not('source_url','ilike','https://www.gov.uk/foreign-travel-advice%')
      .order('checked_on', { ascending: false }).order('country_code').order('id').range(start, start + 25);
    for (const key of ['country_code','purpose','status','module']) if (review[key]) queries.knowledge.eq(key,review[key]);
  }
  if (role === 'super_admin') {
    queries.team = db.from('team_members').select('user_id,role,active,display_name').order('display_name').limit(100);
    queries.invitations = tail('staff_invitations');
  }
  const entries = await Promise.all(Object.entries(queries).map(async ([name, query]) => [name, await result(query)]));
  const [services, customers, staffRecords, countryVisibility, summary] = role === 'super_admin' ? await Promise.all([
    loadServices(db, true, offset, 25, filters.serviceCountry), customersFor(db, filters.customers, offset), loadStaffRecords(db, page), loadCountryVisibility(db, true), db.rpc('hub_release_summary'),
  ]) : [];
  const more = staffRecords?.length > 25 || services?.length > 25 || customers?.records.length > 25 || entries.some(([key, rows]) => key !== 'team' && key !== 'knowledge' && rows.length > 25);
  const data = Object.fromEntries(entries.map(([key, rows]) => [key, key === 'team' ? rows : rows.slice(0, 25)]));
  if (data.cases) data.crm = await loadCrm(db, filters, data.cases, viewer, role === 'super_admin');
  const currentServices = services?.slice(0, 25);
  const checklistVersions = countryVisibility ? await loadServiceChecklists(db, currentServices?.map(row => row.id) || []) : [];
  const moreGuidance = entries.some(([key,rows]) => key === 'knowledge' && rows.length > 25);
  return { ready: true, report: summary?.data, page, more, reviewFilters: review, moreGuidance, filters, services: currentServices, countryVisibility, checklistVersions, customers, staffRecords, ...data };
}

async function updateRow(db, table, fields, id) {
  await result(db.from(table).update(fields).eq('id', id).select('id').single());
}

async function submit(db, task, data) {
  const id = data.get('id');
  const context = { country_code: data.get('country'), purpose: data.get('purpose'), module: data.get('module') };
  switch (task) {
    case 'research-import': {
      const file = data.get('snapshot');
      if (!file || file.size > 1500000) throw new Error('Choose a JSON snapshot below 1.5 MB.');
      const batch = JSON.parse(await file.text());
      return result(db.rpc('hub_import_research', { batch }));
    }
    case 'invite-create':
      return result(db.rpc('hub_create_invitation', { p_email: data.get('email'), p_name: data.get('name'),
        p_role: data.get('role'), p_designation: data.get('designation') }));
    case 'invite-revoke':
      return result(db.rpc('hub_revoke_invitation', { p_id: id }));
    case 'enquiry-create':
      return result(db.rpc('hub_log_enquiry', { p_name: data.get('name'), p_email: data.get('email').trim(),
        p_country: data.get('country'), p_purpose: data.get('purpose'), p_message: data.get('message'),
        p_source: data.get('source'), p_consent: data.has('consent') }));
    case 'enquiry-update': {
      const fields = { status: data.get('status') };
      if (data.has('queue_kind')) fields.queue_kind = data.get('queue_kind');
      if (data.has('contact_phone')) fields.contact_phone = data.get('contact_phone').trim() || null;
      if (data.has('assignee')) fields.assigned_to = data.get('assignee') || null;
      return updateRow(db, 'enquiries', fields, id);
    }
    case 'hr-create':
      return result(db.from('hub_staff_records').insert(staffRecordPayload(data)));
    case 'hr-status':
      return updateRow(db, 'hub_staff_records', { status: data.get('status') }, id);
    case 'workflow-create':
      return result(db.from('hub_workflow_templates').insert(workflowPayload(data)));
    case 'workflow-archive':
      return updateRow(db, 'hub_workflow_templates', { active: data.get('active') === 'true' }, id);
    case 'workflow-apply':
      return result(db.rpc('hub_apply_case_workflow', { p_case: data.get('case'), p_template: data.get('template') }));
    case 'workflow-step':
      return updateRow(db, 'hub_case_workflow_steps', { status: data.get('status') }, id);
    case 'quote-create':
      return result(db.from('hub_case_quotes').insert(quotePayload(data)));
    case 'invoice-create':
      if (!data.has('accepted')) throw new Error('Record customer approval before creating the invoice.');
      return result(db.rpc('hub_issue_case_invoice', { p_quote: id }));
    case 'receipt-create':
      return result(db.rpc('hub_record_case_receipt', receiptPayload(data)));
    case 'appointment-create':
      return result(db.from('hub_case_appointments').insert({ case_id: data.get('case'), kind: data.get('kind'),
        source: data.get('source'), ...appointmentTimes(data) }));
    case 'appointment-update':
      return updateRow(db, 'hub_case_appointments', { ...appointmentTimes(data), state: data.get('state') }, id);
    case 'contact-log':
      return result(db.from('hub_case_contact_log').insert(contactPayload(data)));
    case 'file-upload':
      return uploadCaseFile(db, data);
    case 'file-delete':
      return deleteCaseFile(db, data);
    case 'family-create':
      return result(db.from('hub_families').insert({ label: data.get('title').trim() }));
    case 'customer-save': {
      const fields = customerPayload(data);
      if (id) return updateRow(db, 'hub_customers', fields, id);
      return result(db.from('hub_customers').insert(fields));
    }
    case 'applicant-set':
      return result(db.rpc('hub_link_applicant', { p_case: id, p_customer: data.get('customer') || null }));
    case 'service-country-visibility':
      if (data.get('visibility') === 'show' && !serviceDestination(data.get('country'))) throw new Error('Select a destination.');
      return result(db.from('hub_country_visibility').upsert({ country_code: data.get('country'), visible: data.get('visibility') === 'show' }));
    case 'service-checklist-save': {
      const source = safeSource(data.get('source_url'));
      if (!source) throw new Error('Use the HTTPS address of the official source.');
      return result(db.rpc('hub_save_service_checklist', { p_service: data.get('service'), p_draft: id || null,
        p_items: data.get('items').split(/\r?\n/).map(item => item.trim()).filter(Boolean), p_source: source }));
    }
    case 'service-checklist-state':
      return result(db.rpc('hub_set_service_checklist', { p_version: id, p_publish: data.get('action') === 'publish' }));
    case 'link-client':
      return result(db.rpc('hub_link_verified_client', { p_case: data.get('case'), p_confirmed: data.has('confirmed') }));
    case 'case-checklist-pin':
      return result(db.rpc('hub_pin_case_checklist', { p_case: data.get('case'), p_version: data.get('version') }));
    case 'fee-save': return saveFee(db, data);
    case 'service-save': {
      const fields = servicePayload(data);
      if (id) return updateRow(db, 'hub_services', fields, id);
      return result(db.from('hub_services').insert(fields));
    }
    case 'checklist-create':
      return result(db.from('hub_document_checklist').insert(checklistPayload(data)));
    case 'checklist-update':
      return updateRow(db, 'hub_document_checklist', { status: data.get('status') }, id);
    case 'application-save':
      return result(db.rpc('hub_save_application', applicationPayload(data)));
    case 'reminder-read':
      return result(db.rpc('hub_read_reminder', { p_task: id }));
    case 'task-create':
      return result(db.from('hub_case_tasks').insert({ case_id: data.get('case'), title: data.get('title').trim(), due_on: data.get('due') }));
    case 'task-complete':
      return updateRow(db, 'hub_case_tasks', { completed_at: new Date().toISOString() }, id);
    case 'note-create':
      return result(db.from('hub_case_notes').insert({ case_id: data.get('case'), body: data.get('body').trim() }));
    case 'case-open':
      return result(db.rpc('hub_open_case', { p_enquiry: id }));
    case 'case-update': {
      const fields = { stage: data.get('stage') };
      if (data.has('assignee')) fields.assigned_to = data.get('assignee') || null;
      return updateRow(db, 'visa_cases', fields, id);
    }
    case 'job-create':
      return result(db.from('research_jobs').insert(context));
    case 'job-update':
      return updateRow(db, 'research_jobs', { status: data.get('status') }, id);
    case 'draft': {
      const source = safeSource(data.get('source'));
      if (!source) throw new Error('Use the HTTPS address of the official source.');
      return result(db.from('knowledge').insert({ ...context, title: data.get('title').trim(),
        content: data.get('content').trim(), source_url: source, status: 'review', checked_on: data.get('checked') }));
    }
    case 'review':
      return result(db.rpc('hub_review_knowledge', { p_id: id, p_publish: data.get('decision') === 'publish' }));
    default:
      throw new Error('This action is unavailable.');
  }
}

export const handleWorkspace = { load, submit, reminders };
