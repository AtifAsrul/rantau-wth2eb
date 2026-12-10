// The grounding thread (Shane's sketch): the kite lifts off the top of the hill trail, arcs over RANTAU with its string
// round the U, docks at the top right and rides down the page with you (swaying with scroll speed), then lands on the
// footer wordmark. Positions are worked out in page space so the flight stays glued to the words while they scroll.
// Section seams can borrow it through `kiteFly()` (a short pass across the screen).
import { gsap, scrollVelocity } from './scroll';
import { clamp } from '../utils/math';

type V = [number, number];
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const mix = (a: V, b: V, t: number): V => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const bez = (p: V[], t: number): V => {
  const u = 1 - t;
  return [0, 1].map(i => u * u * u * p[0][i] + 3 * u * u * t * p[1][i] + 3 * u * t * t * p[2][i] + t * t * t * p[3][i]) as V;
};

let pass = 0; // 0..1 while a seam flies the kite across, else 0
/** Where the kite is this frame, for the 3D kite (webgl/kite.ts) to draw itself in the same place. */
export const kiteState = { x: 0, y: 0, size: 0, rot: 0, bank: 0, landed: 0 };
let passDir = 1;

/** A seam asks the kite to sweep across the screen and come back to its dock (used by animations/seams.ts). */
export function kiteFly(dir: 1 | -1 = 1) {
  const o = { p: 0 };
  passDir = dir;
  return gsap.to(o, { p: 1, duration: 1.6, ease: 'power2.inOut', onUpdate: () => { pass = o.p; }, onComplete: () => { pass = 0; } });
}

export function initKite() {
  const root = document.querySelector<HTMLElement>('[data-kite]');
  const body = root?.querySelector<HTMLElement>('[data-kite-body]');
  const line = root?.querySelector<SVGPathElement>('[data-kite-string] path');
  const hero = document.getElementById('top');
  const word = document.querySelector<HTMLElement>('[data-hero-word]');
  const trail = document.querySelector<SVGPathElement>('[data-kite-anchor]');
  if (!root || !body || !line || !hero || !word || !trail) return;
  const marks = () => [...document.querySelectorAll<HTMLElement>('.site-foot .mark__ch')];

  // live screen-space points: the arc hangs off the word wherever the word has scrolled to, so it never leaves the screen
  let W = innerWidth, H = innerHeight, size = body.offsetWidth;
  addEventListener('resize', () => { W = innerWidth; H = innerHeight; size = body.offsetWidth; });
  const L = trail.getTotalLength();
  const at = (d: number): V => {
    const m = trail.getScreenCTM(), q = trail.getPointAtLength(d);
    const r = m ? new DOMPoint(q.x, q.y).matrixTransform(m) : new DOMPoint(W * 0.1, H);
    return [r.x, r.y];
  };

  let t = 0, time = 0, sway = 0, last: V = [0, 0];
  gsap.ticker.add((_, dtMs) => {
    const dt = Math.min(dtMs, 50) / 1000;
    time += dt;
    const hr = hero.getBoundingClientRect(), wr = word.getBoundingClientRect();
    const p = clamp(-hr.top / Math.max(1, hr.height), 0, 1);
    t += (p - t) * (1 - Math.exp(-dt / 0.12)); // a little lag, like a kite on a line
    const vel = clamp(scrollVelocity() / 30, -1, 1);
    sway += (vel - sway) * (1 - Math.exp(-dt / 0.25));

    // where it flies: the arc, then the dock in screen space
    const dock: V = [W * 0.86, H * 0.2], lift = at(L), hand = at(0);
    const P: V[] = [lift, [wr.left + wr.width * 0.08, Math.max(H * 0.1, wr.top - H * 0.14)], [wr.right - wr.width * 0.15, Math.max(H * 0.08, wr.top - H * 0.22)], dock];
    let pos: V = t < 0.999 ? bez(P, t) : dock;

    // a seam's pass: out across the screen and back to the dock
    if (pass > 0) {
      const k = Math.sin(pass * Math.PI);
      pos = [pos[0] - passDir * k * W * 0.7, pos[1] + k * H * 0.28 - Math.sin(pass * Math.PI * 2) * H * 0.08];
    }

    // the landing: as the footer street comes up, it settles on the last letter of the wordmark
    const ms = marks(), lastCh = ms[ms.length - 1];
    let landed = 0;
    if (lastCh) {
      const r = lastCh.getBoundingClientRect();
      landed = smooth(H, H * 0.45, r.top);
      if (landed > 0) pos = mix(pos, [r.left + r.width * 0.55, r.top - size * 0.18], landed);
    }

    // life: a bob and a flutter in the air, still once it has landed
    const air = 1 - landed;
    pos[1] += Math.sin(time * 1.4) * 6 * air;
    const dx = pos[0] - last[0];
    last = pos;
    const rot = (clamp(dx * 0.6, -18, 18) + sway * 12 + Math.sin(time * 2.3) * 3) * air;
    const bank = 1 - Math.min(0.32, Math.abs(sway) * 0.3 + Math.abs(dx) * 0.004) * air;
    gsap.set(body, { x: pos[0] - size / 2, y: pos[1] - size * 0.3, rotate: rot, scaleX: bank });
    Object.assign(kiteState, { x: pos[0], y: pos[1], size, rot, bank: sway * 28 + clamp(dx * 0.8, -20, 20) * air, landed });

    // the string: from the kite's tail to whoever holds it; it hangs off the bottom once the hero has gone
    const a = rot * Math.PI / 180, tail: V = [pos[0] - Math.sin(a) * size * 0.4, pos[1] + Math.cos(a) * size * 0.4];
    const handV = hand;
    const uFoot: V = [wr.right - wr.width * 0.06, wr.bottom - wr.height * 0.1];
    const away: V = [pos[0] - W * 0.25, H + 80];
    const end = mix(handV, away, smooth(0.35, 0.95, t));
    // the string only swings round the U while the kite is up over the word
    const roundU = smooth(0.08, 0.3, t) * (1 - smooth(0.55, 0.85, t));
    const round = mix(mix(tail, end, 0.6), uFoot, roundU);
    const sag: V = [lerp(tail[0], end[0], 0.2), lerp(tail[1], end[1], 0.2) + 40 * air];
    line.setAttribute('d', landed > 0.98
      ? ''
      : `M${tail[0].toFixed(1)} ${tail[1].toFixed(1)}C${sag[0].toFixed(1)} ${sag[1].toFixed(1)} ${round[0].toFixed(1)} ${round[1].toFixed(1)} ${end[0].toFixed(1)} ${end[1].toFixed(1)}`);
    line.style.opacity = String(1 - landed);
  });
}
