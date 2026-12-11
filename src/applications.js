import { escape as e, directory } from './shared.js';

const applicationOptions = {
  readiness: {
    assessment: 'Assessment pending', information_required: 'More information needed',
    ready_for_review: 'Ready for human review', reviewed: 'Reviewed by consultant',
  },
  decision_outcome: { '': 'Pending or unrecorded', approved: 'Approved', refused: 'Refused', withdrawn: 'Withdrawn' },
};
const countries = { '': 'Select country', ...Object.fromEntries(directory.map(({ code, name }) => [code, name])) };
const countryFields = { passport_country: 'Passport country', residence_country: 'Country of residence' };
const textFields = { application_type: 'Visa category or application type', official_reference: 'Official application reference' };
const dateFields = {
  expected_travel_on: 'Expected travel date', submitted_on: 'Submission date', biometrics_on: 'Biometrics appointment',
  interview_on: 'Interview appointment', decision_on: 'Decision date', passport_returned_on: 'Passport return date',
};
const field = (label, input) => '<label class="field">' + label + input + '</label>';
const options = (name, value, choices) => '<select name="' + name + '">' + Object.entries(choices)
  .map(([key, label]) => '<option value="' + e(key) + '"' + (key === (value ?? '') ? ' selected' : '') + '>' + e(label) + '</option>')
  .join('') + '</select>';

export function applicationFields(record) {
  const value = record || {};
  return '<fieldset><legend>Application details</legend>' +
    '<p>Record dates and decisions confirmed by the applicant or issuing authority. This is the team’s manual record.</p>' +
    '<input type="hidden" name="version" value="' + e(value.version ?? 0) + '">' +
    '<div class="crm-metrics">' +
    Object.entries(countryFields).map(([key, label]) => field(label, options(key, value[key], countries))).join('') +
    Object.entries(textFields).map(([key, label]) => field(label,
      '<input maxlength="100" name="' + key + '" value="' + e(value[key]) + '">')).join('') +
    Object.entries(dateFields).map(([key, label]) => field(label,
      '<input type="date" name="' + key + '" value="' + e(value[key]) + '">')).join('') +
    field('Application readiness', options('readiness', value.readiness, applicationOptions.readiness)) +
    field('Official decision recorded', options('decision_outcome', value.decision_outcome, applicationOptions.decision_outcome)) +
    '</div></fieldset>';
}

export function applicationPayload(data) {
  const details = {};
  for (const name of [
    ...Object.keys(countryFields), ...Object.keys(textFields), ...Object.keys(dateFields), ...Object.keys(applicationOptions)
  ]) {
    details[name] = data.get(name)?.trim() || null;
  }
  if (details.decision_outcome && !details.decision_on) throw new Error('Enter the date of the official decision.');
  if (details.decision_on && details.submitted_on && details.decision_on < details.submitted_on) {
    throw new Error('The decision date must be on or after submission.');
  }
  return { p_case: data.get('case'), p_version: Number(data.get('version')), p_details: details };
}
