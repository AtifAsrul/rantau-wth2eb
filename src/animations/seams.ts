// How one section hands over to the next as you scroll, after kopp's reel of page transitions that don't feel
// generated. Each section declares its entrance with data-seam, and the hand-over takes one screen of scroll:
//   bend      — the new page rises laid back from the bottom of the screen, flattening as it lands (About, Festival)
//   box       — its first screen, in miniature in a rounded box in the middle, grows to fill the screen (History, Programme)
//   diagonal  — a slanted edge wipes it on across the screen while its title comes into focus (Vision, Join)
//   stack     — it slides up over the last one as a fresh sheet with rounded corners (Committee, the footer)
//   clear     — a stack whose sheet stays see-through, for Highlights: its first screen is the 3D tin, drawn behind the
//               page, so the old section is cut off above the rising edge instead, and the 3D world does the same
// On wide screens driven by Lenis the old section is held still for that screen (it shrinks a little and darkens
// under a navy veil) while the new one arrives over it; box and diagonal also hold the new one at the top of the
// screen, so the box grows and the edge wipes over a still picture. On touch, where the browser scrolls and a held
// section would shake, only the new section's own effect plays.
// Only transforms, clips and a veil, never layout. ScrollTrigger measures with every seam style removed
// (refreshInit) and they come back after it (refresh): a transform on a tall section while it measures throws
// every trigger inside it off (it once froze the festival's whole 3D run). Reduced motion: main.ts never calls this.
import { gsap, ScrollTrigger } from './scroll';

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const io = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

type Seam = { kind: string; sec: HTMLElement; prev: HTMLElement | null; st: ScrollTrigger; kids: HTMLElement[]; title: HTMLElement | null; h: number };
const seams: Seam[] = [];
let measuring = false;
// where the clear seam's edge is, for the 3D world: section id → the band of the screen it may draw in
const clips = new Map<string, [number, number]>();
/** the band of the viewport (top, bottom px) the 3D object of this section may draw in, or null for all of it */
export const seamClip = (id: string) => clips.get(id) ?? null;

const PROPS = ['transform', 'transformOrigin', 'translate', 'scale', 'clipPath', 'background', 'mixBlendMode', 'zIndex'] as const;
function clear(el: HTMLElement) {
  PROPS.forEach(p => { el.style[p] = ''; });
  el.style.removeProperty('--veil');
  el.classList.remove('seam-out');
}

export function initSeams() {
  // read live: a window resized across 900px, or a laptop docked to a touch screen, changes mode at the next refresh
  const desk = matchMedia('(min-width: 900px) and (hover: hover) and (pointer: fine)');
  let hold = desk.matches;
  desk.addEventListener('change', () => { hold = desk.matches; ScrollTrigger.refresh(); });
  document.querySelectorAll<HTMLElement>('[data-seam]').forEach(sec => {
    // the sheet it lands on: the section before it, skipping the scripts Astro puts after some sections (the footer
    // follows <main>, so its sheet is main's last section)
    const secs = [...document.querySelectorAll<HTMLElement>('main > section, body > footer')];
    const prev = secs[secs.indexOf(sec) - 1] ?? null;
    const s = {
      kind: sec.dataset.seam!, sec, prev, h: sec.offsetHeight,
      kids: [...sec.querySelectorAll<HTMLElement>(':scope > .wrap > *, :scope > .wrap')].slice(0, 6),
      title: sec.querySelector<HTMLElement>('h2, h3'),
    } as Seam;
    // one screen: from the new section's top at the bottom of the screen to its top at the top (or, for a section
    // shorter than the screen, the end of the page)
    s.st = ScrollTrigger.create({
      trigger: sec, start: 'top bottom',
      end: () => (sec.offsetHeight < innerHeight ? 'bottom bottom' : 'top top'),
      onUpdate: st => { if (!measuring) paint(s, st.progress, hold); },
    });
    seams.push(s);

    // the songket band, where a section has one, is woven in tile by tile (40px tiles), like a shuttle passing
    const band = sec.querySelector<HTMLElement>('[data-songket]');
    if (band) gsap.fromTo(band, { clipPath: 'inset(0 100% 0 0)' }, {
      clipPath: 'inset(0 0% 0 0)', duration: 1.1, ease: `steps(${Math.max(8, Math.ceil(band.offsetWidth / 40))})`,
      scrollTrigger: { trigger: band, start: 'top 92%', once: true },
    });
    // every seam ends the same way: the section's first block rises out of a mask
    const first = sec.querySelector<HTMLElement>('[data-seam-in]');
    if (first) gsap.from(first.children, {
      yPercent: 40, autoAlpha: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08,
      scrollTrigger: { trigger: first, start: 'top 85%', once: true },
    });
  });

  ScrollTrigger.addEventListener('refreshInit', () => {
    measuring = true;
    seams.forEach(s => { clear(s.sec); if (s.prev) clear(s.prev); s.kids.forEach(k => { k.style.translate = ''; }); if (s.title) s.title.style.filter = ''; });
    clips.clear();
  });
  ScrollTrigger.addEventListener('refresh', () => {
    measuring = false;
    // in page order, so a section that is both arriving and leaving ends up with the leaving styles (it is the one
    // being covered)
    seams.forEach(s => { s.h = s.sec.offsetHeight; });
    seams.forEach(s => paint(s, s.st.progress, hold));
  });
}

function paint(s: Seam, p: number, hold: boolean) {
  const { sec, prev, kind } = s;
  const on = p > 0 && p < 1;
  const vh = innerHeight, vw = innerWidth;
  const dist = Math.max(1, s.st.end - s.st.start);
  const top = vh - p * dist; // where the new section's top is on screen, before any of this
  const t = io(p);
  const isClear = kind === 'clear';
  // box and diagonal pin the new section to the top of the screen while they play
  const pin = hold && (kind === 'box' || kind === 'diagonal');

  // ── the section arriving
  if (!on) sec.style.transform = sec.style.transformOrigin = sec.style.clipPath = sec.style.background = '';
  if (on) {
    if (!isClear && kind !== 'bend') sec.style.background = 'var(--paper)';
    const r = (1 - t) * 28;
    if (kind === 'bend') {
      // laid back about a hinge on the bottom edge of the screen; only the part above the hinge is shown (the rest
      // would come toward the eye, and is off screen anyway)
      const hinge = vh - top, a = (1 - t) * (hold ? 55 : 20);
      sec.style.transformOrigin = `50% ${hinge.toFixed(1)}px`;
      sec.style.transform = `perspective(1200px) rotateX(${a.toFixed(2)}deg)`;
      sec.style.clipPath = `inset(0 0 ${Math.max(0, s.h - hinge).toFixed(1)}px 0 round ${r.toFixed(1)}px ${r.toFixed(1)}px 0 0)`;
    }
    if (kind === 'stack' || kind === 'clear') {
      const tilt = sec.id === 'contact' ? -1.2 : 0;
      if (tilt) sec.style.transform = `rotate(${((1 - t) * tilt).toFixed(3)}deg)`;
      if (!isClear) sec.style.clipPath = `inset(0 round ${r.toFixed(1)}px ${r.toFixed(1)}px 0 0)`;
    }
    if (kind === 'box') {
      if (pin) {
        // its whole first screen, shrunk into a rounded box in the middle of the screen and growing to fill it (a
        // window cut into the full-size page showed mostly empty paper and words cut in half)
        const k = 0.34 + 0.66 * t;
        sec.style.transformOrigin = `50% ${(vh / 2).toFixed(1)}px`;
        sec.style.transform = `translateY(${(-top).toFixed(1)}px) scale(${k.toFixed(4)})`;
        // the clip is in the section's own space, so the radius is divided by the scale to read the same on screen
        sec.style.clipPath = `inset(0 0 ${(s.h - vh).toFixed(1)}px 0 round ${((r * 1.2) / k).toFixed(1)}px)`;
      } else {
        sec.style.clipPath = `inset(0 ${((1 - t) * 14).toFixed(2)}% 0 ${((1 - t) * 14).toFixed(2)}% round ${r.toFixed(1)}px)`;
      }
    }
    if (kind === 'diagonal') {
      // the edge runs from the bottom left of the screen to the top right, the bottom leading by 40% of the width;
      // y0..y1 are the screen's rows in the section's own space
      const bot = t * 1.4 * vw, tp = bot - 0.4 * vw, y0 = pin ? 0 : -top, y1 = y0 + vh;
      if (pin) sec.style.transform = `translateY(${(-top).toFixed(1)}px)`;
      sec.style.clipPath = `polygon(0 0, ${tp.toFixed(0)}px 0, ${tp.toFixed(0)}px ${y0.toFixed(0)}px, ${bot.toFixed(0)}px ${y1.toFixed(0)}px, ${bot.toFixed(0)}px ${s.h}px, 0 ${s.h}px)`;
    }
  }
  // the first blocks follow a beat behind, so the page reads as one sheet with things riding on it
  s.kids.forEach((k, i) => { const q = io(span(p, 0.15 + i * 0.07, 0.75 + i * 0.04)); k.style.translate = on && q < 1 ? `0 ${((1 - q) * 48).toFixed(1)}px` : ''; });
  // held, the title waits at the top of the screen and sharpens as the wipe lands; scrolling freely it passes the
  // middle of the screen, where it is read, well before the seam ends, so there it is sharp by then
  if (kind === 'diagonal' && s.title) s.title.style.filter = on ? `blur(${((1 - (pin ? span(p, 0.3, 1) : span(p, 0.1, 0.6))) * 14).toFixed(1)}px)` : '';

  // ── the section being left: held still at the bottom of the screen, shrinking and darkening
  if (!prev) return;
  if (!on || !hold) {
    if (prev.classList.contains('seam-out')) {
      prev.style.translate = prev.style.scale = prev.style.transformOrigin = prev.style.clipPath = prev.style.mixBlendMode = prev.style.zIndex = '';
      prev.style.removeProperty('--veil');
      prev.classList.remove('seam-out');
    }
    if (isClear) { clips.delete(prev.id); clips.delete(sec.id); }
    return;
  }
  prev.classList.add('seam-out');
  prev.style.zIndex = '0';
  prev.style.translate = `0 ${(p * dist).toFixed(1)}px`;
  // a held section is its own layer: its doodles multiply onto it, so it multiplies onto the paper
  prev.style.mixBlendMode = 'multiply';
  prev.style.setProperty('--veil', (t * 0.42).toFixed(3));
  if (kind === 'bend') {
    // Both bend sections contain WebGL. Clip the departing sheet against
    // the projected edge instead of painting paper over the shared canvas.
    const angle = (1 - t) * 55 * Math.PI / 180;
    const hinge = vh - top;
    const edge = hinge * Math.cos(angle) / (1 + hinge * Math.sin(angle) / 1200);
    const scale = 1 - t * 0.08;
    prev.style.transformOrigin = '50% 100%';
    prev.style.scale = scale.toFixed(4);
    prev.style.clipPath = `inset(0 0 ${(edge / scale).toFixed(1)}px 0)`;
  } else if (isClear) {
    // cut the old section off above the rising edge (its bottom sits on the bottom of the screen)
    prev.style.clipPath = `inset(0 0 ${(vh - top).toFixed(1)}px 0)`;
    clips.set(prev.id, [0, top]);
    clips.set(sec.id, [top, vh]);
  } else {
    prev.style.transformOrigin = '50% 100%';
    prev.style.scale = (1 - t * 0.08).toFixed(4);
  }
}
