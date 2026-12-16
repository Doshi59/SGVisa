// Run against the whole generated website, including legacy article and alias pages.
import { readdir, readFile } from 'node:fs/promises';
const files = new Set((await readdir('dist', { recursive: true })).map(path => path.replaceAll('\\', '/')));
const pages = [...files].filter(path => path.endsWith('.html'));
if (!pages.length) throw Error('Build the website before auditing links');
const exceptions = new Set(['wa.me','www.google.com','commons.wikimedia.org','creativecommons.org','www.flickr.com']);
const unexpected = new Set();
for (const file of pages) {
  const html = await readFile('dist/' + file, 'utf8');
  const markup = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
  const base = new URL(/<base href="\/"/i.test(markup) ? '/' : file, 'https://local.invalid/');
  for (const [, href] of markup.matchAll(/<(?:a|img|link)\b[^>]*?\s(?:href|src)\s*=\s*["']([^"']+)["']/gi)) {
    const target = new URL(href, base);
    if (target.origin !== base.origin) continue;
    const path = decodeURI(target.pathname.slice(1));
    if (!files.has(!path || path.endsWith('/') ? path + 'index.html' : path))
      unexpected.add(file + ' → ' + target.pathname);
  }
  for (const match of html.matchAll(/<a\b[^>]*?\bhref\s*=\s*["']((?:https?:)?\/\/[^"']+)["']/gi)) {
    const url = new URL(match[1], 'https://sgvisa.lovable.app');
    if (!exceptions.has(url.hostname) && url.origin !== process.env.VITE_SITE_URL)
      unexpected.add(file + ' → ' + url.hostname);
  }
}
if (unexpected.size) throw Error([...unexpected].slice(0,20).join('\n'));
console.log('Checked internal destinations and outbound anchors in', pages.length, 'HTML files');
