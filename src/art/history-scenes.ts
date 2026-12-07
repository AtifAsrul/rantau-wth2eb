// One small ink scene per milestone, drawn in code (viewBox 160 x 120), until the photo-to-ink art exists.
const g = (d: string) => `<svg viewBox="0 0 160 120" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${d}</g></svg>`;
const ink = 'fill="currentColor"';

export const scenes: Record<number, string> = {
  // a kitchen table, a CRT, two mugs of teh tarik
  1998: g(`<path d="M14 92h132M24 92v20M136 92v20"/><path d="M50 40h52v40H50z" ${ink}/><path d="M56 46h40v28H56z" stroke="var(--frame-bg)"/><path d="M62 54h16M62 60h24M62 66h12" stroke="var(--frame-bg)" stroke-width="1.6"/><path d="M68 80l-6 12h28l-6-12"/><path d="M112 76h12v16h-12zM124 80c5 0 5 8 0 8"/><path d="M28 78h10v14H28z"/><path d="M116 70c-2-4 2-6 0-10M33 72c-2-4 2-6 0-10" stroke-width="1.6"/>`),
  // a borrowed hall, bunting, a homemade wau
  2001: g(`<path d="M22 108V58l50-30 50 30v50z"/><path d="M60 108V80a12 12 0 0124 0v28"/><path d="M14 60l58-36 58 36"/><path d="M30 64l8 8 8-6 8 8 8-6 8 8 8-6 8 8 8-6 8 8" stroke-width="1.6"/><path d="M134 22v34M122 30c6-5 18-5 24 0-6 4-18 4-24 0zM126 44c3 5 13 5 16 0" ${ink}/><path d="M134 56c-6 16 6 26 0 44" stroke-width="1.4" stroke-dasharray="3 4"/>`),
  // from London to the whole UK: a network of cities
  2006: g(`<path d="M92 104c-6-10 4-14-2-24s8-14 2-26 6-12 0-24" stroke-dasharray="2 6" stroke-width="1.6"/><circle cx="96" cy="100" r="7" ${ink}/><circle cx="84" cy="70" r="5"/><circle cx="70" cy="58" r="5"/><circle cx="78" cy="22" r="5"/><path d="M96 100L84 70 70 58 78 22M96 100L70 58"/><path d="M40 100h20M40 92h12" stroke-width="1.6"/>`),
  // the welfare desk: a phone with a curly cord, a lamp
  2012: g(`<path d="M20 100h120"/><path d="M58 100V86h44v14"/><path d="M60 78c0-10 40-10 40 0l-6 8H66z" ${ink}/><path d="M64 74c-4-8 6-16 16-16s20 8 16 16" stroke-width="3"/><path d="M100 92c8 0 8 6 14 6s6-6 12-6 6 6 12 6" stroke-width="1.6"/><path d="M28 100l10-40h14M38 60l-6-10h24l-6 10" /><path d="M118 40c0-8 10-8 10 0s-10 14-10 14-10-6-10-14 10-8 10 0" ${ink} transform="translate(0 -6)"/>`),
  // arrival: a suitcase on a platform, autumn leaves
  2017: g(`<path d="M10 104h140M10 112h140" /><path d="M60 58h40v44H60z" ${ink}/><path d="M72 58v-8h16v8"/><path d="M68 66v30M92 66v30" stroke="var(--frame-bg)"/><path d="M100 64l12 6v8l-12-4" /><circle cx="36" cy="34" r="3" ${ink}/><path d="M120 24c6 2 8 8 4 12-6-2-8-8-4-12zM30 60c6 2 8 8 4 12-6-2-8-8-4-12zM132 70c4 4 4 10-2 12-4-4-2-10 2-12z"/>`),
  // Rantau@Home: a video-call grid
  2020: g(`<path d="M18 16h124v88H18z"/><path d="M18 46h124M18 76h124M59 16v88M100 16v88" stroke-width="1.6"/>${[[38, 31], [80, 31], [121, 31], [38, 61], [80, 61], [121, 61], [38, 91], [80, 91]].map(([x, y]) => `<circle cx="${x}" cy="${y - 3}" r="5"/><path d="M${x - 9} ${y + 10}c2-8 16-8 18 0"/>`).join('')}<path d="M112 86h18v10h-18z" ${ink}/>`),
  // a bigger field: tents under string lights
  2023: g(`<path d="M8 22c24 14 48 14 72 0s48-14 72 0" stroke-width="1.6"/>${[20, 38, 56, 74, 92, 110, 128, 146].map((x, i) => `<circle cx="${x}" cy="${22 + (i % 4 === 0 || i % 4 === 3 ? 4 : 9)}" r="3" ${ink}/>`).join('')}<path d="M14 100l26-36 26 36zM64 100l30-42 30 42z" ${ink}/><path d="M112 100l20-26 20 26z"/><path d="M40 64v-8l8 3-8 3M94 58v-10l9 4-9 4"/><path d="M6 104h148"/>`),
  // 42 associations: a ring of nodes, one network
  2026: g(`${Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2; const x = 80 + Math.cos(a) * 44, y = 60 + Math.sin(a) * 44; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${i % 2 ? 3 : 4.5}" ${i % 3 ? '' : ink}/><path d="M80 60L${x.toFixed(1)} ${y.toFixed(1)}" stroke-width="1"/>`; }).join('')}<circle cx="80" cy="60" r="10" ${ink}/>`),
};
