import studies from './study-data.json' with { type: 'json' };

// Extra preparation, kept separate from published checklist items and pinned case versions.
const visitor = {
  DE: ['Schengen visitor visa', 'https://india.diplo.de/in-en/2674158-2674158', [
    'Sign both declarations covering accurate information and travel with valid medical insurance.',
    'Check passport issue within ten years and at least two blank pages. Copy the identity and address pages. Bring a recent 35 × 45 mm biometric photo on white.',
    'Check the accepted insurers and carry proof of at least EUR 30,000 cover across Schengen for the whole trip.'
  ]],
  SG: ['Visitor visa', 'https://mumbai.mfa.gov.sg/consular-services/visa-information/', [
    'Gujarat residents fall under Mumbai. Follow Mumbai’s authorised agent instructions for Form 14A, recent photograph and Form V39A. The Delhi photo instructions below apply only to Delhi filings.'
  ]],
  MX: ['Visitor visa', 'https://consulmex.sre.gob.mx/mumbai/index.php/en/visas', [
    'Choose the filing office before paying. Mumbai and New Delhi issue separate monthly amounts and payment instructions. Wait for appointment confirmation.'
  ]],
  RU: ['Visitor visa', 'https://evisa.kdmid.ru/Home/Instruction', [
    'For the unified eVisa, apply 86 to 4 days before entry with a passport valid at least six months from application. Apply separately for each child. Check full-stay medical cover and any reciprocity exemption.'
  ]],
  AR: ['Visitor visa', 'https://eindi.cancilleria.gob.ar/en/01-tourist-visa', [
    'For New Delhi, check the exact US visa class and remaining validity if claiming exemption. For consular filing prepare a cover letter, employer and leave evidence or the required business registration, Spanish translation and three years of returns for business owners.'
  ]],
  NZ: ['Visitor visa', 'https://www.immigration.govt.nz/visas/visitor-visa/', [
    'For self-funding, document NZD 1,000 per month or NZD 400 with prepaid accommodation. Show separate provision for onward travel.'
  ]],
  GB: ['Standard Visitor visa', 'https://www.gov.uk/government/publications/visitor-visa-guide-to-supporting-documents/guide-to-supporting-documents-visiting-the-uk', [
    'For each translation, include the accuracy declaration, date, translator’s full name, signature and contact details.'
  ]],
  BH: ['Visitor visa', 'https://www.bahrain.bh/wps/portal/en/BNP/ServicesCatalogue/GSX-UI-PServiceDetails?psID=1875', [
    'Use the one-year multiple-entry product for this list. Provide three months of bank statements in English. Check the authority’s regular income or per-day funds test.'
  ]],
  PH: ['Visitor visa', 'https://manamape.dfa.gov.ph/images/2025/PUBLIC_ADVISORY/PA_AJL-1-2025/Public_Advisory_No._AJL-1-2025_Announcement_on_the_New_PHL_Visa_Policy_for_Indian_Nationals.pdf', [
    'A separate 30-day tourism route exists for holders of specified valid visas or residence permits. Check that route independently before planning more than 14 days.'
  ]],
  MU: ['Visitor entry documents', 'https://passport.govmu.org/passport/?page_id=587', [
    'Carry proof of return to your country of origin or residence and permission to re-enter it. Confirm acceptance directly before relying on an onward-only itinerary.'
  ]],
  ID: ['Visitor visa', 'https://jakartapusat.imigrasi.go.id/layanan/warga-negara-asing-wna/visa-republik-indonesia/b1-visa-saat-kedatangan-wisata', [
    'The B1 page gives a six-month minimum. If close to that boundary, confirm the calculation and eligible port directly before departure.'
  ]],
  KH: ['Visitor visa', 'https://www.akp.gov.kh/post/detail/329102', [
    'Use the official Cambodia e-Arrival service. The arrival declaration is free. Check the tourist visa and crossing separately.'
  ]],
  VN: ['Visitor visa', 'https://evisa.immigration.gov.vn/en_US/web/guest/khai-thi-thuc-dien-tu/cap-thi-thuc-dien-tu', [
    'Use a front-facing photograph without glasses. Keep the registration code to retrieve the result and confirm the authorised port.'
  ]],
  FJ: ['Holiday visitor permit', 'https://immigration.gov.fj/frequently-asked-questions', [
    'Check that your travel document has more than six months left from travel. Verify the permit end date at arrival. Visitor permission does not allow work.'
  ]]
};

export function routeNotes(row, today = new Date(Date.now()+19800000).toISOString().slice(0,10)) {
  const code = row.country_code;
  const study = studies[code];
  if (row.purpose === 'Student' && study?.steps && row.title === (code === 'US' ? 'F-1 student visa' : 'Student visa')) {
    return {items: study.steps, source: study.sources[0]};
  }
  if (today < '2026-12-16' || today > '2027-03-15' || row.purpose !== 'Tourist / Visitor') return;
  const item = visitor[code];
  if (Array.isArray(item) && row.title === item[0]) return {items: item[2], source: item[1]};
}
