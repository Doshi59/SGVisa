import { publishScope,scopePage } from "./publish-scope.mjs";
import { pageMetadata } from './metadata.mjs';
import { readFile, writeFile, readdir, mkdir } from 'node:fs/promises';
import { landmarkFigure } from '../src/landmark-media.js';
import { restoreApprovedSite } from './restore-approved-site.mjs';
import { loadEnv } from 'vite';
import { nav, directory, pageFor, pageTitle, pathFor, publicHeader, publicFooter, publicNavigationSection, escape } from '../src/shared.js';

const countryColours = JSON.parse(await readFile('src/country-colours.json','utf8'));
const entry = await readFile('dist/index.html', 'utf8');
const shellCache = 'node_modules/.cache/sg-visa-entry.html';
const isHubEntry = entry.includes('<div id="app"></div>');
const shell = isHubEntry ? entry : await readFile(shellCache, 'utf8');
if (isHubEntry) {
  await mkdir('node_modules/.cache', { recursive: true });
  await writeFile(shellCache, shell);
}
const env = loadEnv('production', process.cwd(), 'VITE_');
const siteSetting = env.VITE_SITE_URL?.trim();
let origin;
if (siteSetting) {
  const url = new URL(siteSetting);
  if (url.protocol !== 'https:' || url.pathname !== '/' || url.search || url.hash || url.username || url.password) {
    throw new Error('VITE_SITE_URL must be the final HTTPS origin.');
  }
  origin = url.origin;
}

const stagingMedia = env.VITE_STAGING_DESTINATION_MEDIA !== 'false';
const top = nav.map(([, path]) => path);
const directoryLinks = module => directory.map(({ code, name, region }) =>
  '<a class="tile" href="' + pathFor(module, code) + '"><strong>' + escape(name) +
  '</strong><small>' + escape(region) + '</small></a>').join('');
const routes = [...top, '/ask.html', '/account/', '/workspace/', '/enquire/', '/service-catalogue/', '/indian-passport-entry/', ...directory.flatMap(({ code }) => [pathFor('visa', code), pathFor('travel', code)])];

for (const pathname of routes) {
  const page = pageFor(pathname);
  const noindex = !origin || page.private || page.destination;
  const heading = pathname === '/' ? 'Explore. Prepare. Travel with Confidence.' : page.heading;
  const title = pageTitle(page);
  const metadata = pageMetadata({title, description: page.description, origin, path: pathname, privatePage: page.private});
  let content = '<h1>' + escape(heading) + '</h1><p>' + escape(page.description) + '</p>';
  if (page.module === 'visa' && !page.destination) content += '<p><a href="/visa-finder/">Find available visa services</a></p>';
  if (page.module === 'travel' && !page.destination) content += '<div class="grid">' + directoryLinks(page.module) + '</div>';
  if (page.destination) {
    content += '<p><a href="' + pathFor(page.module) + '">Browse all destinations</a></p>';
  }
  const stagedLandmark = stagingMedia && page.destination ? landmarkFigure(page.destination.code) : '';
  if (page.destination) content = '<div class="country-guide" style="--country-accent:'+countryColours[page.destination.code]+'"><header class="sg-scene country-hero">'+stagedLandmark+'<div class="country-heading">'+content+'</div></header></div>';
  if (pathname === '/contact/') content += '<p><a href="mailto:chirag@shikshaguide.in">chirag@shikshaguide.in</a></p>';
  const html = shell.replace(/<title>.*?<\/title>/, '<title>' + escape(title) + '</title>')
    .replace(/(<meta name="description" content=")[^"]*/, '$1' + escape(page.description))
    .replace(/(<meta property="og:title" content=")[^"]*/, '$1' + escape(title))
    .replace(/(<meta property="og:description" content=")[^"]*/, '$1' + escape(page.description))
    .replace('</head>', (noindex ? '<meta name="robots" content="noindex,follow">\n' : '') +
      (stagedLandmark ? '<link rel="stylesheet" href="/staging-destination-media/landmarks.css">\n' : '') +
      metadata + '</head>')
    .replace('<div id="app"></div>', '<div id="app">' + publicHeader(publicNavigationSection(page)) + '<main class="wrap" id="main">' + content + '</main>' + publicFooter() + '</div>');
  const output = 'dist' + pathname;
  if (pathname.endsWith('.html')) { await writeFile(output, html); continue; }
  await mkdir(output, { recursive: true });
  await writeFile(output + 'index.html', html);
}

const robots = origin
  ? 'User-agent: *\nAllow: /\nSitemap: ' + origin + '/sitemap.xml\n'
  : 'User-agent: *\nDisallow: /\n';
await writeFile('dist/robots.txt', robots);
if (origin) {
  const canonicalRoutes = [...top.filter(path => !['/about/', '/services/', '/contact/'].includes(path)),
    '/about.html', '/services.html', '/guides.html', '/faqs.html', '/contact.html', '/study.html',
    '/checklist.html', '/service-catalogue/', '/indian-passport-entry/', '/ask.html'];
  const urls = canonicalRoutes.map(path => '<url><loc>' + escape(origin + path) + '</loc></url>').join('\n');
  await writeFile('dist/sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls + '\n</urlset>\n');
}

await restoreApprovedSite({ origin, stagingMedia });
await publishScope();

// Establish consent synchronously before deferred scripts, including on deep links.
for (const entry of await readdir('dist', { recursive: true })) {
  const file = entry.replaceAll('\\', '/');
  if (!file.endsWith('.html')) continue;
  const path = 'dist/' + file;
  let html = (await readFile(path, 'utf8')).replace(/<head\b[^>]*>/i,
    '$&<script src="/sg-preferences.js"></script>');
  if (file === '404.html' && !html.includes('sg-preferences.js')) {
    html = html.replace('<meta charset="utf-8">', '$&<script src="/sg-preferences.js"></script>');
  }
  if (file === 'index.html') html = html.replace(/<\/body>/i,'<script defer src="/sg-slides.js"></script>$&');
  // Earlier pages rewrote contact information after initial paint.
  html = html.replace(/const footerContact=document\.querySelector\('\.footgrid[^\n]*?footerContact\.innerHTML=`[^`]*`;/g,'')
    .replace(/<footer class="footer">[\s\S]*?<\/footer>/, () => publicFooter());
  if (file==='404.html') html=html.replace('<h1>', '<meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/visa-hub-nav.css"><body style="margin:0">'+publicHeader()+'<main style="padding:3rem"><h1>').replace('</html>','</main>'+publicFooter()+'</body></html>');
  if(file.startsWith('SG_Visa_')) html=html.replace(/<footer class="contact-info">([\s\S]*?)<\/footer>/, '<div class="contact-info" hidden>$1</div>').replace(/<\/body>\s*<\/html>\s*$/i,()=>publicFooter()+'</body></html>');
  if(file==='about.html'||file==='about/index.html'){
    html=html.replace(/<div class="shell two about-intro[^>]*>[\s\S]*?<\/section>/g, `<div class="shell sg-company">
      <div><h2>How Shiksha Guide helps</h2>
      <p>Our Surat team helps students, families and travellers prepare for international travel and study.</p>
      <p>We start with where you’re going and why. Then we help you choose a visa category, organise your documents and work through the application steps.</p></div>
      <figure><img src="/assets/chirag-doshi.png" width="1024" height="1536" alt="Chirag Doshi"><figcaption><strong>Chirag Doshi</strong>Founder &amp; Chief Strategy Officer<br>Shiksha Guide</figcaption></figure>
    </div></section>`);
    const about='<section class="shell sg-about-sections" aria-label="About Shiksha Guide"><article id="our-story"><h2>Our story</h2><p>Shiksha Guide supports students, families and travellers from its Surat office.</p></article><article id="vision"><h2>Vision and mission</h2><p>Help people make informed education and travel decisions with clear guidance and practical preparation.</p></article><article id="team"><h2>Founder and team</h2><p>Chirag Doshi leads Shiksha Guide. The team helps clients plan education pathways and prepare travel documents.</p></article><article id="why-us"><h2>Why choose us</h2><p>Explore official sources, review destination checklists and print the documents relevant to your journey.</p></article></section>';
    html=html.replace(/<footer class="sg-footer">/,()=>about+'<footer class="sg-footer">');
  }
  await writeFile(path, scopePage(file,html));
}
await import('./photo-credits.mjs');
