import { cp, mkdir, readFile, readdir, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { landmarkFigure } from '../src/landmark-media.js';
import { servicesView, servicesTitle, servicesDescription } from './services-view.mjs';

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

export async function restoreApprovedSite({ staging, stagingMedia }) {
  if (stagingMedia) await cp('staging-destination-media', join(output, 'staging-destination-media'), { recursive: true });
  const explorerPath = join(output, 'services-explorer.html');
  const entry = await readFile(explorerPath, 'utf8');
  await unlink(explorerPath);
  const explorerTags = entry.match(/<script type="module"[^>]*><\/script>|<link rel="(?:stylesheet|modulepreload)"[^>]*>/g)?.join('\n');
  if (!explorerTags) throw new Error('Services explorer assets missing.');
  const explorer = servicesView(stagingMedia);
  const entries = await readdir(source, { withFileTypes: true });
  for (const entry of entries) {
    const name = entry.name;
    if (['robots.txt', 'sitemap.xml'].includes(name)) continue;
    const from = join(source, name);
    const to = join(output, name);
    if (name === 'polish.js') {
      const script = await readFile(from, 'utf8');
      const duplicateNavLink = `+'<a class="navigation-link" href="student-plan.html">My study plan</a>'`;
      const travelLink = '+\'<a class="navigation-link" href="/travel-essentials/">Travel Help</a>\'';
      await writeFile(to, script.replace(duplicateNavLink, staging ? travelLink : ''));
    } else if (entry.isFile() && name.endsWith('.html')) {
      let html = appendLinks(await readFile(from,'utf8'), alternateEntries[name]);
      const rawCountry = /^visa-([a-z]{2})\.html$/.exec(name)?.[1].toUpperCase();
      const country = rawCountry === 'UK' ? 'GB' : rawCountry;
      if (staging && name === 'services.html') {
        html = html.replace(/<title>[^<]*<\/title>/, '<title>' + servicesTitle + '</title>')
          .replace(/(<meta (?:name="description"|property="og:description") content=")[^"]*/g, '$1' + servicesDescription)
          .replace(/(<meta property="og:title" content=")[^"]*/g, '$1' + servicesTitle)
          .replace(/(<main\b[^>]*>)[\s\S]*?<\/main>/i, (_, main) => main + explorer + '</main>')
          .replace('</head>', explorerTags + '</head>');
        const initialise = 'document.getElementById("app").innerHTML=' + JSON.stringify(explorer).replaceAll('<','\\u003c') + ';' +
          'document.title=' + JSON.stringify(servicesTitle) + ';';
        html = html.replace('</body>', '<script>' + initialise + '</script></body>');
      } else if (staging && country) {
        html = html.replace('</head>', explorerTags + '</head>')
          .replace('</body>', '<div hidden data-legacy-visa-country="' + country + '"></div></body>');
      }
      const figure = stagingMedia && country ? landmarkFigure(country) : '';
      if (figure) html = html.replace('</main>', '</main>' + figure)
        .replace('</head>', '<link rel="stylesheet" href="/staging-destination-media/landmarks.css"></head>');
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
