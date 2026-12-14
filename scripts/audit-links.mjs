// Run against the whole generated website, including legacy article and alias pages.
import { readdir, readFile } from 'node:fs/promises';
const pages = (await readdir('dist', { recursive: true })).filter(path => path.endsWith('.html'));
if (!pages.length) throw Error('Build the website before auditing links');
const exceptions = new Set(['wa.me','www.google.com','commons.wikimedia.org','creativecommons.org','www.flickr.com']);
const unexpected = new Set();
for (const file of pages) {
  const html = await readFile('dist/' + file, 'utf8');
  for (const match of html.matchAll(/<a\b[^>]*?\bhref\s*=\s*["']((?:https?:)?\/\/[^"']+)["']/gi)) {
    const url = new URL(match[1], 'https://sgvisa.lovable.app');
    if (!exceptions.has(url.hostname) && url.origin !== process.env.VITE_SITE_URL)
      unexpected.add(file + ' → ' + url.hostname);
  }
}
if (unexpected.size) throw Error([...unexpected].slice(0,20).join('\n'));
console.log('Checked outbound anchors in', pages.length, 'HTML files');
