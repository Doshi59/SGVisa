// Editorial starting points only. Match the full service identity, never country alone.
import visitorDrafts from './visitor-drafts.json' with { type: 'json' };
import australia from './au-visitor.json' with { type: 'json' };
const canada = 'https://www.canada.ca/en/immigration-refugees-citizenship/services/';
const usa = 'https://travel.state.gov/content/travel/en/us-visas/';
const drafts = new Map([
  ['AU|Tourist / Visitor|Visitor visa', {source_url: australia.url, items: australia.items}],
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
  ['CA|Family / Dependent|Dependent visa', {
    source_url: canada + 'application/application-forms-guides/guide-5269-applying-study-permit-outside-canada.html',
    items: ['Scope this list to family accompanying a study permit applicant from outside Canada. Check other routes separately.',
      'Identify the purpose and required temporary resident application for each person, including children.',
      'Complete individual forms and check the passport and relationship evidence on each personal list.',
      'Check study permission and care arrangements for each minor. Joining later may change the process.']
  }],
  ['CA|Work|Open work permit', {
    source_url: canada + 'study-canada/work/help-your-spouse-common-law-partner-work-canada.html',
    items: ['This list covers only the spouse or common-law partner of an international student. Verify the correct work permit category first.',
      'Confirm valid study permission and programme eligibility with IRCC. Enrolment alone does not guarantee eligibility.',
      'Collect proof of the relationship and the student’s current enrolment and programme details.',
      'Use the personalised document list for the filing location and circumstances.']
  }],
  ['CA|Work|Post-graduation work permit', {
    source_url: canada + 'study-canada/work/after-graduation/get-documents.html',
    items: ['Use your IRCC account questionnaire to generate the personal document list.',
      'Confirm programme and institution eligibility. Gather proof of completion and an official transcript or permitted copy from the school portal.',
      'Include language results when required for your program even if the upload appears optional.',
      'If a field-of-study requirement applies, include the evidence under Client information.']
  }]
]);
export function suggestedChecklist(row) {
  if (row.purpose === 'Tourist / Visitor' && row.title === 'Visitor visa' &&
      Object.hasOwn(visitorDrafts, row.country_code)) return visitorDrafts[row.country_code];
  return drafts.get([row.country_code, row.purpose, row.title].join('|'));
}
