// Small things that come out to play when you point at a button, drawn on the 10 fps clock (tempo.ts) like
// stop-motion, in ink and red. Each kind belongs to one kind of control (see KIND_OF), so a role always has the same
// companion:
//   gasing  — a spinning top runs along the button's top edge, spinning, then wobbles on the corner
//   plane   — a paper airmail plane loops over the link and docks nose-first on its arrow
//   kite    — a little layang-layang climbs off the corner on its string and dances there
//   tarik   — teh tarik: a cup above the corner pours a long stream into a glass
// All sit above the control's top edge, never over its label. Fine pointers only; nothing under reduced motion.
import { onTen } from './tempo';

const NS = 'http://www.w3.org/2000/svg';
export type Kind = 'gasing' | 'plane' | 'kite' | 'tarik';
const ink = 'var(--ink)', red = 'var(--red)', paper = 'var(--paper)';

type Box = { l: number; t: number; r: number; b: number; w: number; h: number };
/** One frame of a kind: SVG markup for frame f (0 = the frame it appeared), in page px, round the control's box. */
type Draw = (f: number, b: Box, s: number) => string; // s: the pop-in/out scale, applied about the thing itself

const gasing: Draw = (f, b, s) => {
  // runs in from the left end of the top edge over 8 frames, then holds on the right shoulder, precessing
  const run = Math.min(1, f / 8), x = b.l + b.h * 0.5 + (b.w - b.h * 1.1) * (1 - (1 - run) ** 2), y = b.t - 1;
  const tilt = run < 1 ? 14 : Math.sin(f * 0.9) * 9;
  const stripe = f % 2; // two spin poses, swapped every frame
  return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${tilt.toFixed(1)}) scale(${(1.5 * s).toFixed(2)})">
    <ellipse cx="0" cy="1" rx="9" ry="2.2" fill="var(--rule)"/>
    <path d="M0 0L-2 -4H2Z" fill="${ink}"/>
    <path d="M-11 -12C-11 -6 -5 -3 0 -3S11 -6 11 -12C11 -17 6 -19 0 -19S-11 -17 -11 -12Z" fill="${paper}" stroke="${ink}" stroke-width="1.6"/>
    <path d="${stripe ? 'M-8 -16L-3 -4M2 -19L7 -5' : 'M-4 -18L1 -3M6 -18L10 -8'}" stroke="${red}" stroke-width="3" stroke-linecap="round"/>
    <path d="M-3 -19V-24H3V-19" fill="${ink}"/>
  </g>`;
};

const plane: Draw = (f, b, s) => {
  // a loop above the end of the link (frames 0–11), then docked on the end, bobbing
  const dockX = b.r + 14, dockY = b.t + b.h * 0.5;
  let x: number, y: number, rot: number;
  if (f < 12) {
    const a = -Math.PI / 2 + (f / 12) * Math.PI * 2, R = Math.min(22, b.h * 0.9);
    x = dockX - 6 + Math.cos(a) * R; y = b.t - R + Math.sin(a) * R * 0.8;
    rot = (a + Math.PI / 2) * 57.3;
  } else { x = dockX + Math.sin(f) * 1.5; y = dockY - 2 + (f % 2); rot = 0; }
  return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(0)}) scale(${(1.4 * s).toFixed(2)})">
    <path d="M10 0L-9 -7L-4 0L-9 7Z" fill="${paper}" stroke="${ink}" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M10 0L-4 0" stroke="${ink}" stroke-width="1.2"/>
    <path d="M-7 -5.5L-5 -3.8M-7 5.5L-5 3.8" stroke="${red}" stroke-width="2.2"/>
  </g>`;
};

const kite: Draw = (f, b, s) => {
  // climbs off the top-right corner on its string, then dances in a small figure
  const climb = Math.min(1, f / 6), ax = b.r - 6, ay = b.t + 4;
  const x = ax + 10 + climb * 18 + Math.sin(f * 0.8) * 6 * climb, y = ay - climb * 34 + Math.cos(f * 1.1) * 4 * climb;
  const bank = Math.sin(f * 0.8) * 16;
  return `<path d="M${ax} ${ay}Q${((ax + x) / 2 + 8).toFixed(1)} ${((ay + y) / 2 + 10).toFixed(1)} ${x.toFixed(1)} ${(y + 13 * s).toFixed(1)}" fill="none" stroke="${ink}" stroke-width="1.2"/>
  <g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${bank.toFixed(1)}) scale(${(1.45 * s).toFixed(2)})">
    <path d="M0 -10L8 -2L0 10L-8 -2Z" fill="${ink}"/>
    <path d="M0 -10V10M-8 -2H8" stroke="${paper}" stroke-width="1.2"/>
    <circle cx="0" cy="-2" r="2" fill="${red}"/>
    <path d="M0 10C${-3 + (f % 2) * 6} 14 ${3 - (f % 2) * 6} 17 0 21" fill="none" stroke="${ink}" stroke-width="1"/>
  </g>`;
};

const tarik: Draw = (f, b, s) => {
  // the cup rises over the right end and tips; the stream arcs down to a glass on the left of the top edge, its dashes
  // running a step each frame. The pour grows for 5 frames, then keeps pulling.
  const up = Math.min(1, f / 4), cx = b.r - 10, cy = b.t - 26 * up - 6, gx = b.r - b.w * 0.45, gy = b.t - 2;
  const pour = Math.min(1, Math.max(0, (f - 3) / 5));
  const sx = cx - 9, sy = cy - 2, mx = (sx + gx) / 2, my = Math.min(sy, gy) - 18;
  return `<g transform="translate(${cx.toFixed(1)} ${cy.toFixed(1)}) rotate(${(-48 * up).toFixed(0)}) scale(${(1.25 * s).toFixed(2)})">
      <path d="M-8 -8H8L6 8H-6Z" fill="${paper}" stroke="${ink}" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M8 -4C13 -4 13 4 7 4" fill="none" stroke="${ink}" stroke-width="1.4"/>
      <path d="M-7 -2H7" stroke="${red}" stroke-width="2"/>
    </g>
    ${pour && s >= 1 ? `<path d="M${sx.toFixed(1)} ${sy.toFixed(1)}Q${mx.toFixed(1)} ${my.toFixed(1)} ${gx.toFixed(1)} ${(gy - 12).toFixed(1)}" fill="none" stroke="${red}" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="7 5" stroke-dashoffset="${-f * 4}" pathLength="${(60 / pour).toFixed(0)}"/>` : ''}
    <g transform="translate(${gx.toFixed(1)} ${gy.toFixed(1)}) scale(${(1.25 * up * s).toFixed(2)})">
      <path d="M-7 -14H7L5 0H-5Z" fill="${paper}" stroke="${ink}" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M-6 ${(-6 - pour * 6).toFixed(1)}H6" stroke="${red}" stroke-width="2"/>
    </g>`;
};

export const KINDS: Record<Kind, Draw> = { gasing, plane, kite, tarik };
// which companion a control gets, picked in a hover lab (a fifth, a bouncing ketupat, read as a lattice at this size
// and was dropped); data-hover on an element overrides
const KIND_OF: [string, Kind][] = [['.shout', 'gasing'], ['.news__go', 'plane'], ['.btn', 'tarik'], ['.arrow', 'plane'], ['.link', 'kite']];
const POP = [0.35, 0.8, 1.15, 1], GONE = [0.75, 0.4, 0];

export function initHoverKit() {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'hoverkit');
  svg.setAttribute('aria-hidden', 'true');
  document.body.append(svg);
  const targets = [...document.querySelectorAll<HTMLElement>('.btn, .arrow, .link, .news__go, .shout, [data-hover]')]
    .filter(t => !t.closest('.mldm_overlay'));
  targets.forEach(t => {
    const g = document.createElementNS(NS, 'g');
    svg.append(g);
    let stop: (() => void) | null = null, f = 0, leaving = -1;
    const kind = (): Kind => (t.dataset.hover as Kind) || KIND_OF.find(([s]) => t.matches(s))?.[1] || 'kite';
    const step = () => {
      const r = t.getBoundingClientRect(), b = { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height };
      let s = POP[Math.min(POP.length - 1, f)];
      if (leaving >= 0) {
        if (leaving >= GONE.length) { g.innerHTML = ''; stop?.(); stop = null; return; }
        s = GONE[leaving++];
      }
      g.innerHTML = KINDS[kind()](f, b, s);
      f++;
    };
    const enter = () => { leaving = -1; if (!stop) { f = 0; stop = onTen(step); step(); } };
    const leave = () => { if (stop && leaving < 0) leaving = 0; };
    t.addEventListener('pointerenter', enter);
    t.addEventListener('pointerleave', leave);
    t.addEventListener('focusin', enter);
    t.addEventListener('focusout', leave);
  });
}
