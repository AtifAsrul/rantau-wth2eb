// Asserts every public string in content.json appears as text in the built page.
import { readFileSync } from 'node:fs';

const SKIP_KEYS = new Set(['href', 'image_prompt', 'image_prompts', 'avatar_prompt', 'icon_hint', 'brand_suggestions', 'start', 'end']);
const content = JSON.parse(readFileSync(new URL('../content.json', import.meta.url), 'utf8'));
const html = readFileSync(process.argv[2] ?? new URL('../dist/index.html', import.meta.url), 'utf8');

const decode = s => s
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
  .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
const norm = s => s.replace(/\s+/g, ' ').trim();
const text = norm(decode(html
  .replace(/<script[\s\S]*?<\/script>/gi, ' ')
  .replace(/<style[\s\S]*?<\/style>/gi, ' ')
  // inline emphasis (utils/emph.ts) sits inside a sentence: drop it without a space, ring drawing included
  .replace(/<svg class="ring"[\s\S]*?<\/svg>/gi, '')
  .replace(/<\/?(mark|em)\b[^>]*>/gi, '')
  .replace(/<[^>]+>/g, ' ')));

const leaves = [];
(function walk(o, path) {
  if (Array.isArray(o)) return o.forEach((v, i) => walk(v, `${path}[${i}]`));
  if (o && typeof o === 'object') {
    for (const [k, v] of Object.entries(o)) if (!k.startsWith('_') && !SKIP_KEYS.has(k)) walk(v, path ? `${path}.${k}` : k);
    return;
  }
  leaves.push([path, norm(String(o))]);
})(content, '');

const missing = leaves.filter(([, v]) => !text.includes(v));
const pct = ((leaves.length - missing.length) / leaves.length * 100).toFixed(1);
for (const [p, v] of missing) console.log(`MISSING ${p}: ${v.slice(0, 90)}`);
console.log(`${leaves.length - missing.length}/${leaves.length} content fields present (${pct}%)`);
const label = 'Demo content — fictional organisation';
if (!text.includes(label)) { console.log(`MISSING demo label: ${label}`); process.exitCode = 1; }
if (missing.length) process.exitCode = 1;
