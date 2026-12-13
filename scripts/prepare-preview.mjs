// Prepare a new, separate overlay. Never write to a Lovable project or publish.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { loadEnv } from 'vite';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const env = loadEnv('production', process.cwd(), 'VITE_');
if (env.VITE_SITE_URL?.trim() || env.VITE_STAGING_DESTINATION_MEDIA === 'false')
  throw new Error('Preview requires a blank site URL and destination media enabled.');
const test = process.argv.includes('--test');
if (!test && (env.VITE_SUPABASE_URL !== 'https://jvbjfodfqtyubnuocbsd.supabase.co' ||
    !env.VITE_SUPABASE_PUBLISHABLE_KEY?.startsWith('sb_publishable_')))
  throw new Error('Set the staging project URL and its browser publishable key.');
if (!test && git('status', '--porcelain')) throw new Error('Commit the exact source before preparing a preview.');
const revision = git('rev-parse', 'HEAD');
const output = 'preview-output/preview-' + (test ? 'test' : revision.slice(0,12));
const site = join(output, 'src/site');
const pages = Object.create(null);
const files = (await readdir('dist', { recursive:true, withFileTypes:true }))
  .filter(item => item.isFile()).map(item => join(item.parentPath, item.name).slice(5).replaceAll('\\','/')).sort();
if (!files.includes('index.html') || !files.includes('ask.html')) throw new Error('Run a complete build first.');
const digest = createHash('sha256');
await mkdir('preview-output', {recursive:true});
await mkdir(output);
await mkdir(site, {recursive:true});
for (const file of files) {
  const input = join('dist', file);
  const dest = file === 'index.html' ? join(site, 'home.html') : join(output, 'public', file);
  const bytes = await readFile(input);
  digest.update(file + '\0').update(createHash('sha256').update(bytes).digest());
  if (file.endsWith('.html')) {
    const html = bytes.toString('utf8');
    if (!html.includes('content="noindex')) throw new Error('Indexable preview page: ' + file);
    if (file.endsWith('/index.html')) pages['/' + file.slice(0,-10)] = html;
  }
  await cp(input, dest);
  if (!bytes.equals(await readFile(dest))) throw new Error('Copy mismatch: ' + file);
}
for (const route of ['/services/', '/contact/', '/visa-finder/', '/travel-essentials/', '/workspace/', '/account/', '/enquire/']) {
  if (!pages[route]) throw new Error('Missing directory page: ' + route);
}
await writeFile(join(site,'staged-directory-pages.json'), JSON.stringify(pages));
const record = {
  repository:'Doshi59/SGVisa', branch:git('branch','--show-current'), revision: test ? 'test-only' : revision,
  build:'npm run prepare:preview', node:process.versions.node, outputFiles:files.length,
  directoryPages:Object.keys(pages).length, contentSha256:digest.digest('hex'),
  settings:{ VITE_SITE_URL:'', VITE_STAGING_DESTINATION_MEDIA:true }
};
await writeFile(join(site,'staging-build.json'), JSON.stringify(record,null,2) + '\n');
console.log('Verified', record.outputFiles, 'files and', record.directoryPages, 'directory routes in', output);
