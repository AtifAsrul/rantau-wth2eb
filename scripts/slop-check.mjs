// Fails when the built page shows the "AI design slop" tells we ruled out (docs/design/line-bible.md).
// Usage: node scripts/slop-check.mjs [file]   (default dist/index.html; CSS is inlined there)
import { readFileSync } from 'node:fs';

const file = process.argv[2] ?? new URL('../dist/index.html', import.meta.url);
const src = readFileSync(file, 'utf8');
const content = JSON.parse(readFileSync(new URL('../content.json', import.meta.url), 'utf8'));
const css = [...src.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m => m[1]).join('\n').replace(/\/\*[\s\S]*?\*\//g, '') || src.replace(/\/\*[\s\S]*?\*\//g, '');
const html = src.replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/g, '');
const text = (s, gap = ' ') => s.replace(/<[^>]+>/g, gap).replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();

// supplied copy keeps its own punctuation, so headings that are content strings are exempt from the full-stop rule
const strings = new Set();
(function walk(v) { if (typeof v === 'string') strings.add(v.trim()); else if (v && typeof v === 'object') Object.values(v).forEach(walk); })(content);

// the speech balloon is the one bordered shape we allow (a quote is a balloon in a comic); the menu's Back chevron is
// a control's icon drawn with two borders (motion-library drawer menu, kept as shipped)
const BORDER_OK = /balloon|mldm_back_icon|pre__|val-card|deck-card|fest-card|zone__btn|tix|dlg__in|bento|\.b\[/; // v5.3: the Key Facts bento is a ruled editorial grid on purpose (Shane's reel brief) // Figma v5 cards (values, committee deck, festival hub, tickets) are outlined on purpose // pre__: the intro's crop handles, after the reel's UI annotations
// italic is for Malay words in <em> and pencil marginal notes only (v4 rule 12), plus the italic face that serves them
const ITALIC_OK = /^(em|\.note|@font-face)$/;
const hits = [];
const flag = (rule, what) => hits.push(`${rule}: ${what}`);

for (const [, sel, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
  const s = sel.trim();
  if (/text-transform:\s*uppercase/.test(body)) flag('ALL CAPS', s);
  if (/font-style:\s*italic|font:\s*italic/.test(body) && !ITALIC_OK.test(s)) flag('italics', s);
  if (/monospace|Plex Mono|ui-monospace/.test(body)) flag('mono font', s);
  // v5 (Figma): display type is tracked tight (-0.03em) on purpose, so negative kerning is allowed
  if (/(linear|radial|conic)-gradient\(/.test(body)) flag('gradient / dithering', s);
  if (/color-mix\(/.test(body)) flag('colour shades', s);
  for (const [, v] of body.matchAll(/(?:^|;)\s*opacity:\s*([\d.]+)/g)) if (+v > 0 && +v < 1) flag('opacity shade', `${s} (${v})`);
  // v5 (Figma): pill buttons are part of the design system, so the pill rule is retired
  for (const [, prop, v] of body.matchAll(/(?:^|;)\s*(border(?:-(?!radius)[a-z-]+)?|outline):\s*([^;]+)/g)) {
    if (!/^(0|none)\b/.test(v.trim()) && !/:focus/.test(s) && !BORDER_OK.test(s)) flag('bordered container / divider', `${s} { ${prop}: ${v.trim()} }`);
  }
}
const visible = text(html);
for (const m of visible.matchAll(/\(0\d\)|\b[A-Z] — 0\d\b/g)) flag('section numbering / code breadcrumb', m[0]);
for (const [, , inner] of html.matchAll(/<h([1-4])[^>]*>([\s\S]*?)<\/h\1>/g)) {
  const t = text(inner, ''); // inline markup inside a heading (the drawn ring) adds no space
  void t; // v5 (Figma): full stops in titles are allowed
}
for (const tag of ['<i>', '<i ']) if (html.includes(tag)) flag('italics', tag);
const faces = new Set([...css.matchAll(/@font-face\{[^}]*font-family:\s*['"]?([^;'"]+)/g)].map(m => m[1]));
if (faces.size > 2) flag('too many typefaces', [...faces].join(', '));

hits.forEach(h => console.log('  ✗', h));
console.log(`${hits.length} slop hit(s) in ${typeof file === 'string' ? file : 'dist/index.html'} · typefaces: ${[...faces].join(', ') || 'n/a'}`);
process.exitCode = hits.length ? 1 : 0;
