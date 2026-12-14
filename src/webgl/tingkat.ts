// The tingkat opens tier by tier: the lid swings up on its hinge, then each tier (top first, in the order of the
// highlights) slides out toward you and lands face up, big, with its highlight printed on its floor, then slides home.
// Then the lid closes. All of it is scroll position, so scrolling back runs it backwards.
import { gsap, ScrollTrigger, landY } from '../animations/scroll';
import { seamClip } from '../animations/seams';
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

  // a keyboard and reading way in: every tier at once. The tin opens: its lid tips up and the five tiers fly out of
  // it and settle as five round tins in a row; asked again, they fly back in and the 3D stack takes over again.
  btn.hidden = false;
  btn.setAttribute('aria-expanded', 'false');
  const lid = slot.querySelector<HTMLElement>('.tk__lid');
  let busy = false;
  const relayout = () => {
    ScrollTrigger.refresh();
    window.__lenis?.resize();
    window.__lenis?.scrollTo(landY(track), { immediate: true }); // the section changed height under you
  };
  /** each tier's offset to the tin's mouth, for flying it in or out */
  const toTin = () => {
    const sr = slot.getBoundingClientRect(), cx = sr.left + sr.width / 2, cy = sr.top + sr.height * 0.55;
    return tiers.map(t => { const r = t.getBoundingClientRect(); return { x: cx - (r.left + r.width / 2), y: cy - (r.top + r.height / 2) }; });
  };
  btn.addEventListener('click', () => {
    if (busy) return;
    const all = !track.classList.contains('is-all');
    btn.setAttribute('aria-expanded', String(all));
    btn.textContent = all ? 'Put the tiers back in the tin' : 'Show every tier at once';
    shown.fill(-1);
    if (all) {
      track.classList.add('is-all');
      tiers.forEach(t => { t.style.opacity = ''; t.style.transform = ''; t.style.pointerEvents = t.style.userSelect = ''; });
      relayout();
      busy = true;
      const d = toTin();
      if (lid) gsap.from(lid, { y: 24, rotation: 16, duration: 0.5, ease: 'back.out(2)', clearProps: 'transform' });
      gsap.from(tiers, {
        x: i => d[i].x, y: i => d[i].y, scale: 0.12, rotation: i => -24 + i * 12, opacity: 0,
        duration: 0.85, ease: 'back.out(1.3)', delay: 0.15, stagger: 0.08, clearProps: 'transform,opacity',
        onComplete: () => { busy = false; },
      });
    } else {
      busy = true;
      const d = toTin();
      gsap.to(tiers, {
        x: i => d[i].x, y: i => d[i].y, scale: 0.12, rotation: i => 24 - i * 12, opacity: 0,
        duration: 0.5, ease: 'power3.in', stagger: { each: 0.06, from: 'end' },
        onComplete: () => {
          gsap.set(tiers, { clearProps: 'transform,opacity' });
          track.classList.remove('is-all');
          relayout();
          busy = false;
        },
      });
    }
  });

  const obj = new Matrix4(), seat = new Matrix4(), out = new Matrix4(), m = new Matrix4();
  const shown: number[] = tiers.map(() => -1);

  // a highlight is printed on its tier's floor while that tier lies open, face up, in the landing spot
  const fills = [...land.querySelectorAll<HTMLElement>('[data-tier-fill]')];
  const facing = (p: number) => tiers.forEach((el, k) => {
    const f = span(p, A + k * L, A + (k + 1) * L);
    const o = span(f, 0.34, 0.44) * (1 - span(f, 0.72, 0.8));
    const r = Math.round(o * 100) / 100;
    if (r === shown[k]) return;
    shown[k] = r;
    // what the tier holds rises onto its floor as it lands face up, and sinks back as it slides home
    const fill = fills[k];
    if (fill) { fill.style.opacity = String(r); fill.style.transform = `scale(${(0.7 + 0.3 * r).toFixed(3)}) translateY(${((1 - r) * 12).toFixed(1)}%)`; }
    el.style.opacity = String(r);
    el.style.transform = r < 1 ? `translateY(${(1 - r) * 0.6}rem)` : '';
    el.style.pointerEvents = el.style.userSelect = r < 0.5 ? 'none' : ''; // stacked under the visible one
  });

  return () => {
    if (!seen() || track.classList.contains('is-all')) return false;
    const sb = boxOf(slot);
    if (!onScreen(sb)) return false;
    thing.clip = seamClip('highlights');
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
      else if (f < 0.42) thing.set(id, thing.blend(id, seat, thing.landed(id, lb, 0.86, out, s * 3.4), outBack(span(f, 0.14, 0.42), 1.2), 60, m));
      else if (f <= 0.74) thing.set(id, thing.landed(id, lb, 0.86, m, s * 3.4));
      else thing.set(id, thing.blend(id, thing.landed(id, lb, 0.86, out, s * 3.4), seat, inOut(span(f, 0.74, 0.92)), 60, m));
      thing.light(id, false); // the floor stays paper: the highlight's text sits on it
    }
    return 'still';
  };
}
