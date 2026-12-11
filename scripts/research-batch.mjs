import { writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { directory } from '../src/shared.js';

const travelSource = 'https://travel.gc.ca/travelling/advisories';
const visaSource = 'https://www.mea.gov.in/VFFIN.htm';
async function download(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
  if (!response.ok || new URL(response.url).hostname !== new URL(url).hostname) throw Error('Unavailable source: ' + url);
  return response.text();
}
const [travel, visa] = await Promise.all([download(travelSource), download(visaSource)]);
const browser = await chromium.launch({ executablePath: process.env.SG_TEST_CHROMIUM || undefined });
let evidence;
try {
  const page = await browser.newPage();
  evidence = await page.evaluate(([travel, visa]) => {
    const parse = html => new DOMParser().parseFromString(html, 'text/html');
    const text = node => node.textContent.replace(/\s+/g, ' ').trim();
    const advisories = [...parse(travel).querySelectorAll('#reportlist tbody tr')].map(row => ({
      name: text(row.cells[0]), risk: text(row.cells[1]), updated: text(row.cells[2]),
      url: row.cells[0].querySelector('a').getAttribute('href')
    }));
    const facilities = [...parse(visa).querySelectorAll('table.tableData')].flatMap(table => {
      const caption = text(table.caption);
      const facility = /e-Visa/i.test(caption) ? 'e-visa' : /Visa free/i.test(caption) ? 'visa-free entry' :
        /Visa on Arrival/i.test(caption) ? 'visa on arrival' : null;
      if (!facility) throw Error('Unexpected MEA table');
      return [...table.querySelectorAll('tbody tr')].filter(row => row.cells.length >= 3)
        .map(row => ({ name: text(row.cells[1]), facility }));
    });
    return { advisories, facilities };
  }, [travel, visa]);
} finally { await browser.close(); }
if (evidence.advisories.length < 180 || evidence.facilities.length < 50) throw Error('Source structure changed');
const normalize = name => name.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/&/g,'and').replace(/[^a-z0-9]/g,'');
const aliases = { 'Hong Kong':'HK','Myanmar':'MM','Saint Lucia':'LC','Saint Vincent & the Grenadines':'VC','Virgin Islands (U.S.)':'VI','United States Virgin Islands':'VI', 'UAE':'AE','United States':'US','United States of America':'US','Türkiye':'TR','Turkey':'TR','Cabo Verde':'CV','The Gambia':'GM','Gambia, The':'GM','Côte d’Ivoire (Ivory Coast)':'CI','Republic of Congo (Brazzaville)':'CG','Democratic Republic of Congo (Kinshasa)':'CD','Micronesia (FSM)':'FM','Northern Marianas':'MP','Czech Republic':'CZ','Macao':'MO','Vietnam':'VN','Russian Federation':'RU','Korea, South':'KR','Taiwan':'TW' };
const codes = new Map([...directory.map(d => [d.name,d.code]), ...Object.entries(aliases)].map(([n,c])=>[normalize(n),c]));
const checked = new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const rows = directory.map(({code,name}) => {
  const advisory = evidence.advisories.find(x=>codes.get(normalize(x.name))===code);
  const options = [...new Set(evidence.facilities.filter(x=>codes.get(normalize(x.name))===code).map(x=>x.facility))];
  const drafts = [];
  if (advisory && /^https:\/\/travel\.gc\.ca\/destinations\/[\w-]+$/.test(advisory.url)) {
    drafts.push({module:'travel',title:'Canadian travel advisory for '+name,content:'Global Affairs Canada lists the following advisory for its travellers: '+advisory.risk+'. Source update: '+advisory.updated+'. Consult the regional details before planning your route. This advisory does not determine entry conditions for an Indian passport.',source_url:advisory.url});
  }
  if (options.length) drafts.push({module:'visa',title:'Indian MEA visa facility listing for '+name,content:'India’s Ministry of External Affairs lists '+name+' under '+options.join(' and ')+'. Conditions can depend on your route, existing visas, residence and travel purpose. Open the country row and confirm its conditions with the destination authority before relying on this listing.',source_url:visaSource});
  return {code,name,checked_on:checked,drafts};
});
if (new Set(rows.map(x=>x.code)).size!==249 || rows.filter(x=>x.drafts.length).length<180) throw Error('Incomplete scan');
const curated = JSON.parse(await (await import('node:fs/promises')).readFile(new URL('../database/research-sources.json', import.meta.url),'utf8'));
for (const [codes, module, purpose, title, content, source_url] of curated) {
  for (const code of codes.split(' ')) {
    const row = rows.find(item => item.code === code);
    if (!row) throw Error('Unknown destination ' + code);
    row.drafts.push({module, purpose: purpose || 'Tourist / Visitor', title, content, source_url, checked_on:'2026-12-03'});
  }
}
await writeFile('database/research-snapshot.json',JSON.stringify(rows,null,2)+'\n');
console.log('Destinations scanned',rows.length,'with evidence',rows.filter(x=>x.drafts.length).length,'drafts',rows.flatMap(x=>x.drafts).length);


