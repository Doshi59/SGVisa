import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { landmarkFigure } from '../src/landmark-media.js';
import { restoreApprovedSite } from './restore-approved-site.mjs';
import { loadEnv } from 'vite';
import { nav, directory, pageFor, pathFor, escape } from '../src/shared.js';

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

const stagingMedia = !origin && env.VITE_STAGING_DESTINATION_MEDIA === 'true';
const top = nav.map(([, path]) => path);
const links = nav.map(([label, path]) => '<a href="' + path + '">' + escape(label) + '</a>').join(' ');
const directoryLinks = module => directory.map(({ code, name, region }) =>
  '<a class="tile" href="' + pathFor(module, code) + '"><strong>' + escape(name) +
  '</strong><small>' + escape(region) + '</small></a>').join('');
const routes = [...top, '/account/', '/workspace/', '/enquire/', '/service-catalogue/', '/indian-passport-entry/', ...directory.flatMap(({ code }) => [pathFor('visa', code), pathFor('travel', code)])];

for (const pathname of routes) {
  const page = pageFor(pathname);
  const noindex = !origin || page.private || page.destination;
  const heading = pathname === '/' ? 'Explore. Prepare. Travel with Confidence.' : page.heading;
  const title = (pathname === '/' ? 'Global Visa & Travel Hub' : page.heading) + ' | Shiksha Guide';
  const addr = origin && !page.private ? origin + pathname : '';
  const schema = pathname === '/' && origin ? {
    '@context': 'https://schema.org', '@type': 'Organization', name: 'Shiksha Guide',
    url: 'https://www.shikshaguide.in/', logo: origin + '/sg-logo.png', email: 'chirag@shikshaguide.in',
    address: { '@type': 'PostalAddress', addressLocality: 'Surat', addressRegion: 'Gujarat', addressCountry: 'IN' }
  } : null;
  let content = '<h1>' + escape(heading) + '</h1><p>' + escape(page.description) + '</p>';
  if (page.module === 'visa' && !page.destination) content += '<p><a href="/visa-finder/">Find available visa services</a></p>';
  if (page.module === 'travel' && !page.destination) content += '<div class="grid">' + directoryLinks(page.module) + '</div>';
  if (page.destination) {
    content += '<p><a href="' + pathFor(page.module) + '">Browse all destinations</a></p>';
  }
  const stagedLandmark = stagingMedia && page.destination ? landmarkFigure(page.destination.code) : '';
  if (stagedLandmark) content += stagedLandmark;
  if (pathname === '/contact/') content += '<p><a href="mailto:chirag@shikshaguide.in">chirag@shikshaguide.in</a></p>';
  const html = shell.replace(/<title>.*?<\/title>/, '<title>' + escape(title) + '</title>')
    .replace(/(<meta name="description" content=")[^"]*/, '$1' + escape(page.description))
    .replace(/(<meta property="og:title" content=")[^"]*/, '$1' + escape(title))
    .replace(/(<meta property="og:description" content=")[^"]*/, '$1' + escape(page.description))
    .replace('</head>', (noindex ? '<meta name="robots" content="noindex,follow">\n' : '') +
      (stagedLandmark ? '<link rel="stylesheet" href="/staging-destination-media/landmarks.css">\n' : '') +
      (addr ? '<link rel="canonical" href="' + escape(addr) + '">\n<meta property="og:url" content="' + escape(addr) + '">\n' : '') +
      (schema ? '<script type="application/ld+json">' + JSON.stringify(schema).replaceAll('<', '\\u003c') + '</script>\n' : '') +
      '</head>')
    .replace('<div id="app"></div>', '<div id="app"><header><div class="wrap header-inner"><a class="brand" href="/">Shiksha Guide</a>' +
      '<nav aria-label="Main">' + links + '</nav></div></header><main class="wrap" id="main">' + content + '</main></div>');
  const output = 'dist' + pathname;
  await mkdir(output, { recursive: true });
  await writeFile(output + 'index.html', html);
}

const robots = origin
  ? 'User-agent: *\nAllow: /\nSitemap: ' + origin + '/sitemap.xml\n'
  : 'User-agent: *\nDisallow: /\n';
await writeFile('dist/robots.txt', robots);
if (origin) {
  const urls = top.map(path => '<url><loc>' + escape(origin + path) + '</loc></url>').join('\n');
  await writeFile('dist/sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls + '\n</urlset>\n');
}

await restoreApprovedSite({ staging: !origin, stagingMedia });
