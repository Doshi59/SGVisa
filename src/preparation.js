// Preparation advice only. Keep source records in the editorial workspace.
// Reviewed 14 Dec 2026. Sources: IRCC study permit documents, US State Department
// student and visitor visa instructions and GOV.UK student visa documents.
const study = {
  CA: 'Compare your acceptance letter with your passport and course dates. Check whether a provincial or territorial attestation letter applies. For Quebec, check the province’s acceptance documents. Plan evidence of tuition, living costs and travel.',
  US: 'For F-1 study, compare the school, start date and funding on Form I-20 with your admission letter. Check your SEVIS ID and keep the fee receipt and DS-160 confirmation together.',
  GB: 'Match the Confirmation of Acceptance for Studies (CAS) reference to your passport, course and sponsor. Check the fees already paid and how you will document the remaining fees and living costs.',
  DE: 'Separate admission conditions from enrolment tasks. Record the teaching language, any preparatory course, funding arrangements and when health cover begins.',
  AU: 'Compare the enrolment confirmation with the offer, including course dates and campus. Budget separately for tuition, health cover and accommodation.',
  IE: 'Record the course duration, fees paid and remaining tuition. Keep the acceptance letter, payment receipts and insurance details together.',
  AE: 'Ask who will sponsor your residence and which campus handles the paperwork. Record the programme start date, arrival window and housing arrangements.',
  SG: 'Check the school’s enrolment schedule and student pass instructions. Record the registration reference and distinguish online steps from arrival formalities.',
  MY: 'Ask the institution for the student pass timeline. Record any pre-arrival approvals, health screening dates and campus reporting instructions.',
  ES: 'Compare course dates with the intended stay. Ask which records need translation or legalisation and allow time to arrange them.',
  FI: 'Compare the admission conditions, tuition payment and scholarship amount. Budget for living expenses and check insurance dates against the course period.'
};

export function preparation(code, purpose = '', title = '') {
  const route = (title + ' ' + purpose).toLowerCase();
  if (/extension|renewal/.test(route)) return 'Record the expiry date on your current permission. Compare it with your passport expiry and planned end date. Gather your current document, evidence of continued activity, funding and a short explanation of any changes.';
  if (/study|student/.test(route)) return study[code] || 'Match the course dates, campus and conditions in your offer. List outstanding academic records, fees already paid, remaining funding and accommodation plans.';
  if (/family|dependent|spouse/.test(route)) return 'Create a timeline of the relationship and collect records supporting each date. Compare names across civil records and passports. Record the sponsor’s current status, address and support arrangements.';
  if (/post.graduation|pgwp/.test(route)) return 'Record when your school confirmed completion. Gather the completion letter, transcript and permit details. Check whether language and field-of-study evidence applies to your programme.';
  if (/work/.test(route)) return 'Identify the basis for working, the intended dates and any employer restrictions. Keep current status documents, qualifications and relevant employment or family records together.';
  if (/transit/.test(route)) return 'List every connection, terminal change and overnight stop. Check whether collecting baggage or changing airports requires crossing immigration control.';
  if (/business/.test(route)) return 'Match the host invitation to the meeting dates, activities and expense arrangements. Separate meetings from any planned paid work before choosing a route.';
  if (code === 'US') return 'For B1/B2 preparation, print your DS-160 confirmation page. Match the purpose, dates and funding to the answers you provided. Keep the fee receipt if paid in advance and a compliant photo if the upload failed.';
  if (code === 'CA') return 'Describe the visit dates, accommodation and who pays for the trip. Organise travel history, evidence of funds and commitments at home. For a hosted stay, compare the invitation with your itinerary.';
  return 'Write down your passport expiry, trip dates, transit stops and intended entry point. Match your accommodation and return plans to those dates. Identify who will pay and keep supporting records together.';
}
