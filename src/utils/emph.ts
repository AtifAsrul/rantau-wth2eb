// Emphasis for long copy, so a paragraph reads with a voice: a few phrases marked one of three ways.
//   hl   — a navy block with paper text, wiped on left to right as it comes on screen (v5.ts initEmphasis)
//   red  — the phrase in red
//   ring — the phrase circled by a pen ring that draws itself (scribble.ts)
// The text stays the content.json string: only tags are added round whole phrases, so check-content still finds it
// (it drops these inline tags without a space, see scripts/check-content.mjs).
export type Mark = [phrase: string, kind: 'hl' | 'red' | 'ring'];

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const RING = [
  'M168 9C120-2 40 2 12 22-8 38 6 66 50 74c46 8 118 4 140-16 16-16 4-42-30-50-30-6-64-4-86 2',
  'M30 14C70 0 160 2 186 26c18 18-4 44-56 50C70 82 8 70 6 44 4 22 50 8 104 6c30-1 52 2 68 8',
];

/** HTML for `text` with each phrase in `marks` wrapped (first match only). Throws at build if a phrase is missing,
 *  so an edit to content.json can't silently drop an emphasis. */
export function emph(text: string, marks: Mark[] = []): string {
  let out = esc(text);
  marks.forEach(([phrase, kind], i) => {
    const p = esc(phrase), at = out.indexOf(p);
    if (at < 0) throw new Error(`emph: "${phrase}" not found in "${text.slice(0, 60)}…"`);
    const ring = `<svg class="ring" viewBox="0 0 200 80" preserveAspectRatio="none" aria-hidden="true" focusable="false" data-scribble><path pathLength="1" d="${RING[i % 2]}"/></svg>`;
    const wrapped = kind === 'hl' ? `<mark class="hl" data-hl>${p}</mark>`
      : kind === 'red' ? `<em class="em-red">${p}</em>`
      : `<em class="ringed em-ring">${ring}${p}</em>`;
    out = out.slice(0, at) + wrapped + out.slice(at + p.length);
  });
  return out;
}
