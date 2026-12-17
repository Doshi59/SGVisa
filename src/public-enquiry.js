import { filingPrompt } from './visitor-fee-guide.js';
import './enquiry.css';
import { supportsStudy } from './studies.js';
import { journeySummary } from './journey.js';
import { db } from './client.js';
import { directory, escape as e, purposes } from './shared.js';

function options(values, selected) {
  return values.map(([value, label]) => '<option value="' + e(value) +
    '"' + (value === selected ? ' selected' : '') + '>' + e(label) + '</option>').join('');
}

export function enquiryForm(query, email = '', fixed = false) {
  const country = directory.find(item => item.code === query.get('country'));
  const unsupported = country && !supportsStudy(country.code) && query.get('purpose') === 'Student';
  const purpose = !unsupported && purposes.includes(query.get('purpose')) ? query.get('purpose') : '';
  const service = unsupported ? '' : (query.get('service') || '').trim().slice(0, 120);
  const prompt=query.get('topic')==='fees' ? filingPrompt(country?.code,purpose,service) : '';
  const scope = [country?.name, service || purpose].filter(Boolean).map(e).join(' · ');
  return (scope ? '<p class="enquiry-context">' + scope + '</p>' : '') +
    '<form class="enquiry-form" data-public-enquiry data-service="' + e(service) + '">' +
    '<label>Your name<input name="name" autocomplete="name" required maxlength="150"></label>' +
    '<label>Email address<input name="email" type="email" autocomplete="email" required maxlength="254" value="' + e(email) + '"></label>' +
    (fixed ? '<input type="hidden" name="country" value="' + e(country?.code) + '"><input type="hidden" name="purpose" value="' + e(purpose) + '">' :
      '<div class="enquiry-options"><label>Destination <small>(optional)</small><select name="country"><option value="">Undecided</option>' +
      options(directory.map(item => [item.code, item.name]), country?.code) + '</select></label>' +
      '<label>Visa type <small>(optional)</small><select name="purpose"><option value="">Undecided</option>' +
      options(purposes.filter(x=>x!=='Student'||!country||supportsStudy(country.code)).map(value => [value, value]), purpose) + '</select></label></div>') +
    (journeySummary() ? '<label class="enquiry-consent"><input type="checkbox" name="shareRoute"><span>Include these optional details with my enquiry<br>' + e(journeySummary()).replaceAll('\n','<br>') + '</span></label>' : '') +
    (prompt ? '<p class="enquiry-context" data-fee-prompt>'+e(prompt)+'</p>' : '') +
    '<label>How can we help? <small>(optional)</small><textarea name="message" maxlength="2400" rows="3" aria-describedby="enquiry-note">' + (query.get('topic') === 'fees' ? 'Please confirm the latest visa fees and applicable charges.' : '') + '</textarea></label>' +
    '<small id="enquiry-note">Please leave out passport numbers, documents and payment details. <a href="/privacy.html" target="_blank" rel="noopener">How we use your information</a></small>' +
    '<label hidden>Website<input name="website" tabindex="-1" autocomplete="off"></label>' +
    '<label class="enquiry-consent"><input name="consent" type="checkbox" required><span>Shiksha Guide may contact me about this enquiry.</span></label>' +
    '<button class="enquiry-send" type="submit">Send enquiry</button><p class="enquiry-status" role="status"></p></form>';
}

document.addEventListener('change',event=>{
  const select=event.target;
  if(select.matches('[data-public-enquiry] select')) select.form.querySelector('[data-fee-prompt]')?.remove();
  if (!select.matches('[data-public-enquiry] select[name="country"]')) return;
  const type=select.form.elements.purpose;
  type.innerHTML='<option value="">Undecided</option>'+options(purposes.filter(x=>x!=='Student'||!select.value||supportsStudy(select.value)).map(x=>[x,x]),type.value);
});

async function submitEnquiry(event) {
  const form = event.target.closest('[data-public-enquiry]');
  if (!form) return;
  event.preventDefault();
  const submit = form.querySelector('.enquiry-send');
  if (submit.disabled) return;
  const status = form.querySelector('[role="status"]');
  const values = new FormData(form);
  const note = values.get('message').trim();
  const service = form.dataset.service;
  submit.disabled = true;
  status.textContent = 'Sending your enquiry…';
  status.dataset.state = '';
  try {
    if (!db) throw new Error('Enquiries are temporarily unavailable.');
    const response = await db.rpc('hub_submit_public_enquiry', {
      p_name: values.get('name'),
      p_email: values.get('email'),
      p_country: values.get('country'),
      p_purpose: values.get('purpose'),
      p_message: [service && 'Service: ' + service, values.has('shareRoute') && 'Indian passport holder\n' + journeySummary(), note].filter(Boolean).join('\n\n'),
      p_consent: values.has('consent'),
      p_website: values.get('website'),
    });
    if (response.error) throw response.error;
    form.reset();
    status.textContent = 'Enquiry received. Shiksha Guide will reply by email.';
  } catch (error) {
    status.dataset.state = 'error';
    status.textContent = error.code === 'PT429' || error.code === '22023'
      ? error.message : 'We couldn’t send your enquiry. Please try again or email chirag@shikshaguide.in.';
  } finally {
    submit.disabled = false;
  }
}

function openEnquiry(event) {
  const link = event.target.closest('a[data-enquiry-link]');
  if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
    typeof HTMLDialogElement === 'undefined' || !HTMLDialogElement.prototype.showModal) return;
  event.preventDefault();
  const dialog = document.createElement('dialog');
  dialog.className = 'enquiry-dialog';
  dialog.setAttribute('aria-labelledby', 'enquiry-dialog-title');
  dialog.innerHTML = '<div class="enquiry-dialog-head"><h2 id="enquiry-dialog-title">Ask about this visa service</h2>' +
    '<button type="button" aria-label="Close enquiry" data-close-enquiry>×</button></div>' +
    enquiryForm(new URL(link.href).searchParams, '', true);
  document.body.append(dialog);
  dialog.querySelector('[data-close-enquiry]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => { dialog.remove(); link.focus(); }, { once: true });
  dialog.showModal();
}

export function bindPublicEnquiry() {
  document.addEventListener('click', openEnquiry);
  document.addEventListener('submit', submitEnquiry);
}
