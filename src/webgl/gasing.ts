// The gasing's journey: it spins inside the hero title, is thrown into About where it comes apart (each part lands
// flat beside its key fact, then flies home), stalls and tips over, and at the very end of the page comes to rest
// in the bowl of the footer wordmark's "a". One object; each tick it is drawn at whichever of its three homes is on
// screen.
import { ScrollTrigger } from '../animations/scroll';
import { D2R } from '../vendor/animemake/kit/shapes.js';
import { Matrix4 } from 'three';
import { boxOf, inOut, near, onScreen, out3, outBack, span, type Act, type Thing } from './world';

const IDS = ['paku', 'gelang', 'kepala', 'badan', 'tali'];
const SPIN = 520;   // degrees per second: fast enough to read as spinning, slow enough that the dots don't strobe
const TIP = -38;    // degrees it leans when it lies on its band
const C = 33;       // the spec's centre height above the tip (mm); tilting about the centre, this keeps the tip down
const A = 0.06, B = 0.9, L = (B - A) / IDS.length; // the facts track: settle, five parts, then the stall

/** root turn and shift that tip it over by `tilt` degrees about its tip */
const tipped = (tilt: number): [number[], number[]] => {
  const a = tilt * D2R;
  return [[0, 0, tilt], [-C * Math.sin(a), C * Math.cos(a) - C, 0]];
};

export function gasing(thing: Thing): Act {
  const home = document.querySelector<HTMLElement>('[data-gasing-home]'); // v5.1: the hero belongs to the kite, so this home is optional
  const track = document.getElementById('facts')!;
  const slot = track.querySelector<HTMLElement>('[data-gasing-facts]')!;
  const land = track.querySelector<HTMLElement>('[data-spin-land]')!;
  const facts = [...track.querySelectorAll<HTMLElement>('[data-fact]')];
  const rest = document.querySelector<HTMLElement>('[data-gasing-rest]');
  const seen = { home: home ? near(home) : () => false, facts: near(track), rest: rest ? near(rest, '10%') : () => false };

  const enter = ScrollTrigger.create({ trigger: track, start: 'top bottom', end: 'top top' });
  const main = ScrollTrigger.create({ trigger: track, start: 'top top', end: 'bottom bottom' });

  // the hero top answers the pointer: a drag or a fast pass over it spins it harder, a click flicks it
  let boost = 0, idle = 0, odd = false;
  addEventListener('pointermove', () => { idle = 0; }, { passive: true });
  home?.addEventListener('pointermove', e => { boost = Math.min(2600, boost + Math.min(60, Math.abs(e.movementX) + Math.abs(e.movementY)) * 10); });
  home?.addEventListener('click', () => { boost = Math.min(2600, boost + 1400); });

  let angle = 0, restClock = -1, lastY = scrollY;
  const obj = new Matrix4(), seat = new Matrix4(), out = new Matrix4(), m = new Matrix4();
  const shown: number[] = facts.map(() => -1);

  const spinAll = (rot: number[], pos: number[], x: number, y: number, s: number) => {
    thing.frame(x, y, s, rot, pos, obj);
    for (const id of IDS) { thing.set(id, thing.seated(id, obj, [0, angle, 0], 0, m)); thing.light(id, false); }
  };

  // each fact's text shows from the moment its part flies out until the next one does
  const facing = (p: number) => facts.forEach((f, i) => {
    const b0 = A + (i + 0.3) * L, b1 = A + (i + 1.3) * L;
    const o = (i === 0 ? 1 : span(p, b0 - 0.02, b0)) * (i === facts.length - 1 ? 1 : 1 - span(p, b1 - 0.02, b1));
    const r = Math.round(o * 100) / 100;
    if (r === shown[i]) return;
    shown[i] = r;
    f.style.opacity = String(r);
    f.style.transform = r < 1 ? `translateY(${(1 - r) * 0.6}rem)` : '';
    f.style.pointerEvents = f.style.userSelect = r < 0.5 ? 'none' : ''; // stacked under the visible one
  });

  return dt => {
    // facts first: its sticky stage holds the top for five screens
    if (seen.facts()) {
      const sb = boxOf(slot);
      if (onScreen(sb)) {
        const p = main.progress, e = span(enter.progress, 0.35, 1);
        facing(p);
        angle = (angle + SPIN * (1 - span(p, B, 0.97)) * dt) % 360;
        // thrown in from off the right edge, an arc down onto its spot, turning upright as it lands
        const t = out3(e);
        const x = sb.x + (1 - t) * innerWidth * 0.7, y = sb.y - Math.sin(t * Math.PI) * innerHeight * 0.18;
        const s = thing.fit(sb);
        // the stall: a growing wobble, then it tips onto its band
        const stall = span(p, B, 0.95), fall = out3(span(p, 0.95, 1));
        const wob = stall * 9 * Math.sin(angle * D2R * 0.35) * (1 - fall);
        const [rot, pos] = tipped(wob + fall * TIP - (1 - t) * 40);
        thing.frame(x, y, s, rot, pos, obj);
        const lb = boxOf(land);
        IDS.forEach((id, i) => {
          const f = span(p, A + i * L, A + (i + 1) * L);
          const lift = f < 0.14 ? inOut(f / 0.14) : f > 0.92 ? 1 - inOut((f - 0.92) / 0.08) : 1;
          thing.seated(id, obj, [0, angle, 0], f > 0 && f < 1 ? lift : 0, seat);
          if (f <= 0.14 || f >= 0.92) thing.set(id, seat);
          else if (f < 0.42) thing.set(id, thing.blend(id, seat, thing.landed(id, lb, 0.86, out, s * 1.9), outBack(span(f, 0.14, 0.42), 1.2), 80, m));
          else if (f <= 0.74) thing.set(id, thing.landed(id, lb, 0.86, m, s * 1.9));
          else thing.set(id, thing.blend(id, thing.landed(id, lb, 0.86, out, s * 1.9), seat, inOut(span(f, 0.74, 0.92)), 80, m));
          thing.light(id, f > 0.14 && f < 0.92);
        });
        return p < 0.97 || e < 1 ? true : 'still';
      }
    }
    if (seen.home()) {
      const hb = boxOf(home!);
      if (onScreen(hb)) {
        boost *= Math.exp(-dt * 1.1);
        angle = (angle + (SPIN + boost) * dt) % 360;
        // a real top precesses a little round its tip
        const w = 2.2 + boost / 900, ph = angle * D2R * 0.12;
        spinAll([Math.sin(ph) * w, 0, Math.cos(ph) * w], [0, 0, 0], hb.x, hb.y, thing.fit(hb, 1));
        // nobody about for a few seconds: draw every other frame (the spin keeps its speed, the GPU does half)
        idle = scrollY === lastY ? idle + dt : 0; lastY = scrollY; odd = !odd;
        return idle < 4 || odd ? true : 'still';
      }
    }
    if (seen.rest()) {
      const rb = boxOf(rest!);
      if (onScreen(rb)) {
        // it comes to rest in the bowl of the "a": spins down, wobbles, tips onto its side (once per arrival)
        if (restClock < 0) restClock = 0;
        restClock += dt;
        const k = restClock, spin = SPIN * (1 - span(k, 0, 2.2));
        angle = (angle + spin * dt) % 360;
        const fall = out3(span(k, 2.2, 2.7)), wob = span(k, 1.2, 2.2) * 10 * Math.sin(angle * D2R * 0.35) * (1 - fall);
        const [rot, pos] = tipped(wob + fall * TIP);
        spinAll(rot, pos, rb.x - rb.w * 0.02, rb.y + rb.h * 0.28, (rb.w * 0.42) / 118); // the lower counter of the a
        return k < 3 ? true : 'still';
      }
    } else restClock = -1;
    return false;
  };
}
