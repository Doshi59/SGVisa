import { escape as e, safeSource } from './shared.js';

const requirement = { mandatory: 'Mandatory', optional: 'Optional', conditional: 'Conditional' };
const statuses = {
  pending: 'Pending', received: 'Received', under_review: 'Under review', correction_required: 'Correction required',
  verified: 'Verified', expired: 'Expired', not_applicable: 'Not applicable'
};
const label = (title, html) => '<label class="field">' + title + html + '</label>';
const select = (name, values, selected) => '<select name="' + name + '">' + Object.entries(values)
  .map(([key, value]) => '<option value="' + key + '"' + (selected === key ? ' selected' : '') + '>' + value + '</option>')
  .join('') + '</select>';

export function documentChecklist(items, form, caseId) {
  return '<h3>Case document checklist</h3><p>Track which documents the case requires and record their review status.</p>' +
    '<details><summary>Add a document requirement</summary>' + form('checklist-create', caseId,
      label('Required document', '<input name="title" maxlength="160" required>') +
      label('Requirement type', select('requirement', requirement)) +
      label('Official checklist source', '<input name="source" type="url" maxlength="2048" required>') +
      label('Source checked on', '<input name="checked" type="date" required>') +
      label('Source version or date', '<input name="version" maxlength="80" required>'), 'Add requirement') + '</details>' +
    (items.length ? '<ul class="crm-list">' + items.map(item => {
      const source = safeSource(item.source_url);
      return '<li><strong>' + e(item.title) + '</strong> · ' + e(requirement[item.requirement]) +
        '<p>Source version ' + e(item.source_version) + ' · Checked ' + e(item.source_checked_on) +
        (source ? ' · <a href="' + e(source) + '" target="_blank" rel="noreferrer">Official checklist</a>' : '') + '</p>' +
        form('checklist-update', caseId,
          '<input type="hidden" name="id" value="' + e(item.id) + '">' +
          label('Review status for ' + e(item.title), select('status', statuses, item.status)), 'Save review status') + '</li>';
    }).join('') + '</ul>' : '<p>No requirements recorded for this case.</p>');
}

export function checklistPayload(data) {
  const source = safeSource(data.get('source'));
  if (!source) throw new Error('Enter the HTTPS address of the official checklist.');
  return { case_id: data.get('case'), title: data.get('title').trim(), requirement: data.get('requirement'),
    source_url: source, source_checked_on: data.get('checked'), source_version: data.get('version').trim() };
}
