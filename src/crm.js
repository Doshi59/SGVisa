import {exportTools} from './document-export.js';
import { result } from './client.js';
import { escape as e } from './shared.js';
import { caseWorkflow, loadWorkflow } from './case-workflow.js';
import { billingPanel, loadBilling } from './case-billing.js';
import { loadSchedule, schedulePanel } from './case-schedule.js';
import { caseFiles, loadCaseFiles } from './case-files.js';
import { applicantFor, applicantPanel } from './customers.js';
import { documentChecklist } from './case-checklist.js';
import { applicationFields } from './applications.js';
import { checklistDetails, loadServiceChecklists } from './services.js';

const missingSchema = new Set(['42P01', 'PGRST205']);
const actor = (id, data) => id === data.viewer ? 'You' :
  data.team?.find(member => member.user_id === id)?.display_name || (id ? 'Team member' : 'System');
const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', dateStyle: 'short' });
const time = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' });
const indiaDate = value => {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(value);
  return ['year', 'month', 'day'].map(part => parts.find(item => item.type === part).value).join('-');
};
const dateLabel = value => time.format(new Date(value));
const calendarDay = value => day.format(new Date(value + 'T00:00:00+05:30'));
const periods = {
  daily: 'Daily', weekly: 'Weekly', monthly: 'Monthly',
  quarterly: 'Quarterly', halfyear: 'Half-yearly', annual: 'Annual', custom: 'Custom dates'
};
const validDay = value => /^\d{4}-\d{2}-\d{2}$/.test(value || '') &&
  !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
const uuidPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export function crmFilters() {
  const params = new URL(location.href).searchParams;
  const search = (params.get('search') || '').replace(/[^\p{L}\p{N}\p{M}@.+ -]/gu, ' ').trim().slice(0, 120);
  const customers = (params.get('customers') || '').replace(/[^\p{L}\p{N}\p{M}@.+ -]/gu, ' ').trim().slice(0, 120);
  const status = params.get('status') || '';
  const caseId = params.get('case') || '';
  const period = Object.hasOwn(periods, params.get('period')) ? params.get('period') : 'monthly';
  const bin = ['test','fake'].includes(params.get('bin')) ? params.get('bin') : 'active';
  return { search, customers, status, bin, caseId: uuidPattern.test(caseId) ? caseId : '', period,
    from: params.get('from') || '', to: params.get('to') || '' };
}

export function workspaceLink(changes) {
  const url = new URL(location.href);
  for (const [key, value] of Object.entries(changes)) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  return e(url.pathname + url.search);
}

function range(filters) {
  const today = indiaDate(new Date());
  const start = new Date(today + 'T00:00:00Z');
  const end = new Date(start);
  const shiftDay = (date, days) => date.setUTCDate(date.getUTCDate() + days);
  switch (filters.period) {
    case 'daily':
      shiftDay(end, 1);
      break;
    case 'weekly': {
      const sinceMonday = (start.getUTCDay() + 6) % 7;
      shiftDay(start, -sinceMonday);
      shiftDay(end, 7 - sinceMonday);
      break;
    }
    case 'monthly':
    case 'quarterly':
    case 'halfyear':
    case 'annual': {
      const span = { monthly: 1, quarterly: 3, halfyear: 6, annual: 12 }[filters.period];
      const firstMonth = Math.floor(start.getUTCMonth() / span) * span;
      start.setUTCMonth(firstMonth, 1);
      end.setUTCMonth(firstMonth + span, 1);
      break;
    }
    case 'custom':
      if (!validDay(filters.from) || !validDay(filters.to) || filters.from > filters.to) return null;
      start.setTime(Date.parse(filters.from));
      end.setTime(Date.parse(filters.to));
      shiftDay(end, 1);
      break;
  }
  return {
    from: start.toISOString().slice(0, 10) + 'T00:00:00+05:30',
    until: end.toISOString().slice(0, 10) + 'T00:00:00+05:30',
    today,
  };
}

async function caseChecklistVersions(db, row, lead) {
  const { data: pin, error } = await db.from('hub_case_checklist_versions')
    .select('hub_service_checklist_versions(id,version,items,source_url)').eq('case_id', row.id).maybeSingle();
  if (error && missingSchema.has(error.code)) return null;
  if (error) throw new Error(error.message);
  if (pin?.hub_service_checklist_versions) return { current: pin.hub_service_checklist_versions };
  if (!lead?.country_code) return null;
  const services = await result(db.from('hub_services').select('id,title').eq('country_code', lead.country_code)
    .eq('purpose', lead.purpose || '').eq('active', true));
  const versions = await loadServiceChecklists(db, services.map(service => service.id), true);
  return { versions: versions.map(version => ({ ...version, title: services.find(service => service.id === version.service_id)?.title })) };
}

function caseChecklistPanel(data, caseId, heading) {
  if (data?.current) return '<h3>Case checklist · Version ' + data.current.version + '</h3>' + checklistDetails(data.current, true) + exportTools(heading+' · Version '+data.current.version,data.current.items,data.current.source_url,true);
  if (!data?.versions?.length) return '';
  return '<h3>Attach a reviewed document checklist</h3>' + caseForm('case-checklist-pin', caseId,
    '<label class="field">Published checklist<select name="version" required><option value="">Choose the service and version</option>' + data.versions.map(version =>
      '<option value="' + e(version.id) + '">' + e(version.title) + ' · Version ' + version.version + '</option>').join('') +
    '</select></label>', 'Attach this version');
}

export async function reminders(db) {
  try {
    const inbox = await result(db.rpc('hub_followup_inbox'));
    if (!Array.isArray(inbox?.items)) throw new Error('Reminder data unavailable');
    if (!inbox.total) return '<p>No unread reminders due today or earlier.</p>';
    return '<p><strong>' + e(inbox.total) + ' unread</strong> · India time. Marking a reminder read leaves the task open. Unfinished tasks return tomorrow.</p>' +
      (inbox.total > inbox.items.length ? '<p>Showing the earliest 20. Mark reminders read to see the next ones.</p>' : '') +
      '<ul class="crm-list">' + inbox.items.map(t => '<li><strong>' + (t.overdue ? 'Overdue' : 'Due today') +
        '</strong> · ' + e(calendarDay(t.due_on)) + ' · <a href="' + workspaceLink({case:t.case_id}) + '#case-workspace">' +
        e(t.title) + '</a>' + caseForm('reminder-read', t.case_id,
          '<input type="hidden" name="id" value="' + e(t.id) + '">','Mark read for today') + '</li>').join('') + '</ul>';
  } catch {
    return '<p role="alert">Reminders unavailable. Use the open follow-ups list.</p>';
  }
}

export async function loadCrm(db, filters, cases, viewer, owner) {
  let selected = null;
  if (filters.caseId) {
    const query = db.from('visa_cases').select('*').eq('id', filters.caseId);
    if (!owner) query.eq('assigned_to', viewer);
    selected = await result(query.maybeSingle());
  }
  const allCases = selected ? [...cases, selected] : cases;
  const ids = [...new Set(allCases.map(row => row.enquiry_id).filter(Boolean))];
  const caseLeads = ids.length ? await result(db.from('enquiries')
    .select('id,name,country_code,purpose,email,public_intake,consent,submitted_by').in('id', ids)) : [];
  const response = await db.from('hub_case_tasks').select('id', { count: 'exact', head: true }).is('completed_at', null);
  if (response.error && missingSchema.has(response.error.code)) {
    return { caseLeads, viewer, selected, pendingMigration: true };
  }
  if (response.error) throw new Error(response.error.message);
  const inbox = reminders(db);
  const queues = await result(db.from('hub_case_tasks').select('id,case_id,title,due_on')
    .is('completed_at', null).order('due_on').order('id').limit(20));
  const interval = range(filters);
  const details = selected ? Promise.all([
    result(db.from('hub_case_tasks').select('id,title,due_on,completed_at').eq('case_id', selected.id)
      .order('completed_at', { nullsFirst: true }).order('due_on').order('id').limit(30)),
    result(db.from('hub_case_notes').select('id,body,created_by,created_at').eq('case_id', selected.id)
      .order('created_at', { ascending: false }).order('id').limit(30)),
    result(db.from('hub_case_activity').select('id,action,from_stage,to_stage,actor_id,previous_staff,next_staff,created_at').eq('case_id', selected.id)
      .order('created_at', { ascending: false }).order('id').limit(30)),
  ]) : Promise.resolve([[], [], []]);
  const overview = owner && interval ? loadOverview(db, interval) : null;
  const reports = interval ? Promise.all([
    count(db, 'enquiries', 'created_at', interval, owner ? null : viewer, query => query.eq('queue_kind', 'active')),
    count(db, 'visa_cases', 'created_at', interval, owner ? null : viewer),
    count(db, 'hub_case_activity', 'created_at', interval, null, query => query.eq('action', 'stage')),
    count(db, 'hub_case_tasks', 'completed_at', interval),
  ]) : Promise.resolve(null);
  const applicationQuery = selected ? db.from('hub_application_details').select('*').eq('case_id', selected.id).maybeSingle() : null;
  const checklistQuery = selected ? db.from('hub_document_checklist').select('id,title,requirement,source_url,source_checked_on,source_version,status')
    .eq('case_id', selected.id).order('title').order('id').limit(100) : null;
  const applicant = selected ? applicantFor(db, selected.id) : undefined;
  const workflow = loadWorkflow(db, selected, owner);
  const billing = selected && owner ? loadBilling(db, selected.id) : null;
  const schedule = selected ? loadSchedule(db, selected.id) : null;
  const serviceChecklist = selected ? caseChecklistVersions(db, selected, caseLeads.find(lead => lead.id === selected.enquiry_id)) : null;
  const uploads = selected ? loadCaseFiles(db, selected.id).catch(() => null) : null;
  const [[tasks, notes, history], metrics, application, checklist, linkedApplicant, files, caseSchedule, caseBilling, caseWorkflowData, ownerReport, serviceChecklistData] =
    await Promise.all([details, reports, applicationQuery, checklistQuery, applicant, uploads, schedule, billing, workflow, overview, serviceChecklist]);
  if (checklist?.error && !missingSchema.has(checklist.error.code)) throw new Error(checklist.error.message);
  if (application?.error && !missingSchema.has(application.error.code)) throw new Error(application.error.message);
  return { inbox: await inbox, caseLeads, viewer, selected, queues, interval, tasks, notes, history, metrics, application, checklist, serviceChecklist: serviceChecklistData, applicant: linkedApplicant, files, schedule: caseSchedule, billing: caseBilling, workflow: caseWorkflowData, ownerReport, openTasks: response.count };
}

async function loadOverview(db, interval) {
  const {data,error} = await db.rpc('hub_owner_operations_report', { p_from: interval.from, p_until: interval.until });
  if (error && ['42883','PGRST202'].includes(error.code)) return null;
  if (error) throw new Error(error.message);
  return data && !Array.isArray(data) && data.cases ? data : null;
}

function ownerOverview(data) {
  if (!data) return '';
  const money = paise => new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(paise/100);
  const stages = { assessment:'Assessment',documents:'Documents',submitted:'Submitted',decision:'Decision',closed:'Closed' };
  const current = Object.entries(stages).map(([code,label]) => [label,data.cases[code] || 0]);
  const metrics = [['Appointments in the next 7 days',data.upcoming],['Overdue follow-ups',data.overdue],
    ['Research drafts awaiting review',data.review],['Outstanding billing',money(data.outstanding)],
    ['Net receipts in selected period',money(data.received)]];
  return '<h3>Current case pipeline</h3><dl class="crm-metrics">' + current.map(([label,value]) =>
    '<div><dt>' + e(label) + '</dt><dd>' + e(value) + '</dd></div>').join('') + '</dl>' +
    '<h3>Owner operations</h3><dl class="crm-metrics">' + metrics.map(([label,value]) =>
      '<div><dt>' + e(label) + '</dt><dd>' + e(value) + '</dd></div>').join('') + '</dl>';
}

async function count(db, table, column, interval, assignee, refine = query => query) {
  let query = db.from(table).select('id', { count: 'exact', head: true })
    .gte(column, interval.from).lt(column, interval.until);
  if (assignee) query = query.eq('assigned_to', assignee);
  const { count: total, error } = await refine(query);
  if (error) throw new Error(error.message);
  return total ?? 0;
}

export function enquirySearch(filters, statuses, owner) {
  return '<form method="get" action="/workspace/" class="row" data-workspace-filter>' +
    '<label class="field">Search enquiries<input name="search" type="search" placeholder="Name, email, phone, purpose or reference" maxlength="120" value="' + e(filters.search) + '"></label>' +
    (owner ? '<label class="field">Queue<select name="bin">' + Object.entries({active:'Active enquiries',test:'Test enquiries',fake:'Fake enquiries'}).map(([value,label])=>
      '<option value="' + value + '"' + (filters.bin === value ? ' selected' : '') + '>' + label + '</option>').join('') + '</select></label>' : '') +
    '<label class="field">Enquiry filter<select name="status"><option value="">All statuses</option>' +
    Object.entries(statuses).map(([value, label]) => '<option value="' + value + '"' +
      (filters.status === value ? ' selected' : '') + '>' + e(label) + '</option>').join('') +
    '</select></label><button type="submit">Filter enquiries</button>' +
    '<a href="' + workspaceLink({ search: '', bin: '', status: '', page: '' }) + '">Clear filters</a></form>';
}

export function dashboard(data, filters) {
  if (data.pendingMigration) return '<p>Follow-ups, case activity and reports require the CRM database update.</p>';
  const { queues, metrics, openTasks } = data;
  const today = indiaDate(new Date());
  const labels = ['Enquiries received', 'Cases opened', 'Case stage changes', 'Tasks completed'];
  return '<section class="panel"><h2>Follow-up reminders</h2><div id="followup-inbox" aria-live="polite">' +
    data.inbox + '</div></section><section class="panel"><h2>CRM reports</h2><form class="row" method="get" action="/workspace/" data-workspace-filter>' +
    '<label class="field">Report period<select name="period">' + Object.entries(periods).map(([key, label]) =>
      '<option value="' + key + '"' + (key === filters.period ? ' selected' : '') + '>' + label + '</option>').join('') +
    '</select></label><label class="field">Custom start<input type="date" name="from" value="' +
    e(validDay(filters.from) ? filters.from : '') + '"></label><label class="field">Custom end<input type="date" name="to" value="' +
    e(validDay(filters.to) ? filters.to : '') + '"></label><button type="submit">Show report</button></form>' +
    (metrics ? '<dl class="crm-metrics">' + metrics.map((total, i) => '<div><dt>' + labels[i] + '</dt><dd>' +
      total + '</dd></div>').join('') + '</dl>' : '<p>Enter a valid custom date range.</p>') +
    ownerOverview(data.ownerReport) + '</section><section class="panel"><h2>Open follow-ups</h2><p>' + (openTasks ?? 0) + ' open' +
    (queues.length < openTasks ? ' · Showing the next ' + queues.length + ' by due date' : '') + '</p>' +
    (queues.length ? '<ul>' + queues.map(task => '<li><a href="' + workspaceLink({ case: task.case_id }) + '#case-workspace">' +
      e(task.title) + '</a> · ' + e(calendarDay(task.due_on)) + (task.due_on < today ? ' · Overdue' : task.due_on === today ? ' · Due today' : '') + '</li>').join('') + '</ul>' :
      '<p>No open follow-ups.</p>') + '</section>';
}

export const caseForm = (task, caseId, fields, button) => '<form class="stack" data-task-form="' + task +
  '"><input type="hidden" name="case" value="' + e(caseId) + '">' + fields + '<div><button class="primary" type="submit">' +
  button + '</button></div><p class="status" role="status"></p></form>';

function assignmentLabel(event,data) {
  const member = id => !id ? 'Unassigned' : data.team?.find(m=>m.user_id===id)?.display_name ||
    (data.owner ? 'Staff ' + id.slice(0,8) : actor(id,data));
  if (event.action === 'opened') return 'Case opened' + (event.next_staff ? ' · ' + member(event.next_staff) : '');
  return event.previous_staff || event.next_staff ?
    'Assignment · ' + member(event.previous_staff) + ' → ' + member(event.next_staff) : 'Assignment updated';
}

export function caseWorkspace(data, filters, stages, destination) {
  if (!filters.caseId) return '';
  const row = data.selected;
  const lead = data.caseLeads.find(item => item.id === row?.enquiry_id);
  const heading = (destination(lead?.country_code)||'Visa')+' · '+(lead?.purpose||'Document guide');
  const requirements = data.checklist?.error ? [] : (data.checklist?.data||[]).filter(item=>item.status!=='not_applicable');
  const caseExport=exportTools(heading,requirements.map(item=>({
    label:item.title, note:[item.requirement,item.status].map(x=>x.replaceAll('_',' ')).join(' · ')
  })),'',true);
  const body = !row ? '<p>This case is unavailable to your account.</p>' :
    '<h3>' + e(lead?.name || 'Case ' + row.id.slice(0, 8)) + '</h3><p>' +
    e(destination(lead?.country_code)) + ' · ' + e(lead?.purpose || 'Purpose unavailable') + ' · ' + e(stages[row.stage]) +
    '</p><p class="muted">Case reference ' + e(row.id) + '</p>' + (data.pendingMigration ?
      '<p>The CRM database update is required to record follow-ups and notes.</p>' :
      (data.owner && lead?.public_intake && !lead.submitted_by && lead.consent && row.stage !== 'closed' ?
        (row.client_id ? '<p>Verified account linked.</p>' : caseForm('link-client', row.id,
          '<h3>Guest account access</h3><p>The matching account will see case progress, current document guidance and upcoming appointments.</p>' +
          '<label><input required type="checkbox" name="confirmed"> I confirmed the customer’s identity and permission to share this case with ' +
          e(lead.email) + '.</label>', 'Link verified account')) : '') +
      applicantPanel(data, row.id) +
      (data.application && !data.application.error ? caseForm('application-save', row.id,
        applicationFields(data.application.data, row.client_id), 'Save application details') : '') +
      caseChecklistPanel(data.serviceChecklist, row.id, heading) +
      (data.checklist && !data.checklist.error ? documentChecklist(data.checklist.data, caseForm, row.id) + caseExport : '') +
      caseFiles(data.files, caseForm, row.id, data.owner) +
      schedulePanel(data.schedule, caseForm, row.id) +
      caseWorkflow(data.workflow, caseForm, row.id) +
      billingPanel(data.billing, caseForm, row.id) +
      '<h3>Follow-up tasks</h3>' + caseForm('task-create', row.id,
        '<label class="field">Task<input name="title" maxlength="160" required></label>' +
        '<label class="field">Due date<input name="due" type="date" required></label>', 'Add task') +
      (data.tasks.length ? '<ul class="crm-list">' + data.tasks.map(task => '<li><strong>' + e(task.title) + '</strong> · ' +
        e(calendarDay(task.due_on)) + (task.completed_at ? ' · Completed ' + e(dateLabel(task.completed_at)) :
          caseForm('task-complete', row.id, '<input type="hidden" name="id" value="' + e(task.id) + '">', 'Mark complete')) + '</li>').join('') + '</ul>' :
        '<p>No follow-up tasks recorded.</p>') +
      '<h3>Internal notes</h3>' + caseForm('note-create', row.id,
        '<label class="field">Note<textarea name="body" maxlength="2000" required></textarea></label>', 'Add note') +
      (data.notes.length ? '<ul class="crm-list">' + data.notes.map(note => '<li><p class="prose">' + e(note.body) +
        '</p><small>' + e(actor(note.created_by, data)) + ' · ' + e(dateLabel(note.created_at)) + '</small></li>').join('') + '</ul>' :
        '<p>No internal notes recorded.</p>') +
      '<h3>Case activity</h3>' +
      (data.history.length ? '<ul class="crm-list">' + data.history.map(event => '<li>' +
        e(['opened','assignment'].includes(event.action) ? assignmentLabel(event,data) :
          event.action === 'application' ? 'Application details updated' :
          event.action === 'checklist' ? 'Document checklist updated' :
          event.action === 'applicant' ? 'Applicant link updated' :
          stages[event.from_stage] + ' → ' + stages[event.to_stage]) + ' · ' + e(actor(event.actor_id, data)) +
        ' · ' + e(dateLabel(event.created_at)) + '</li>').join('') + '</ul>' : '<p>No activity recorded yet.</p>'));
  return '<section class="panel" id="case-workspace"><h2>Case workspace</h2><a href="' +
    workspaceLink({ case: '' }) + '">Back to CRM list</a>' + body + '</section>';
}
