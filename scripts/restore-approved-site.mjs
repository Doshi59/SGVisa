import { cp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const source = 'approved-site';
const output = 'dist';
const originalPages = new Map([
  ['about', 'about.html'], ['services', 'services.html'], ['contact', 'contact.html'],
  ['guides', 'guides.html'], ['faqs', 'faqs.html'], ['study', 'study.html'], ['checklist', 'checklist.html'],
]);
const alternateEntries = {
  'index.html': [['Visa Finder', '/visa-finder/'], ['Client account', '/account/']],
  'contact.html': [['Send an online enquiry', '/enquire/']],
  'services.html': [['Available services and fees', '/service-catalogue/']],
  'guides.html': [['Visa Finder', '/visa-finder/']],
};

function appendLinks(html, links) {
  if (!links?.length) return html;
  const htmlLinks = links.map(([label, href]) => '<a href="' + href + '">' + label + '</a>').join(' <span aria-hidden="true">·</span> ');
  const footer = '<div class="shell"><p aria-label="Visa Hub online tools">' + htmlLinks + '</p></div>';
  return html.includes('</footer>') ? html.replace('</footer>', footer + '</footer>') : html.replace('</body>', footer + '</body>');
}

function noIndex(html) {
  return html.replace(/<meta[^>]+name=["']robots["'][^>]*>/gi, '')
    .replace('</head>', '<meta name="robots" content="noindex,nofollow"></head>');
}

export async function restoreApprovedSite({ staging }) {
  const entries = await readdir(source, { withFileTypes: true });
  for (const entry of entries) {
    const name = entry.name;
    if (['robots.txt', 'sitemap.xml'].includes(name)) continue;
    const from = join(source, name);
    const to = join(output, name);
    if (name === 'polish.js') {
      const script = await readFile(from, 'utf8');
      const duplicateNavLink = `+'<a class="navigation-link" href="student-plan.html">My study plan</a>'`;
      await writeFile(to, script.replace(duplicateNavLink, ''));
    } else if (entry.isFile() && name.endsWith('.html')) {
      const html = appendLinks(await readFile(from,'utf8'), alternateEntries[name]);
      await writeFile(to, staging ? noIndex(html) : html);
    } else {
      await cp(from, to, { recursive: true });
    }
  }

  // The existing Ask feature runs on Lovable's server. Keep its link on the approved hosted tool.
  const ask = 'https://sgvisa.lovable.app/ask.html';
  await writeFile(join(output, 'ask.html'), '<!doctype html><html lang="en"><head>' +
    '<meta charset="utf-8"><meta name="robots" content="noindex,nofollow">' +
    '<meta http-equiv="refresh" content="0;url=' + ask + '"><title>Ask Shiksha Guide</title></head>' +
    '<body><p><a href="' + ask + '">Open Ask Shiksha Guide</a></p></body></html>');

  for (const [route, original] of originalPages) {
    const html = await readFile(join(output, original), 'utf8');
    const directory = join(output, route);
    await mkdir(directory, { recursive: true });
    await writeFile(join(directory, 'index.html'), html.replace(/<head>/i, '$&<base href="/">'));
  }
}
