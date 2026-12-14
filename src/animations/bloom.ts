// Point at "Rantau UK" (the mark in the bar) and bunga raya pop out round it and float on an
// orbit about the letters, drawn on twos like stop-motion: everything moves only on the 10 fps clock (tempo.ts), so
// each flower jumps from pose to pose with a little jitter, the way the Type Garden's sprigs bloom. A flower pops in
// over three frames (small, too big, settled) and wilts over four when the pointer leaves. Reduced motion: one still
// flower, no orbit.
import { onTen } from './tempo';
import { reduceMotion } from '../utils/motion';
import { mulberry32 } from './garden-core';

const NS = 'http://www.w3.org/2000/svg';
const POP = [0.3, 0.75, 1.18, 1], WILT = [0.8, 0.55, 0.3, 0];

/** The Type Garden's bunga raya: five broad notched petals, a dark eye, a stamen with three pollen dots. */
function flower(r: () => number, L: number) {
  const petals = Array.from({ length: 5 }, (_, i) => {
    const a = i * 72 + (r() - 0.5) * 12, l = L * (0.9 + r() * 0.2), f = (n: number) => (n * l).toFixed(1);
    return `<path class="g-petal" transform="rotate(${a.toFixed(1)})" d="M0 0C${f(-0.62)} ${f(-0.2)} ${f(-0.66)} ${f(-0.92)} ${f(-0.16)} ${f(-1)}Q0 ${f(-0.88)} ${f(0.16)} ${f(-1)}C${f(0.66)} ${f(-0.92)} ${f(0.62)} ${f(-0.2)} 0 0Z"/>`;
  }).join('');
  const sa = r() * Math.PI * 2, sx = Math.cos(sa) * L * 1.2, sy = Math.sin(sa) * L * 1.2;
  const dots = [-1, 0, 1].map(i => `<circle class="g-dot" r="1.6" cx="${(sx + i * 2.6 * Math.sin(sa)).toFixed(1)}" cy="${(sy - i * 2.6 * Math.cos(sa)).toFixed(1)}"/>`).join('');
  return `${petals}<circle class="g-eye" r="${(L * 0.24).toFixed(1)}"/><path class="g-line" stroke-width="1.4" d="M0 0L${sx.toFixed(1)} ${sy.toFixed(1)}"/>${dots}`;
}

type Bloom = { el: SVGGElement; a: number; speed: number; born: number; dying: number; turn: number };

export function initBloom() {
  const targets = [...document.querySelectorAll<HTMLElement>('[data-mark]')];
  if (!targets.length) return;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'bloom');
  svg.setAttribute('aria-hidden', 'true');
  document.body.append(svg);
  const still = reduceMotion();
  let seed = 7;

  targets.forEach(t => {
    const flowers: Bloom[] = [];
    let stop: (() => void) | null = null, frame = 0, want = 0;
    const L = () => Math.max(7, Math.min(30, t.getBoundingClientRect().height * 0.2));

    const place = (b: Bloom, s: number) => {
      const r = t.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      // wide and flat: they hug the word's ends and skim its top and foot, off the lines above and below it
      const rx = r.width / 2 + L() * 2, ry = Math.max(r.height / 2 - L() * 0.4, L());
      const a = b.a + b.speed * frame, jit = (Math.sin(frame * 12.9898 + b.a * 78.233) * 43758.5453) % 1; // per-frame jitter
      const x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry;
      b.el.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(b.turn + jit * 8).toFixed(1)}) scale(${s.toFixed(2)})`);
    };

    const step = () => {
      frame++;
      if (flowers.length < want) { // one more flower each frame, up to nine
        const r = mulberry32(seed++);
        const el = document.createElementNS(NS, 'g');
        el.innerHTML = flower(r, L());
        svg.append(el);
        flowers.push({ el, a: -Math.PI / 2 + flowers.length * (Math.PI * 2 / 9) + (r() - 0.5) * 0.4, speed: (r() < 0.5 ? 1 : -1) * (0.05 + r() * 0.04), born: frame, dying: 0, turn: r() * 72 });
      }
      for (let i = flowers.length - 1; i >= 0; i--) {
        const b = flowers[i];
        let s = POP[Math.min(POP.length - 1, frame - b.born)];
        if (b.dying && frame >= b.dying) { // a flower waits its turn to wilt (they go in threes)
          const k = frame - b.dying;
          if (k >= WILT.length) { b.el.remove(); flowers.splice(i, 1); continue; }
          s = WILT[k];
        }
        place(b, s);
      }
      if (!flowers.length && !want) { stop?.(); stop = null; }
    };

    const enter = () => {
      if (still) { // one flower by the mark, still
        if (flowers.length) return;
        const el = document.createElementNS(NS, 'g');
        el.innerHTML = flower(mulberry32(3), L());
        svg.append(el);
        const b: Bloom = { el, a: -Math.PI / 4, speed: 0, born: -9, dying: 0, turn: 18 };
        flowers.push(b); place(b, 1);
        return;
      }
      want = 9;
      flowers.forEach(b => { b.dying = 0; });
      stop ??= onTen(step);
    };
    const leave = () => {
      if (still) { flowers.splice(0).forEach(b => b.el.remove()); return; }
      want = 0;
      flowers.forEach((b, i) => { if (!b.dying) b.dying = frame + Math.floor(i / 3); });
    };
    t.addEventListener('pointerenter', enter);
    t.addEventListener('pointerleave', leave);
    t.addEventListener('focusin', enter);
    t.addEventListener('focusout', leave);
  });
}
