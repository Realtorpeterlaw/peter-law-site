// Writes src/data/sitemap-lastmod.json: the date each page's content last changed, from git history.
// Used by the sitemap (astro.config.mjs) for <lastmod>. Run after changing pages:  npm run lastmod
// A page's date = the newest git commit touching the page file or a content component it imports
// (shared header/footer/layout files are ignored, so a menu tweak does not re-date every page).
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const PAGES = path.join(ROOT, 'src/pages');
const SHARED = /(Header|Footer|TopBar|CTASection|BaseLayout|Logo|ContactPopup|ThemeToggle|LanguageSwitcher)/;
if (execSync('git rev-parse --is-shallow-repository').toString().trim() === 'true') {
  console.error('Shallow clone: git history is incomplete, so dates would be wrong. Not writing.'); process.exit(1);
}
const gitDate = (f) => execSync(`git log -1 --format=%cI -- "${f}"`).toString().trim();
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const out = {};
for (const file of walk(PAGES).filter((f) => /\.(astro|md|mdx)$/.test(f)).sort()) {
  let route = '/' + path.relative(PAGES, file).replace(/\\/g, '/').replace(/\.(astro|md|mdx)$/, '').replace(/(^|\/)index$/, '');
  route = route.replace(/\/$/, '') || '/';
  const src = fs.readFileSync(file, 'utf8');
  const deps = [...src.matchAll(/import\s+\w+\s+from\s+['"](\.[^'"]+\.astro)['"]/g)]
    .map((m) => path.resolve(path.dirname(file), m[1]))
    .filter((p) => !SHARED.test(path.basename(p)) && fs.existsSync(p));
  const dates = [file, ...deps].map(gitDate).filter(Boolean).sort();
  if (dates.length) out[route] = dates[dates.length - 1];
}
fs.writeFileSync(path.join(ROOT, 'src/data/sitemap-lastmod.json'), JSON.stringify(out, null, 1) + '\n');
console.log(`sitemap-lastmod.json: ${Object.keys(out).length} pages`);
