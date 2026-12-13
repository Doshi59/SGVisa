import { escape as e } from './shared.js';

const fmt = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });
const money = paise => fmt.format(paise / 100);
const field = (label, input) => '<label class="field">' + label + input + '</label>';
const reference = id => '<input type="hidden" name="id" value="' + e(id) + '">';
const amount = (label, name, initial = '') => field(label,
  '<input name="' + name + '" type="number" min="0" max="1000000000" step="0.01" value="' + initial + '" required>');

export async function loadBilling(db, id) {
  const {data,error} = await db.from('hub_case_quotes')
    .select('id,title,consultancy,government,third_party,state,hub_case_invoices(id,invoice_number,total,hub_invoice_receipts(id,amount,reference,recorded_on))')
    .eq('case_id',id).order('created_at',{ascending:false}).order('id').limit(100);
  if (error && ['42P01','PGRST205'].includes(error.code)) return null;
  if (error) throw new Error(error.message);
  return data;
}

// Only rendered within the owner's case view. Export contains no applicant details.
function statement(invoice, receipts) {
  const csv = value => {
    const text = String(value);
    const safe = /^[\s]*[=+@-]/.test(text) && typeof value !== 'number' ? "'" + text : text;
    return '"' + safe.replaceAll('"','""') + '"';
  };
  const rows = [['Invoice','Date','Type','Reference','Amount (INR)','Balance (INR)']];
  let balance = Number(invoice.total);
  rows.push([invoice.invoice_number,'','Invoice','',balance/100,balance/100]);
  for (const row of [...receipts].sort((a,b) => a.recorded_on.localeCompare(b.recorded_on))) {
    const amount = Number(row.amount);
    balance -= amount;
    rows.push([invoice.invoice_number,row.recorded_on,amount < 0 ? 'Refund' : 'Payment',row.reference,amount/100,balance/100]);
  }
  const body = rows.map(row => row.map(csv).join(',')).join('\r\n');
  return '<a download="Invoice-' + e(invoice.invoice_number) + '-statement.csv" href="data:text/csv;charset=utf-8,' +
    e(encodeURIComponent(body)) + '">Download statement (CSV)</a>';
}

function invoiceDetails(invoice, form, caseId) {
  const receipts = invoice.hub_invoice_receipts || [];
  const collected = receipts.reduce((sum,row) => sum + Number(row.amount),0);
  return '<h4>Internal invoice ' + e(invoice.invoice_number) + '</h4><p>Total ' + money(invoice.total) +
    ' · Net received ' + money(collected) + ' · Outstanding ' + money(invoice.total-collected) + '</p>' +
    (receipts.length ? '<ul>' + [...receipts].sort((a,b) => b.recorded_on.localeCompare(a.recorded_on)).map(row =>
      '<li>' + e(row.recorded_on) + ' · ' + e(row.reference) + ' · ' + money(row.amount) + '</li>').join('') + '</ul>' : '') +
    statement(invoice, receipts) + '<details><summary>Record payment or refund</summary>' +
    form('receipt-create',caseId,reference(invoice.id) + field('Receipt type','<select name="kind"><option value="payment">Payment</option><option value="refund">Refund</option></select>') +
      amount('Receipt amount (INR)','amount') + field('Transaction reference','<input name="reference" maxlength="100" required>') +
      field('Transaction date','<input name="date" type="date" required>'),'Save receipt') + '</details>';
}

export function billingPanel(quotes,form,caseId) {
  if (!quotes) return '';
  return '<h3>Case billing</h3><p>Record quotes, internal invoices and money received or refunded.</p>' +
    '<details><summary>Add a quotation</summary>' +
    form('quote-create',caseId,field('Quotation title','<input name="title" maxlength="160" required>') +
      amount('Consultancy fees (INR)','consultancy','0') + amount('Government fees (INR)','government','0') +
      amount('Third-party charges (INR)','third_party','0'),'Save quote') + '</details>' +
    (quotes.length ? '<ul class="crm-list">' + quotes.map(quote => {
      const invoice = Array.isArray(quote.hub_case_invoices) ? quote.hub_case_invoices[0] : quote.hub_case_invoices;
      return '<li><strong>' + e(quote.title) + '</strong><p>Consultancy ' + money(quote.consultancy) +
        ' · Government ' + money(quote.government) + ' · Third party ' + money(quote.third_party) + '</p>' +
        (invoice ? invoiceDetails(invoice,form,caseId) : form('invoice-create',caseId,reference(quote.id) +
          '<label><input type="checkbox" name="accepted" required> Record customer approval for this quote</label>','Create internal invoice')) +
        '</li>';
    }).join('') + '</ul>' : '<p>No quotes on this case.</p>');
}

function paise(value) {
  if (!/^\d+(\.\d{1,2})?$/.test(value ?? '')) throw new Error('Enter amounts in rupees with up to two decimal places.');
  const [whole,part=''] = value.split('.');
  const result = Number(whole) * 100 + Number(part.padEnd(2,'0'));
  if (!Number.isSafeInteger(result) || result > 100000000000) throw new Error('This amount exceeds the supported limit.');
  return result;
}

export function quotePayload(data) {
  return { case_id: data.get('case'), title: data.get('title').trim(), consultancy: paise(data.get('consultancy')),
    government: paise(data.get('government')), third_party: paise(data.get('third_party')) };
}
export function receiptPayload(data) {
  return { p_invoice: data.get('id'), p_amount: paise(data.get('amount')) * (data.get('kind') === 'refund' ? -1 : 1),
    p_reference: data.get('reference').trim(), p_on: data.get('date') };
}
