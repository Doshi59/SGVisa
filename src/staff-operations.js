import { escape as e } from './shared.js';
const kinds = { attendance:'Attendance',leave:'Leave',training:'Training',reimbursement:'Reimbursement request' };
const states = { recorded:'Recorded',approved:'Approved',declined:'Declined',cancelled:'Cancelled' };
const field = (text,html) => '<label class="field">' + text + html + '</label>';
const select = (name, values, selected) => '<select name="' + name + '">' + Object.entries(values)
  .map(([key,label]) => '<option value="' + e(key) + '"' + (selected===key ? ' selected' : '') + '>' + e(label) + '</option>').join('') + '</select>';

export async function loadStaffRecords(db,page) {
  const offset=(page-1)*25;
  const {data,error} = await db.from('hub_staff_records').select('id,member_id,kind,starts_on,ends_on,status,note')
    .order('starts_on',{ascending:false}).order('id').range(offset,offset+25);
  if (error && ['42P01','PGRST205'].includes(error.code)) return null;
  if (error) throw new Error(error.message);
  return data;
}

export function staffOperations(records,team,form) {
  if (!records) return '';
  const members = Object.fromEntries(team.map(member => [member.user_id, member.display_name || 'Team member']));
  return '<section class="panel"><h2>Staff operations</h2>' +
    (team.length ? '<details><summary>Add a staff record</summary>' + form('hr-create','',
      field('Team member',select('member',members)) + field('Record type',select('kind',kinds)) +
      field('First day','<input type="date" name="start" required>') + field('Last day','<input type="date" name="end" required>') +
      field('Internal note','<textarea name="note" maxlength="1000"></textarea>'),'Save staff record') + '</details>' :
      '<p>Staff records become available after team onboarding.</p>') +
    (records.length ? '<ul class="crm-list">' + records.slice(0,25).map(row => '<li><strong>' + e(members[row.member_id] || 'Team member') +
      ' · ' + e(kinds[row.kind]) + '</strong><p>' + e(row.starts_on) + ' – ' + e(row.ends_on) + '</p>' +
      (row.note ? '<p class="prose">' + e(row.note) + '</p>' : '') +
      form('hr-status','','<input type="hidden" name="id" value="' + e(row.id) + '">' +
        field('Record status',select('status',states,row.status)),'Save record status') + '</li>').join('') + '</ul>' :
      '<p>No staff records on this page.</p>') + '</section>';
}

export function staffRecordPayload(data) {
  const starts_on=data.get('start');
  const ends_on=data.get('end');
  if (starts_on>ends_on) throw new Error('The last day must be on or after the first day.');
  return { member_id:data.get('member'),kind:data.get('kind'),starts_on,ends_on,note:data.get('note').trim() || null };
}
