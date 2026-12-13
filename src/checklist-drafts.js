// Editorial starting points only. Match the full service identity, never country alone.
const canada = 'https://www.canada.ca/en/immigration-refugees-citizenship/services/';
const usa = 'https://travel.state.gov/content/travel/en/us-visas/';
const drafts = new Map([
  ['US|Tourist / Visitor|B1/B2 visitor visa', {
    source_url: usa + 'tourism-visit/visitor.html',
    items: ['Check passport validity against the consulate’s instructions for your nationality.',
      'Print the confirmation page from your completed DS-160.',
      'Bring a compliant printed photograph if the online upload failed.',
      'Include the payment receipt if your post requires payment before the interview.',
      'Prepare evidence of the visit purpose, funding and plans to leave if requested.']
  }],
  ['US|Student|F-1 student visa', {
    source_url: usa + 'study/student-visa.html',
    items: ['Check your passport and print the DS-160 confirmation page.',
      'Review and sign the Form I-20 issued by your school. Confirm the school signature.',
      'Check the SEVIS I-901 payment and retain confirmation.',
      'Check local instructions for the photo and application fee receipt.',
      'Prepare academic records and evidence of study and living costs if requested.']
  }],
  ['CA|Student|Student visa', {
    source_url: canada + 'study-canada/study-permit/get-documents.html',
    items: ['Check the acceptance letter from your designated learning institution and any exemption.',
      'Check whether you need a provincial or territorial attestation letter or Quebec documentation.',
      'Prepare identity documents including the relevant passport pages.',
      'Document funding for tuition, living expenses and transportation.',
      'Follow the local visa office instructions and personal checklist for additional evidence.']
  }],
  ['CA|Tourist / Visitor|Visitor visa', {
    source_url: canada + 'visit-canada/visitor-visa.html',
    items: ['Check the required travel document for your passport and route.',
      'Use the supporting document instructions for your exact visit purpose.',
      'Prepare evidence of funds for the proposed stay.',
      'Prepare evidence of commitments at home and plans to leave at the end of your visit.',
      'Check whether an invitation letter or medical examination applies to you.']
  }],
  ['CA|Work|Post-graduation work permit', {
    source_url: canada + 'study-canada/work/after-graduation/apply.html',
    items: ['Use your IRCC account questionnaire to generate the personal document list.',
      'Check the school records needed to show completion of the eligible program.',
      'Include language results when required for your program even if the upload appears optional.',
      'If a field-of-study requirement applies, include the evidence under Client information.']
  }]
]);
export function suggestedChecklist(row) {
  return drafts.get([row.country_code, row.purpose, row.title].join('|'));
}
