import { escape as e, safeSource } from './shared.js';

const types = {
  government: 'Government application fee', biometrics: 'Biometrics', mandatory: 'Mandatory additional fee',
  centre: 'VFS / BLS charge', courier: 'Courier', other: 'Other external charge'
};
const states = { draft: 'Draft', verified: 'Verified', archived: 'Archived' };
const today = () => new Date(Date.now() + 19800000).toISOString().slice(0,10);

function visibleFees(lines, now) {
  return (lines || []).filter(row => row.status === 'verified' && row.public_visible &&
    Object.hasOwn(types,row.kind) && row.amount != null && Number.isFinite(+row.amount) && +row.amount >= 0 &&
    /^[A-Z]{3}$/.test(row.currency) && safeSource(row.source_url) && Date.parse(row.checked_on) <= now &&
    now-Date.parse(row.checked_on) <= 90*86400000);
}

// Counts apply to the current catalogue page. A valid zero is an explicit waiver.
export function feeReview(lines, date=today()) {
  const now=Date.parse(date);
  const government=(lines||[]).filter(line=>line.kind==='government' && line.status!=='archived');
  const current=visibleFees(government,now);
  if(!current.length)return government.length?'review':'missing';
  if(current.some(line=>now-Date.parse(line.checked_on)>=76*86400000))return 'soon';
  return 'current';
}

export function publicFees(lines, link) {
  const visible=visibleFees(lines, Date.parse(today()));
  const list = visible.sort((a,b) => Object.keys(types).indexOf(a.kind)-Object.keys(types).indexOf(b.kind))
    .map(row => '<dt>' + types[row.kind] + '</dt><dd><strong>' + e(row.currency) + ' ' +
      e(Number(row.amount).toLocaleString('en-IN',{maximumFractionDigits:3})) + '</strong> · ' + e(row.conditions) +
      '<br><small><a target="_blank" rel="noopener noreferrer" href="' + e(safeSource(row.source_url)) +
      '">Source</a> · Checked ' + e(row.checked_on) + '</small></dd>').join('');
  return (list ? '<dl class="fee-lines">'+list+'</dl><p>Check which charges apply before paying. Options are priced separately.</p>' : '') +
    (!visible.some(row=>row.kind==='government') || !visible.some(row=>['centre','courier','other'].includes(row.kind))
      ? '<p>Contact us for the latest visa fees and applicable charges.</p>' : '') +
    '<p><a class="sx-primary button" data-enquiry-link href="'+link+'&amp;topic=fees">Enquire About Visa Fees</a></p>';
}

const options = (items,value) => Object.entries(items).map(([k,v]) =>
  '<option value="'+k+'"'+(value===k?' selected':'')+'>'+v+'</option>').join('');
function editor(id, line={}) {
  const field = (name,title,attrs='')=>'<label class="field">'+title+'<input name="'+name+'" '+attrs+' value="'+e(line[name])+'"></label>';
  return '<details><summary>'+ (line.id ? e(types[line.kind])+' · '+e(line.status)+' · v'+e(line.version) : 'Add a fee or charge') +
    '</summary><form class="stack" data-task-form="fee-save"><input type="hidden" name="id" value="'+e(line.id)+'">' +
    '<input type="hidden" name="version" value="'+e(line.version)+'"><input type="hidden" name="service" value="'+e(id)+'">' +
    '<label class="field">Charge type<select name="kind">'+options(types,line.kind)+'</select></label><div class="row">' +
    field('amount','Amount','type="number" min="0" max="9999999999.999" step="0.001"') +
    field('currency','Currency','maxlength="3" pattern="[a-zA-Z]{3}" placeholder="USD"')+'</div>' +
    field('conditions','When does it apply?','maxlength="260"')+field('source_url','Authority or provider URL','type="url" maxlength="1000"')+
    field('checked_on','Last verification date','type="date" max="'+today()+'"')+
    '<label class="field">Verification status<select name="status">'+options(states,line.status)+'</select></label>'+
    '<label><input name="public_visible" type="checkbox" '+(line.public_visible?'checked':'')+'> Display publicly when verified</label>'+
    '<button type="submit">Save charge</button><p role="status" class="status"></p></form></details>';
}
export function feeEditor(row) {
  return '<details><summary>Visa fees and charges ('+(row.hub_fee_lines||[]).length+')</summary>'+
    '<p>Use the amount and currency stated by the authority or provider. Public prices expire after 90 days. Archive outdated options.</p>'+
    (row.hub_fee_lines||[]).map(line=>editor(row.id,line)).join('')+editor(row.id)+'</details>';
}
export async function saveFee(db,data) {
  const id = data.get('id');
  const values = Object.fromEntries(['kind','amount','currency','conditions','source_url','checked_on','status'].map(k=>[k,data.get(k)?.trim()||null]));
  values.conditions ||= '';
  values.currency = values.currency?.toUpperCase() || null;
  values.public_visible = data.has('public_visible');
  if (values.source_url && !safeSource(values.source_url)) throw Error('Use an HTTPS authority or provider URL.');
  if (values.public_visible && values.status!=='verified') throw Error('Only verified charges can be public.');
  if (values.status==='verified' && (!values.conditions || !values.source_url || !values.amount || !values.currency || !values.checked_on))
    throw Error('Enter the amount, currency, conditions, source and date before verification.');
  const query = db.from('hub_fee_lines');
  const {error,data: saved} = await (id ? query.update(values).eq('id',id).eq('version',Number(data.get('version'))) :
    query.insert({...values,service_id:data.get('service')})).select('id').maybeSingle();
  if (error || !saved) throw Error('Charge not saved. Check permissions, dates and source, then refresh to see the current version.');
}
