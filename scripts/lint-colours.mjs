// Colour rule: no raw colour codes (#hex) in component or page styles.
// Every colour comes from a named token in src/styles/theme.css, the only place hex values may live.
// Runs before every build (npm run build), so a stray colour stops the deploy and the live site stays as it is.
// Allowed: src/styles/theme.css (the tokens), src/map/neighborhood-map.css (the map's own stylesheet,
// incl. the Leaflet library), and @media print blocks (print is forced black on white).
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.join(process.cwd(), 'src');
const ALLOW = new Set(['styles/theme.css', 'map/neighborhood-map.css']);
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);

function dropPrint(css) {
  let out = '', i = 0;
  while (true) {
    const j = css.indexOf('@media print', i);
    if (j < 0) return out + css.slice(i);
    out += css.slice(i, j);
    let k = css.indexOf('{', j), depth = 0;
    for (; k < css.length; k++) { if (css[k] === '{') depth++; else if (css[k] === '}' && --depth === 0) break; }
    i = k + 1;
  }
}

const problems = [];
for (const file of walk(ROOT).filter((f) => /\.(css|astro)$/.test(f))) {
  const rel = path.relative(ROOT, file).replace(/\\/g, '/');
  if (ALLOW.has(rel)) continue;
  const src = fs.readFileSync(file, 'utf8');
  const chunks = rel.endsWith('.css')
    ? [src]
    : [...src.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1])
        .concat([...src.matchAll(/style="([^"]*)"/g)].map((m) => m[1]));
  for (const chunk of chunks) {
    const css = dropPrint(chunk.replace(/\/\*[\s\S]*?\*\//g, ''));
    for (const m of css.matchAll(/#[0-9a-fA-F]{3,8}\b/g)) {
      const before = css.slice(Math.max(0, m.index - 60), m.index);
      if (!/[:\s,(]$/.test(before)) continue;           // only colour values, not ids in selectors
      if (/[{};]\s*[.#\w-]*$/.test(before) && !/:/.test(before.split(/[{};]/).pop())) continue;
      problems.push(`${rel}: ${m[0]}  …${before.split(/[{};]/).pop().trim()}${m[0]}`);
    }
  }
}
if (problems.length) {
  console.error(`Colour rule: ${problems.length} raw colour code(s) outside src/styles/theme.css. Use a token instead:`);
  for (const p of problems) console.error('  ' + p);
  process.exit(1);
}
console.log('Colour rule: OK (no raw colour codes outside theme.css)');
