import { escape as e } from './shared.js';
const states = { pending:'Pending',in_progress:'In progress',done:'Done',skipped:'Skipped' };
const field = (label, input) => '<label class="field">' + label + input + '</label>';
const hidden = id => '<input type="hidden" name="id" value="' + e(id) + '">';

export async function loadWorkflow(db, selected, owner) {
  const [templates,steps] = await Promise.all([
    owner ? db.from('hub_workflow_templates').select('id,name,version,steps,active').order('name').order('version').limit(100) : null,
    selected ? db.from('hub_case_workflow_steps').select('id,title,status').eq('case_id',selected.id).order('position') : null,
  ]);
  const error = templates?.error || steps?.error;
  if (error && ['42P01','PGRST205'].includes(error.code)) return null;
  if (error) throw new Error(error.message);
  return { templates:templates?.data, steps:steps?.data };
}

export function templatesPanel(data, form) {
  if (!data?.templates) return '';
  return '<section class="panel"><h2>Workflow templates</h2><p>Create a new version when the steps change. Existing cases keep their applied steps.</p>' +
    '<details><summary>Add a workflow template</summary>' + form('workflow-create','',
      field('Workflow name','<input name="name" maxlength="120" required>') +
      field('Version','<input name="version" maxlength="40" required>') +
      field('Steps, one per line','<textarea name="steps" maxlength="2575" required></textarea>'),'Save template') +
    '</details>' + (data.templates.length ? '<ul class="crm-list">' + data.templates.map(template =>
      '<li><strong>' + e(template.name) + '</strong> · ' + e(template.version) + ' · ' + (template.active ? 'Active' : 'Archived') +
      '<ol>' + template.steps.map(step => '<li>' + e(step) + '</li>').join('') + '</ol>' +
      form('workflow-archive','',hidden(template.id) + '<input type="hidden" name="active" value="' + (!template.active) + '">',
        template.active ? 'Archive template' : 'Reactivate template') + '</li>').join('') + '</ul>' : '<p>No templates saved.</p>') + '</section>';
}

export function caseWorkflow(data, form, id) {
  if (!data?.steps) return '';
  if (data.steps.length) return '<h3>Case workflow</h3><ol>' + data.steps.map(step =>
    '<li>' + e(step.title) + form('workflow-step',id,hidden(step.id) + field('Status for ' + e(step.title),
      '<select name="status">' + Object.entries(states).map(([code,label]) => '<option value="' + code + '"' +
        (step.status===code ? ' selected' : '') + '>' + label + '</option>').join('') + '</select>'),'Save step') + '</li>').join('') + '</ol>';
  const templates = data.templates?.filter(template => template.active) ?? [];
  return '<h3>Case workflow</h3>' + (templates.length ? form('workflow-apply',id,
    field('Apply a workflow template','<select name="template">' + templates.map(template =>
      '<option value="' + e(template.id) + '">' + e(template.name) + ' · ' + e(template.version) + '</option>').join('') + '</select>'),
    'Apply workflow') : '<p>No workflow has been applied.</p>');
}

export function workflowPayload(data) {
  const steps = data.get('steps').split(/\r?\n/).map(step => step.trim()).filter(Boolean);
  if (steps.length < 1 || steps.length > 16 || steps.some(step => step.length > 160)) {
    throw new Error('Enter up to 16 steps, each no longer than 160 characters.');
  }
  return { name:data.get('name').trim(), version:data.get('version').trim(), steps };
}
