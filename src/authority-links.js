// Editorial starting points checked 13 December 2026. Never treat a link as an approved checklist.
const ircc = 'https://www.canada.ca/en/immigration-refugees-citizenship/services/';
const sources = new Map([
  ['CA|Student|Student visa', ircc + 'study-canada/study-permit.html'],
  ['CA|Student|Study permit extension', ircc + 'study-canada/extend-study-permit.html'],
  ['CA|Work|Post-graduation work permit', ircc + 'study-canada/work/after-graduation.html'],
  ['CA|Work|Open work permit', ircc + 'work-canada/open-work-permit.html'],
  ['CA|Family / Dependent|Dependent visa', 'https://ircc.canada.ca/english/helpcentre/answer.asp?qnum=196&top=3'],
  ['US|Student|F-1 student visa', 'https://travel.state.gov/content/travel/en/us-visas/study/student-visa.html'],
  ['DE|Student|Student visa', 'https://www.make-it-in-germany.com/en/visa-residence/types/studying'],
  ['FI|Student|Student visa', 'https://migri.fi/residence-permit-application-for-studies'],
  ['FR|Student|Student visa', 'https://france-visas.gouv.fr/en/etudiant'],
  ['IE|Student|Student visa', 'https://www.irishimmigration.ie/coming-to-study-in-ireland/what-are-my-study-visa-options/how-to-apply-for-long-term-study-visa/'],
]);

export function suggestedAuthority(row) {
  return sources.get([row.country_code, row.purpose, row.title].join('|')) || '';
}
