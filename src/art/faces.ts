// Plain pencil sketches: one weight of line, no fills, a dozen strokes per face, slightly uneven like a quick
// drawing (Shane: "super plain sketches"). Every face is our own fictional cast. viewBox 0 0 120 120.
export type Hair = 'spiky' | 'side' | 'bob' | 'long' | 'tudung' | 'wavy' | 'crop';
export interface Face { hair: Hair; glasses?: boolean; tache?: boolean; beard?: boolean; earrings?: boolean; tie?: boolean; age?: 'young' | 'mid' }

const pen = 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"';
const dot = 'fill="currentColor"';

const hair: Record<Hair, string> = {
  crop: 'M41 47C40 31 49 24 60 24C72 24 80 31 79 46M45 37C53 33 66 33 75 37',
  side: 'M41 49C38 31 50 22 62 23C74 24 82 33 79 48M51 26C56 34 66 37 78 39',
  spiky: 'M41 46L43 32L48 36L51 25L56 33L60 22L64 32L69 25L72 35L77 31L79 46',
  wavy: 'M41 48C36 40 42 34 44 30C44 24 52 21 56 23C60 19 68 21 70 25C77 25 81 32 79 38C82 42 80 46 79 48',
  bob: 'M40 64C34 36 46 22 60 22C74 22 86 36 80 64M43 38C51 33 66 32 77 37',
  long: 'M40 50C36 30 48 21 60 21C72 21 84 30 80 50C82 68 84 82 81 92M40 50C38 68 36 82 39 92M45 36C52 31 66 31 75 35',
  tudung: '',
};

export function face(o: Face): string {
  const t = o.hair === 'tudung';
  const out: string[] = [];
  // shoulders, neck, head: the head a little uneven, as drawn
  out.push(`<path ${pen} d="M22 120C26 101 41 93 60 93S94 101 98 120"/>`);
  if (t) {
    out.push(`<path ${pen} d="M60 21C39 21 31 44 33 64C35 84 26 99 22 120M60 21C81 21 89 44 87 64C85 84 94 99 98 120"/>`);
    out.push(`<path ${pen} d="M41 54C40 38 49 31 60 31C71 31 80 38 79 54C78 70 70 80 60 80C50 80 42 70 41 54Z"/>`);
  } else {
    out.push(`<path ${pen} d="M54 79V91M66 79V91"/>`);
    out.push(`<path ${pen} d="M60 27C73 27 81 38 80 52C79 67 71 79 60 79C49 79 41 67 40 52C40 39 47 27.5 60 27Z"/>`);
    out.push(`<path ${pen} d="${hair[o.hair]}"/>`);
    out.push(`<path ${pen} d="M40 53c-4-1-5 7-1 8M80 53c4-1 5 7 1 8"/>`);
    if (o.tie) out.push(`<path ${pen} d="M57 94l3 4 3-4M60 98v14"/>`);
  }
  // brows, eyes, nose, mouth
  out.push(`<path ${pen} d="M48 46q4-2 8 0M64 46q4-2 8 0"/>`);
  out.push(`<circle ${dot} cx="52" cy="52" r="1.8"/><circle ${dot} cx="68" cy="52" r="1.8"/>`);
  out.push(`<path ${pen} d="M60 55q-3 7 1 8M54 68q6 4 12 0"/>`);
  if (o.age === 'mid') out.push(`<path ${pen} stroke-width="1.2" d="M47 56l-3 1M73 56l3 1"/>`);
  if (o.tache) out.push(`<path ${pen} d="M54 65q6-3 12 0"/>`);
  if (o.beard) out.push(`<path ${pen} d="M43 62C45 78 75 78 77 62M52 74q8 4 16 0"/>`);
  if (o.glasses) out.push(`<path ${pen} d="M46 52a6 6 0 1 0 12 0a6 6 0 1 0-12 0M62 52a6 6 0 1 0 12 0a6 6 0 1 0-12 0M58 51q2-1 4 0"/>`);
  if (o.earrings) out.push(`<circle ${pen} cx="40" cy="64" r="1.8"/><circle ${pen} cx="80" cy="64" r="1.8"/>`);
  return out.join('');
}

export const svg = (inner: string, cls = 'ink', box = '0 0 120 120') => `<svg class="${cls}" viewBox="${box}" aria-hidden="true" focusable="false">${inner}</svg>`;
