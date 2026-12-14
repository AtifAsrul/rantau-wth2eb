// Small hand drawings in one pen (docs/design/line-bible.md). Each returns an SVG string; `ink` class gives it the wobble.
import { face, svg } from './faces';

const line = (w = 2.6) => `fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;
const solid = 'fill="currentColor"';
const paper = (w = 2.6) => `fill="var(--paper)" stroke="currentColor" stroke-width="${w}" stroke-linejoin="round"`;

// a loose loop drawn round a word; pathLength 1 so it can be drawn on with stroke-dashoffset
export const ring = `<svg class="ring" viewBox="0 0 200 80" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path pathLength="1" d="M168 8C120-2 40 2 12 22-8 38 6 66 50 74c46 8 118 4 140-16 16-16 4-42-30-50-30-6-64-4-86 2"/></svg>`;

// gasing, side view, after Shane's reference: a pear-shaped body with red rings, a button knob on the rounded dome
// and a long steel nail. Drawn in mm of the 3D spec (70 mm across); 0,0 is the widest point, the nail's point at 0,72.
const GASING_BODY = 'M3.2 46C14 36 30 20 35 2C36-4 32-10 22-12.5C16-13.6 12-14 9.5-14H-9.5C-12-14-16-13.6-22-12.5C-32-10-36-4-35 2C-30 20-14 36-3.2 46Z';
// the spec's five rings (heights 33-77.5 mm), as y here; each drawn as a thick curve bowing towards the viewer
const GASING_RINGS = [[39, 34], [29, 23.5], [18.5, 13], [8.5, 3.5], [-1, -5.5]];
const gasingSide = (wound = false, id = 'g') => `<g>
  <path ${solid} d="M-1.8 46h3.6v22l-1.8 4-1.8-4z"/>
  <clipPath id="gasing-${id}"><path d="${GASING_BODY}"/></clipPath>
  <path ${paper()} d="${GASING_BODY}"/>
  <g clip-path="url(#gasing-${id})">${GASING_RINGS.map(([a, b]) => `<path fill="var(--red)" d="M-40 ${a}Q0 ${a + 7} 40 ${a}V${b}Q0 ${b + 7}-40 ${b}Z"/>`).join('')}</g>
  <path ${line()} d="${GASING_BODY}"/>
  <path ${paper()} d="M-9.5-14C-10-18-7-20.6 0-20.6S10-18 9.5-14Z"/>
  ${wound ? `<path ${line(1.8)} d="M-14 33Q0 38 14 33M-20 26Q0 32 20 26M-25 19Q0 26 25 19"/>` : ''}
</g>`;

// the gasing on its own, for About before the 3D one loads (and for reduced motion)
export const gasing2d = svg(`<g transform="translate(40 24)">${gasingSide(false, 'about')}</g>`, 'ink', '0 0 80 100');

// hero: a student winding a gasing, the string running up to the hand
export const hero = svg(`
  <g transform="translate(40 30) scale(1.55)">${face({ hair: 'spiky', age: 'young' })}</g>
  <path ${line()} d="M68 214c-6 34-8 62-6 86M192 214c6 34 8 62 6 86"/>
  <path ${paper()} d="M178 226c42-22 82-58 110-98 6-9 19-3 15 7-26 42-70 82-114 108"/>
  <path ${paper()} d="M288 128c-6-10-2-22 8-25s19 5 17 16-13 17-25 9z"/>
  <path ${line(2)} d="M310 120c18 14 26 40 28 70"/>
  <g transform="translate(340 222) rotate(-8) scale(.82)">${gasingSide(true, 'hero')}</g>
  <path ${line(1.8)} d="M370 120l12-6M372 136l14 0M368 104l10-10"/>
`, 'ink', '0 0 420 300');

// footer: an anak rantau under an umbrella in British rain, waving back
export const footerArt = svg(`
  <path ${line(1.8)} d="M30 20l-8 22M70 10l-8 22M250 18l-8 22M290 34l-8 22M40 80l-8 22M300 96l-8 22M20 140l-8 22"/>
  <path ${solid} d="M80 96C96 44 220 44 236 96c-14-8-28-8-40 0-12-8-28-8-40 0-12-8-26-8-40 0-12-8-24-8-36 0Z"/>
  <path ${line()} d="M158 52v-12M158 96v78c0 8-10 8-10 0"/>
  <g transform="translate(96 104) scale(.95)">${face({ hair: 'crop' })}</g>
  <path ${paper()} d="M196 210c10-26 24-52 34-74 4-8 14-4 12 4-6 24-18 52-30 76"/>
  <path ${paper()} d="M232 132c-2-10 4-18 12-18s12 10 8 18-14 8-20 0z"/>
  <path ${paper()} d="M250 180h44v38h-44z"/><path ${line()} d="M262 180v-12h20v12M258 222a6 6 0 1 0 0.1 0M288 222a6 6 0 1 0 0.1 0"/>
`, 'ink', '0 0 320 240');

// the four commitments, from each icon_hint
export const doodles: Record<string, string> = {
  Connect: svg(`<path ${line(3)} d="M20 40a16 16 0 1 1 32 0a16 16 0 1 1-32 0M44 40a16 16 0 1 1 32 0a16 16 0 1 1-32 0"/><circle ${solid} cx="48" cy="40" r="4"/>`, 'ink', '0 0 96 80'),
  Support: svg(`<path ${solid} d="M48 34c-6-12-24-8-20 6 3 10 20 20 20 20s17-10 20-20c4-14-14-18-20-6z"/><path ${line(3)} d="M10 64c14-4 22 4 36 4h22c6 0 6-8 0-8H50M10 74c18 0 30 2 46 0l26-14c6-3 2-10-4-8l-16 6"/>`, 'ink', '0 0 96 80'),
  Celebrate: svg(`<path ${line(3)} d="M48 6v58M24 22c10-8 38-8 48 0-10 6-38 6-48 0z"/><path ${solid} d="M30 40c6 10 30 10 36 0-6 4-30 4-36 0zM40 56h16l-8 12z"/><path ${line(2)} d="M48 64c-10 8 6 12-4 18"/>`, 'ink', '0 0 96 84'),
  'Give back': svg(`<path ${line(3)} d="M48 74V36M48 50c-14 0-22-10-22-22 14 0 22 10 22 22zM48 42c12 0 20-8 20-20-12 0-20 8-20 20M20 74h56"/><path ${line(3)} d="M80 50V18M70 28l10-10 10 10"/>`, 'ink', '0 0 100 80'),
};

// tingkat (tiffin carrier) tiers: a lid with its carry handle, and one enamel tier
export const tingkatLid = svg(`<path ${line(3)} d="M60 50V22c0-18 80-18 80 0v28"/><path ${solid} d="M54 46h10v12H54zM136 46h10v12h-10z"/><path ${paper(3)} d="M20 76c0-14 160-14 160 0v6H20z"/><path ${paper(3)} d="M92 62c0-8 16-8 16 0"/>`, 'ink tier-art', '0 0 200 86');
export const tingkatTier = svg(`<path ${paper(3)} d="M18 4h164l-6 50c-1 8-6 12-14 12H38c-8 0-13-4-14-12z"/><path ${line(2.2)} d="M22 22h156"/><path ${solid} d="M8 10h12v10H8zM180 10h12v10h-12z"/><circle ${solid} cx="100" cy="38" r="5"/><circle ${solid} cx="74" cy="40" r="3"/><circle ${solid} cx="126" cy="40" r="3"/>`, 'ink tier-art', '0 0 200 70');

// teh tarik: the jug (its pouring lip at 0,0, so it can be placed and tilted about the lip) and the glass below
export const tehJug = `<g transform="translate(8 4)"><path ${paper(3)} d="M0 0h50v66q0 6-6 6H6q-6 0-6-6z"/><path ${paper(3)} d="M0 4-8-4 0 0"/><path ${line(3)} d="M50 12c18 0 18 36 0 36M10 14v44" /></g>`;
export const tehGlass = `<path ${paper(3)} d="M40 320h60l-7 100q0 6-6 6H53q-6 0-6-6z"/><path ${solid} d="M45 352h50l-5 64q0 4-4 4H54q-4 0-4-4z"/><path ${line(2.2)} d="M48 344c6-5 10 1 16-4s10 1 16-4 10 1 14-2"/>`;
