// The hero kite (Shane's sketch): it lifts off the top of the hill trail as you scroll, arcs over RANTAU with its
// string round the U, and settles above the word's right side. Every point hangs off the word, so it lives in the
// hero's sky and scrolls away with it; once the hero is gone it is hidden and costs nothing.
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

/** Where the kite is this frame, for the 3D kite (webgl/kite.ts) to draw itself in the same place. */
export const kiteState = { x: 0, y: 0, size: 0, rot: 0, bank: 0, landed: 0 };

export function initKite() {
  const root = document.querySelector<HTMLElement>('[data-kite]');
  const body = root?.querySelector<HTMLElement>('[data-kite-body]');
  const line = root?.querySelector<SVGPathElement>('[data-kite-string] path');
  const hero = document.getElementById('top');
  const word = document.querySelector<HTMLElement>('[data-hero-word]');
  const trail = document.querySelector<SVGPathElement>('[data-kite-anchor]');
  if (!root || !body || !line || !hero || !word || !trail) return;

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
    const p = clamp(-hr.top / Math.max(1, hr.height * 0.6), 0, 1); // the climb is done by 60% of the hero
    t += (p - t) * (1 - Math.exp(-dt / 0.12)); // a little lag, like a kite on a line
    const vel = clamp(scrollVelocity() / 30, -1, 1);
    sway += (vel - sway) * (1 - Math.exp(-dt / 0.25));

    // where it flies: off the top of the hill trail, up and over the word, to a resting spot above its right side.
    // Every point hangs off the word, so the kite stays in the hero's sky and scrolls away with it (no page-long ride)
    if (hr.bottom < -H * 0.2) { // hero gone: park, hide, and let the 3D kite skip its frame
      if (body.style.visibility !== 'hidden') { kiteState.size = 0; body.style.visibility = 'hidden'; line.setAttribute('d', ''); }
      return;
    }
    body.style.visibility = '';
    // the kite and its string live in the hero's sky: nothing of them shows below the hero's bottom edge
    root.style.clipPath = `inset(0 0 ${Math.max(0, H - hr.bottom).toFixed(0)}px 0)`;
    const lift = at(L), hand = at(0);
    // it rides above the word and leaves through the top of the screen with the hero, string trailing after it
    const rest: V = [wr.right - wr.width * 0.04, wr.top - Math.min(H * 0.26, wr.height * 1.1)];
    const P: V[] = [lift, [wr.left + wr.width * 0.15, wr.top - H * 0.12], [wr.left + wr.width * 0.7, wr.top - H * 0.32], rest];
    const pos: V = bez(P, t);

    // life: wind, not jitter. A slow bob and lean that grow as it gains height, and a lean into the climb
    const up = smooth(0, 0.25, t);
    pos[0] += Math.sin(time * 0.7) * 10 * up;
    pos[1] += Math.sin(time * 1.1) * 7 * up;
    const dx = pos[0] - last[0];
    last = pos;
    const rot = clamp(dx * 0.35, -12, 12) + sway * 6 + Math.sin(time * 0.9) * 4 * up;
    const bank = 1 - Math.min(0.2, Math.abs(sway) * 0.15 + Math.abs(dx) * 0.003);
    gsap.set(body, { x: pos[0] - size / 2, y: pos[1] - size * 0.3, rotate: rot, scaleX: bank });
    Object.assign(kiteState, { x: pos[0], y: pos[1], size, rot, bank: sway * 16 + clamp(dx * 0.5, -14, 14), landed: 0 });

    // the string: tail to the hand at the foot of the trail, with a soft sag; while the kite is over the word it
    // loops round the U's foot (Shane's sketch), then lets go of it as the kite settles
    const ang = rot * Math.PI / 180, tail: V = [pos[0] - Math.sin(ang) * size * 0.4, pos[1] + Math.cos(ang) * size * 0.4];
    const uFoot: V = [wr.right - wr.width * 0.06, wr.bottom - wr.height * 0.1];
    const roundU = smooth(0.15, 0.4, t) * (1 - smooth(0.7, 0.95, t));
    const round = mix(mix(tail, hand, 0.6), uFoot, roundU);
    const sag: V = [lerp(tail[0], hand[0], 0.25), lerp(tail[1], hand[1], 0.25) + 30];
    line.setAttribute('d', `M${tail[0].toFixed(1)} ${tail[1].toFixed(1)}C${sag[0].toFixed(1)} ${sag[1].toFixed(1)} ${round[0].toFixed(1)} ${round[1].toFixed(1)} ${hand[0].toFixed(1)} ${hand[1].toFixed(1)}`);
  });
}
