import { escape as e } from './shared.js';

const kinds = { consultation: 'Consultation', documents: 'Document review', biometrics: 'Biometrics',
  interview: 'Interview', medical: 'Medical appointment', submission: 'Application submission',
  passport: 'Passport collection', follow_up: 'Follow-up' };
const channels = { phone: 'Phone', email: 'Email', whatsapp: 'WhatsApp', meeting: 'Meeting',
  portal: 'Customer portal', other: 'Other' };
const states = { scheduled: 'Scheduled', completed: 'Completed', cancelled: 'Cancelled' };
const directions = { incoming: 'Incoming', outgoing: 'Outgoing' };
const sources = { team: 'Scheduled by Shiksha Guide', external: 'Scheduled externally' };
const missing = new Set(['42P01','PGRST205']);
const field = (name, html) => '<label class="field">' + name + html + '</label>';
const select = (name, values) => '<select name="' + name + '">' +
  Object.entries(values).map(([key, label]) => '<option value="' + key + '">' + label + '</option>').join('') + '</select>';
const time = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' });
const inIndia = value => new Date(new Date(value).getTime() + 330 * 60000).toISOString().slice(0, 16);
const localField = (title, key, value) => field(title, '<input type="datetime-local" name="' + key +
  '" value="' + e(value ? inIndia(value) : '') + '" required>');
const hidden = value => '<input type="hidden" name="id" value="' + e(value) + '">';

export async function loadSchedule(db, id) {
  const [appointments, contacts] = await Promise.all([
    db.from('hub_case_appointments').select('id,kind,starts_at,ends_at,source,state').eq('case_id', id)
      .order('starts_at').order('id').limit(100),
    db.from('hub_case_contact_log').select('id,channel,direction,summary,occurred_at').eq('case_id', id)
      .order('occurred_at',{ascending:false}).order('id').limit(100),
  ]);
  const error = appointments.error || contacts.error;
  if (error && missing.has(error.code)) return null;
  if (error) throw new Error(error.message);
  return { appointments: appointments.data, contacts: contacts.data };
}

const isoForGoogle = value => new Date(value).toISOString().replace(/[-:]|\.\d{3}/g,'');
export function schedulePanel(data, form, id) {
  if (!data) return '';
  const dates = (a = {}) => localField('Start (IST)','start',a.starts_at) + localField('End (IST)','end',a.ends_at);
  const appointments = data.appointments.map(a => {
    const event = new URL('https://calendar.google.com/calendar/render');
    event.search = new URLSearchParams({ action: 'TEMPLATE', text: 'Visa Hub ' + kinds[a.kind],
      dates: isoForGoogle(a.starts_at) + '/' + isoForGoogle(a.ends_at), ctz: 'Asia/Kolkata' });
    const summary = 'Visa Hub ' + kinds[a.kind];
    const calendar = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Shiksha Guide//Visa Hub//EN','BEGIN:VEVENT',
      'UID:' + a.id + '@shikshaguide.in', 'DTSTAMP:' + isoForGoogle(new Date()), 'SUMMARY:' + summary,
      'DTSTART:' + isoForGoogle(a.starts_at), 'DTEND:' + isoForGoogle(a.ends_at), 'END:VEVENT', 'END:VCALENDAR',''].join('\r\n');
    const reminder = 'Your Shiksha Guide appointment for ' + kinds[a.kind].toLowerCase() + ' is scheduled for ' +
      time.format(new Date(a.starts_at)) + ' IST. Please contact us if you need to reschedule.';
    return '<li><strong>' + e(kinds[a.kind]) + '</strong> · ' + e(states[a.state]) + '<p>' +
      e(time.format(new Date(a.starts_at))) + ' – ' + e(time.format(new Date(a.ends_at))) + ' (IST) · ' + e(sources[a.source]) + '</p>' +
      (a.state === 'scheduled' ? '<p><a href="' + e(event.href) + '" target="_blank" rel="noreferrer">Open in Google Calendar</a> · ' +
        '<a download="Visa-Hub-appointment.ics" href="data:text/calendar;charset=utf-8,' + e(encodeURIComponent(calendar)) + '">Download calendar event</a></p>' +
        '<div class="row"><input readonly aria-label="Appointment reminder" value="' + e(reminder) +
        '"><button type="button" data-copy>Copy reminder</button></div>' +
        '<details><summary>Change appointment</summary>' + form('appointment-update', id, hidden(a.id) + dates(a) +
          field('Appointment status', select('state',states)), 'Save appointment') + '</details>' : '') + '</li>';
  }).join('');
  const contacts = data.contacts.map(c => '<li><strong>' + e(channels[c.channel]) + '</strong> · ' + e(directions[c.direction]) +
    ' · ' + e(time.format(new Date(c.occurred_at))) + ' (IST)<p class="prose">' + e(c.summary) + '</p></li>').join('');
  return '<h3>Case appointments</h3><details><summary>Schedule an appointment</summary>' + form('appointment-create', id,
    field('Appointment kind', select('kind',kinds)) + field('Booking source', select('source',sources)) + dates(), 'Add appointment') + '</details>' +
    (appointments ? '<ul class="crm-list">' + appointments + '</ul>' : '<p>No appointments recorded.</p>') +
    '<h3>Contact history</h3><details><summary>Log a past contact</summary>' + form('contact-log', id,
      field('Contact channel', select('channel',channels)) + field('Direction', select('direction',directions)) +
      localField('Contact time (IST)','occurred',new Date()) +
      field('Contact summary','<textarea name="summary" maxlength="2000" required></textarea>'), 'Log contact') + '</details>' +
    (contacts ? '<ul class="crm-list">' + contacts + '</ul>' : '<p>No contacts recorded.</p>');
}

function asDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value ?? '')) throw new Error('Enter a valid date and time in IST.');
  return new Date(value + ':00+05:30').toISOString();
}
export function appointmentTimes(data) {
  const starts_at = asDate(data.get('start'));
  const ends_at = asDate(data.get('end'));
  if (starts_at >= ends_at) throw new Error('The end time must be after the start.');
  return { starts_at, ends_at };
}
export function contactPayload(data) {
  return { case_id: data.get('case'), channel: data.get('channel'), direction: data.get('direction'),
    summary: data.get('summary').trim(), occurred_at: asDate(data.get('occurred')) };
}
