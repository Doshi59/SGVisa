import { routeFields } from './journey.js';
import { escape as e, directory } from './shared.js';

const applicationOptions = {
  readiness: {
    assessment: 'Assessment pending', information_required: 'More information needed',
    ready_for_review: 'Ready for human review', reviewed: 'Reviewed by consultant',
  },
  decision_outcome: { '': 'Pending or unrecorded', approved: 'Approved', refused: 'Refused', withdrawn: 'Withdrawn' },
};
const countries = { '': 'Select country', ...Object.fromEntries(directory.map(({ code, name }) => [code, name])) };
const countryFields = { passport_country: 'Passport country', residence_country: 'Country of residence', filing_country:'Country of application' };
for (const key of ['status','host','permit']) {
  applicationOptions[key] = { '':'Choose if applicable', ...Object.fromEntries(routeFields[key][1].map(v=>[v,v])) };
}
const channels = { '':'Select if applicable', portal:'Applicant portal', centre:'Visa application centre', consulate:'Embassy or consulate', sponsor:'Sponsor or representative', permit:'Permit authority', manual:'Team follow-up' };
const trackingLabels = { tracking_reference:'Tracking ID or receipt number', applicant_login:'Applicant portal login ID' };
const textFields = { application_type: 'Visa category or application type', official_reference: 'Official application reference' };
const dateFields = {
  expected_travel_on: 'Expected travel date', submitted_on: 'Submission date', biometrics_on: 'Biometrics appointment',
  interview_on: 'Interview appointment', decision_on: 'Decision date', passport_returned_on: 'Passport return date',
};
const field = (label, input) => '<label class="field">' + label + input + '</label>';
const options = (name, value, choices) => '<select name="' + name + '">' + Object.entries(choices)
  .map(([key, label]) => '<option value="' + e(key) + '"' + (key === (value ?? '') ? ' selected' : '') + '>' + e(label) + '</option>')
  .join('') + '</select>';

export function applicationFields(record, clientId) {
  const value = record || {};
  return '<fieldset><legend>Application details</legend>' +
    '<p>Record dates and decisions confirmed by the applicant or issuing authority. This is the team’s manual record.</p>' +
    '<input type="hidden" name="version" value="' + e(value.version ?? 0) + '">' +
    '<div class="crm-metrics">' +
    Object.entries(countryFields).map(([key, label]) => field(label, options(key, value[key] || (key === 'passport_country' ? 'IN' : ''), key === 'passport_country' ? { IN:'India', ...(value[key] && value[key] !== 'IN' ? { [value[key]]:countries[value[key]] } : {}) } : countries))).join('') +
    Object.entries(textFields).map(([key, label]) => field(label,
      '<input maxlength="100" name="' + key + '" value="' + e(value[key]) + '">')).join('') +
    Object.entries(dateFields).map(([key, label]) => field(label,
      '<input type="date" name="' + key + '" value="' + e(value[key]) + '">')).join('') +
    ['status','host','permit'].map(k => field(routeFields[k][0],options(k,value[k],applicationOptions[k]))).join('') +
    field('Application readiness', options('readiness', value.readiness, applicationOptions.readiness)) +
    field('Official decision recorded', options('decision_outcome', value.decision_outcome, applicationOptions.decision_outcome)) +
    '</div><h4>Client tracking</h4><p>Use the filing receipt to select the channel. Enter only the applicant’s own login ID. Never enter passwords, codes or agency credentials.</p>' +
    field('Filing channel', options('tracking_channel', value.tracking_channel, channels)) +
    Object.entries(trackingLabels).map(([key,label]) => field(label,
      '<input autocomplete="off" maxlength="' + (key === 'applicant_login' ? 160 : 100) + '" name="' + key + '" value="' + e(value[key]) + '">')).join('') +
    (clientId ? '<label><input type="checkbox" name="share_tracking"' + (value.shared_with === clientId ? ' checked' : '') +
      '> Share the category, both references, portal ID, channel, submission and appointment dates, decision and passport return with the linked applicant. Clear and save to withdraw.</label>'
      : '<p>Link a verified client before sharing.</p>') + '</fieldset>';
}

export function applicationPayload(data) {
  const details = {};
  for (const name of [
    'tracking_channel', ...Object.keys(trackingLabels), ...Object.keys(countryFields), ...Object.keys(textFields), ...Object.keys(dateFields), ...Object.keys(applicationOptions)
  ]) {
    details[name] = data.get(name)?.trim() || null;
  }
  if (details.decision_outcome && !details.decision_on) throw new Error('Enter the date of the official decision.');
  if (details.decision_on && details.submitted_on && details.decision_on < details.submitted_on) {
    throw new Error('The decision date must be on or after submission.');
  }
  details.share_tracking = data.has('share_tracking');
  return { p_case: data.get('case'), p_version: Number(data.get('version')), p_details: details };
}

export function clientTracking(info) {
  if (!info) return '';
  const fields = {destination:'Destination', ...textFields, ...trackingLabels, tracking_channel:'Filing channel',
    submitted_on:'Application submitted', biometrics_on:'Biometrics', interview_on:'Interview',
    decision_on:'Decision date', decision_outcome:'Recorded decision', passport_returned_on:'Passport returned',
    updated_at:'Team update (UTC)'};
  const values = {...info, tracking_channel:channels[info.tracking_channel],
    decision_outcome:info.decision_outcome && applicationOptions.decision_outcome[info.decision_outcome],
    updated_at:info.updated_at?.slice(0,10)};
  return '<section class="panel"><h4>Application details</h4><p>Updated by Shiksha Guide. This is not a live government feed.</p><dl>' +
    Object.entries(fields).filter(([k]) => values[k] && info[k]).map(([k,label]) =>
      '<dt>' + label + '</dt><dd style="overflow-wrap:anywhere">' + e(values[k]) + '</dd>').join('') +
    '</dl>' + (info.applicant_login ? '<p>Use your own password on the official portal. Keep your password and verification codes private.</p>' : '') +
    '</section>';
}
