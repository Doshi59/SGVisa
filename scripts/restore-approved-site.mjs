import { onsite } from "./onsite.mjs";
import { legacyMetadata } from './metadata.mjs';
import { cp, mkdir, readFile, readdir, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { landmarkFigure } from '../src/landmark-media.js';
import { servicesView, servicesTitle, servicesDescription, contactView } from './services-view.mjs';
import { publicHeader, publicNavLinks } from '../src/shared.js';

const source = 'approved-site';
const output = 'dist';
const originalPages = new Map([
  ['about', 'about.html'], ['services', 'services.html'], ['contact', 'contact.html'],
  ['guides', 'guides.html'], ['faqs', 'faqs.html'], ['study', 'study.html'], ['checklist', 'checklist.html'],
]);
const alternateEntries = {
  'index.html': [['Visa by Destination', '/visa-finder/'], ['Client account', '/account/'], ['Ask Shiksha Guide', '/ask.html']],
  'services.html': [['Available services and fees', '/service-catalogue/']],
  'guides.html': [['Visa by Destination', '/visa-finder/'], ['Ask Shiksha Guide', '/ask.html']],
};

function appendLinks(html, links) {
  if (!links?.length) return html;
  const htmlLinks = links.map(([label, href]) => '<a href="' + href + '">' + label + '</a>').join(' <span aria-hidden="true">·</span> ');
  const footer = '<div class="shell"><p aria-label="Visa Hub online tools">' + htmlLinks + '</p></div>';
  return html.includes('</footer>') ? html.replace('</footer>', footer + '</footer>') : html.replace('</body>', footer + '</body>');
}

function applyNavigation(html, section) {
  return html.replace(/<header\b[\s\S]*?<\/header>/i, () => publicHeader(section))
    .replace('</head>', '<link rel="stylesheet" href="/visa-hub-nav.css"></head>');
}

export async function restoreApprovedSite({ origin, stagingMedia }) {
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
      const base = script.replaceAll('role="tablist"', 'role="navigation"');
      const nav = 'nav.innerHTML=' + JSON.stringify(publicNavLinks()) + ';' +
        'const section={home:"/",about:"/about.html",services:"/services.html",resources:"/guides.html",contact:"/contact.html",country:"/services.html",category:"/services.html",checklist:"/travel-essentials/","checklist-start":"/travel-essentials/"}[state.page];' +
        'for(const link of nav.querySelectorAll("a")){if(link.getAttribute("href")===section){link.classList.add("active");link.setAttribute("aria-current","page")}}';
      await writeFile(to, base.replace(/nav\.innerHTML=[^\n]*?(?=\}const explore)/, () => nav));
    } else if (name === 'blogs') {
      await mkdir(to, { recursive: true });
      for (const file of await readdir(from)) {
        if (!file.endsWith('.html')) { await cp(join(from,file), join(to,file), {recursive:true}); continue; }
        const article = await readFile(join(from,file), 'utf8');
        await writeFile(join(to,file), legacyMetadata(applyNavigation(onsite(article, file), '/guides.html'), 'blogs/' + file, origin));
      }
    } else if (entry.isFile() && name.endsWith('.html')) {
      // Old bookmarks must not offer applications outside the current service scope.
      if (/^(?:visa-au|(?:service|prepare)-au-[a-z-]+)\.html$/.test(name)) {
        await writeFile(to, '<!doctype html><html lang="en"><head><meta charset="utf-8">' +
          '<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,follow">' +
          '<title>Australia Travel Help | Shiksha Guide</title><meta http-equiv="refresh" content="0;url=/travel-essentials/au/"></head>' +
          '<body><main><h1>Australia Travel Help</h1><a href="/travel-essentials/au/">Open travel information for Australia</a></main></body></html>');
        continue;
      }
      let html = appendLinks(await readFile(from,'utf8'), alternateEntries[name]);
      if (name === 'index.html') {
        // Render the same static hero before scripts load and when navigating home.
        const template = await readFile(join(source,'home-revision.js'),'utf8');
        const hero = template.match(/home=function\(\)\{return `([\s\S]*?)<section class="home-services">/)?.[1];
        if (!hero || hero.includes('${')) throw Error('Expected static home introduction');
        html = html.replace(/<div class="new-hero preparation-hero">[\s\S]*?(?=<section class="home-services">)/, () => hero)
          .replace('<script src="assets/three.min.js"></script>', '')
          .replace('<script src="scene.js"></script>', '');
        if (!html.includes('id="sg-departure"')) throw Error('Missing homepage introduction');
      }
      if (name === 'student-plan.html') html = html.replace('</body>', explorerTags + '</body>');
      const rawCountry = /^visa-([a-z]{2})\.html$/.exec(name)?.[1].toUpperCase();
      const country = rawCountry === 'UK' ? 'GB' : rawCountry;
      const section = ({'index.html':'/','about.html':'/about.html','services.html':'/services.html','contact.html':'/contact.html'})[name]
        || (country ? '/services.html' : ['guides.html','faqs.html'].includes(name) ? '/guides.html' : '');
      html = applyNavigation(html, section).replaceAll('role="tablist"', 'role="navigation"')
        .replace('<div id="library-results"', '<h2 class="hub-sr-only">Preparation guides</h2><div id="library-results"');
      if (stagingMedia && ['guides.html','faqs.html'].includes(name)) {
        const credits = ['CA','US','GB','AU','IE','DE','SG','AE','ES','NZ','FI','FR','NL','CH','IT','HU','GR'].map(code =>
          landmarkFigure(code).match(/<figcaption>.*?<\/figcaption>/)?.[0] || '').join('');
        html = html.replace('</body>', '<template id="sg-photo-info">' + credits +
          '</template><script defer src="/sg-guides.js"></script></body>');
      }
      if (name === 'contact.html') {
        const contact = contactView();
        html = html.replace(/(<main\b[^>]*>)[\s\S]*?<\/main>/i, (_, open) => open + contact + '</main>')
          .replace(/<footer\b[\s\S]*?<\/footer>/i, footer => footer.replace(/<a\b[^>]*href="https?:[^>]*>[\s\S]*?<\/a>/gi, ''))
          .replace('</head>', explorerTags + '<style>.whatsapp-float{display:none!important}</style></head>');
        const initialise = 'document.getElementById("app").innerHTML=' + JSON.stringify(contact).replaceAll('<','\\u003c') + ';';
        html = html.replace('</body>', '<script>' + initialise + '</script></body>');
      } else if (name === 'services.html') {
        html = html.replace(/<title>[^<]*<\/title>/, '<title>' + servicesTitle + '</title>')
          .replace(/(<meta (?:name="description"|property="og:description") content=")[^"]*/g, '$1' + servicesDescription)
          .replace(/(<meta property="og:title" content=")[^"]*/g, '$1' + servicesTitle)
          .replace(/(<main\b[^>]*>)[\s\S]*?<\/main>/i, (_, main) => main + explorer + '</main>')
          .replace('</head>', explorerTags + '</head>');
        const initialise = 'document.getElementById("app").innerHTML=' + JSON.stringify(explorer).replaceAll('<','\\u003c') + ';' +
          'document.title=' + JSON.stringify(servicesTitle) + ';';
        html = html.replace('</body>', '<script>' + initialise + '</script></body>');
      } else if (country) {
        html = html.replace('</head>', explorerTags + '</head>')
          .replace('</body>', '<div hidden data-legacy-visa-country="' + country + '"></div></body>');
      }
      const figure = stagingMedia && country ? landmarkFigure(country) : '';
      if (figure) html = html.replace('</main>', '</main>' + figure)
        .replace('</head>', '<link rel="stylesheet" href="/staging-destination-media/landmarks.css"></head>');
      await writeFile(to, legacyMetadata(onsite(html, name), name, origin));
    } else {
      if (['final-ui.js','home-revision.js','checklist-download.js','blogs-data.js'].includes(name)) { await writeFile(to, onsite(await readFile(from,'utf8'),name)); continue; }
      await cp(from, to, { recursive: true });
    }
  }

  for (const [route, original] of originalPages) {
    const html = await readFile(join(output, original), 'utf8');
    const directory = join(output, route);
    await mkdir(directory, { recursive: true });
    await writeFile(join(directory, 'index.html'), html.replace(/<head>/i, '$&<base href="/">'));
  }
}
