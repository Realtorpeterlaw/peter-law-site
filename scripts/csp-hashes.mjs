#!/usr/bin/env node
/**
 * Script lock-down (runs after the build).
 * The site-wide Content-Security-Policy header in vercel.json still allows inline scripts
 * ('unsafe-inline'), because a static header cannot know each page's scripts. This step adds,
 * at the top of every page's <head>, a second policy that allows ONLY the exact inline scripts
 * the page shipped with (by SHA-256 hash) plus the site's own and Vercel Analytics scripts.
 * Browsers enforce both policies, so any injected or altered inline script is blocked.
 * Hashes are recomputed on every build, so editing a script never needs a manual update.
 */
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join, resolve } from 'node:path';
import { existsSync } from 'node:fs';

// On Vercel the Astro adapter has already copied dist/ to .vercel/output/static (what actually gets served),
// so both copies are updated.
const ROOTS = [resolve('dist'), resolve('.vercel/output/static')].filter((d) => existsSync(d));
const SOURCES = ["'self'", 'https://va.vercel-scripts.com'];
const walk = async (d) => (await Promise.all((await readdir(d, { withFileTypes: true }))
  .map((e) => e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]))).flat();

let pages = 0, scripts = 0;
for (const ROOT of ROOTS) for (const file of (await walk(ROOT)).filter((f) => f.endsWith('.html'))) {
  let html = await readFile(file, 'utf8');
  if (html.includes('<meta http-equiv="Content-Security-Policy"')) continue;   // already done
  const hashes = new Set();
  for (const m of html.matchAll(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g)) {
    if (/type="application\/(ld\+)?json"/.test(m[1])) continue;      // data, never executed
    hashes.add(`'sha256-${createHash('sha256').update(m[2], 'utf8').digest('base64')}'`);
  }
  const policy = `script-src ${[...SOURCES, ...hashes].join(' ')}; object-src 'none'; base-uri 'self'`;
  const meta = `<meta http-equiv="Content-Security-Policy" content="${policy}">`;
  // must come before the first script, so put it straight after <meta charset>
  const at = html.search(/<meta charset[^>]*>/i);
  if (at < 0) continue;
  const end = html.indexOf('>', at) + 1;
  html = html.slice(0, end) + meta + html.slice(end);
  await writeFile(file, html);
  pages++; scripts += hashes.size;
}
console.log(`Script lock-down: ${pages} pages in ${ROOTS.length} output folder(s), ${scripts} inline scripts allowed by hash`);
