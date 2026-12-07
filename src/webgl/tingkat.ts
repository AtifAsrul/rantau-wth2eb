// The tingkat opens tier by tier: the lid swings up on its hinge, then each tier (top first, in the order of the
// highlights) slides out toward you, lands flat beside its highlight showing what is inside it, and slides home.
// Then the lid closes. All of it is scroll position, so scrolling back runs it backwards.
import { ScrollTrigger } from '../animations/scroll';
import { Matrix4 } from 'three';
import { boxOf, inOut, near, onScreen, outBack, span, type Act, type Thing } from './world';

const N = 5, A = 0.06, B = 0.94, L = (B - A) / N;
const OPEN = -105; // degrees the lid swings up about its back edge

export function tingkat(thing: Thing): Act {
  const track = document.getElementById('highlights')!;
  const slot = track.querySelector<HTMLElement>('[data-tingkat-slot]')!;
  const land = track.querySelector<HTMLElement>('[data-tingkat-land]')!;
  const tiers = [...track.querySelectorAll<HTMLElement>('[data-tier]')];
  const btn = track.querySelector<HTMLButtonElement>('[data-tingkat-btn]')!;
  const seen = near(track);
  const main = ScrollTrigger.create({ trigger: track, start: 'top top', end: 'bottom bottom' });

  // a keyboard and reading way in: every tier at once, as a plain list
  btn.hidden = false;
  btn.setAttribute('aria-expanded', 'false');
  btn.addEventListener('click', () => {
    const all = track.classList.toggle('is-all');
    btn.setAttribute('aria-expanded', String(all));
    tiers.forEach(t => { t.style.opacity = ''; t.style.transform = ''; });
    shown.fill(-1);
    ScrollTrigger.refresh();
    window.__lenis?.resize();
    window.__lenis?.scrollTo(track, { immediate: true, offset: -64 }); // the section changed height under you
  });

  const obj = new Matrix4(), seat = new Matrix4(), out = new Matrix4(), m = new Matrix4();
  const shown: number[] = tiers.map(() => -1);

  const facing = (p: number) => tiers.forEach((el, k) => {
    const b0 = A + (k + 0.3) * L, b1 = A + (k + 1.3) * L;
    const o = (k === 0 ? 1 : span(p, b0 - 0.02, b0)) * (k === N - 1 ? 1 : 1 - span(p, b1 - 0.02, b1));
    const r = Math.round(o * 100) / 100;
    if (r === shown[k]) return;
    shown[k] = r;
    el.style.opacity = String(r);
    el.style.transform = r < 1 ? `translateY(${(1 - r) * 0.6}rem)` : '';
    el.style.pointerEvents = el.style.userSelect = r < 0.5 ? 'none' : ''; // stacked under the visible one
  });

  return () => {
    if (!seen() || track.classList.contains('is-all')) return false;
    const sb = boxOf(slot);
    if (!onScreen(sb)) return false;
    const p = main.progress;
    facing(p);
    // a little small and low in its column, so the lid has room to swing open above the stack
    const s = thing.fit(sb, 0.74);
    thing.frame(sb.x, sb.y + sb.h * 0.06, s, [0, -18 + 36 * p, 0], [0, 0, 0], obj);
    const lid = inOut(span(p, 0, A)) * (1 - inOut(span(p, B, 1)));
    thing.set('lid', thing.seated('lid', obj, [OPEN * lid, 0, 0], 0, m));
    thing.set('frame', thing.seated('frame', obj, [0, 0, 0], 0, m));
    const lb = boxOf(land);
    for (let k = 0; k < N; k++) {
      const id = `t${N - 1 - k}`; // the first highlight is the top tier
      const f = span(p, A + k * L, A + (k + 1) * L);
      const lift = f < 0.14 ? inOut(f / 0.14) : f > 0.92 ? 1 - inOut((f - 0.92) / 0.08) : 1;
      thing.seated(id, obj, [0, 0, 0], f > 0 && f < 1 ? lift : 0, seat);
      if (f <= 0.14 || f >= 0.92) thing.set(id, seat);
      else if (f < 0.42) thing.set(id, thing.blend(id, seat, thing.landed(id, lb, 0.8, out, s * 1.7), outBack(span(f, 0.14, 0.42), 1.2), 60, m));
      else if (f <= 0.74) thing.set(id, thing.landed(id, lb, 0.8, m, s * 1.7));
      else thing.set(id, thing.blend(id, thing.landed(id, lb, 0.8, out, s * 1.7), seat, inOut(span(f, 0.74, 0.92)), 60, m));
      thing.light(id, f > 0.14 && f < 0.92);
    }
    return 'still';
  };
}
