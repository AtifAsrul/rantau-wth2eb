// Ink proximity, our version of the motion library's variable-font-proximity, on the hero title and the footer
// wordmark. Kept from the library: radius 260, linear falloff through smoothstep, frame-rate-independent smoothing
// (k = 1 - e^(-9·dt)), the ghost cursor's sweep (x .5 ± .46·sin(.55t), y .5 ± .22·sin(.9t + 1)) after 1.8s idle.
// Instrument Serif has no variable axes, so the axes map onto what it can do:
//   wght → a hairline text-stroke (faux weight), wdth → scaleX 1 → 1.08, slnt → skewX 0 → -8°, plus red → ink.
// Changed for this page: letter centres are measured on resize and scroll, not read every frame; the loop runs
// only while the word is on screen; the ghost makes one slow pass then rests (no endless idle loop) and only
// comes back after the pointer has been still again. No HUD.
import { gsap, ScrollTrigger } from './scroll';
import { onScreen, finePointer } from '../utils/motion';
import { rgb, mix } from '../utils/math';

const RADIUS = 260, SMOOTHING = 9, IDLE_MS = 1800, GHOST_PASS = 11.4; // one full sweep of sin(.55t)
const RAMP_MS = 1100; // the effect's fade-up once the intro has handed the word over
const rampEase = gsap.parseEase('power2.inOut');
const RED = rgb('#B4182D'), INK = rgb('#0B1033');

interface Letter { el: HTMLElement; cx: number; cy: number; p: number }

function letters(root: HTMLElement): HTMLElement[] {
  const pre = [...root.querySelectorAll<HTMLElement>('.mark__ch')];
  if (pre.length) return pre;
  const out: HTMLElement[] = [];
  root.querySelectorAll<HTMLElement>('[data-prox-word]').forEach(w => {
    const text = w.textContent!.trim();
    w.textContent = '';
    for (const ch of text) {
      const s = document.createElement('span');
      s.className = 'prox-c';
      s.textContent = ch;
      w.append(s);
      out.push(s);
    }
  });
  return out;
}

export function initProximity() {
  document.querySelectorAll<HTMLElement>('[data-proximity]').forEach(root => {
    // the name comes from the words alone: the preloader's flap counter sits in the same heading while it runs
    if (root.tagName === 'H1' && !root.hasAttribute('aria-label')) root.setAttribute('aria-label', [...root.querySelectorAll('[data-prox-word]')].map(w => w.textContent!.trim()).join(' '));
    root.querySelectorAll('[data-prox-word]').forEach(w => w.setAttribute('aria-hidden', 'true'));
    const ls: Letter[] = letters(root).map(el => ({ el, cx: 0, cy: 0, p: 0 }));

    // measure in page coordinates once; scrolling only shifts them by scrollY
    const measure = () => {
      const transforms = ls.map(l => l.el.style.transform);
      ls.forEach(l => { l.el.style.transform = ''; });
      ls.forEach(l => {
        const r = l.el.getBoundingClientRect();
        l.cx = r.left + r.width / 2 + scrollX;
        l.cy = r.top + r.height / 2 + scrollY;
      });
      ls.forEach((l, i) => { l.el.style.transform = transforms[i]; });
    };

    const pointer = { x: -1e4, y: -1e4, active: false, last: 0 };
    let ghostFrom = performance.now() + 600, settled = false, released = 0; // released: when the intro let go
    const onMove = (e: PointerEvent) => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.active = true; pointer.last = performance.now(); settled = false; wake(); };
    const onLeave = () => { pointer.active = false; pointer.last = performance.now(); ghostFrom = performance.now() + IDLE_MS; settled = false; wake(); };

    let last = performance.now(), running = false, visible = false;
    const tick = () => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const k = 1 - Math.exp(-SMOOTHING * dt);
      // behind the intro the word is the preloader's copy: keep the letters at rest so the hand-off is seamless
      const hold = document.documentElement.classList.contains('has-preload');
      // after the hand-off the effect fades up over RAMP_MS instead of reaching the pointer in a few frames
      const gain = hold ? 0 : rampEase(Math.min(1, (now - released) / RAMP_MS));
      let px = pointer.x, py = pointer.y, active = pointer.active && !hold;
      const tg = (now - ghostFrom) / 1000;
      if (!hold && !pointer.active && now - pointer.last > IDLE_MS && tg > 0 && tg < GHOST_PASS) {
        const box = root.getBoundingClientRect();
        px = box.left + box.width * (0.5 + 0.46 * Math.sin(tg * 0.55));
        py = box.top + box.height * (0.5 + 0.22 * Math.sin(tg * 0.9 + 1));
        active = true;
      }
      let moving = active;
      for (const l of ls) {
        let p = 0;
        if (active) {
          const d = Math.hypot(l.cx - scrollX - px, l.cy - scrollY - py);
          p = Math.max(0, 1 - d / RADIUS);
          p = p * p * (3 - 2 * p) * gain;
        }
        l.p += (p - l.p) * k;
        if (Math.abs(p - l.p) > 0.002 || gain < 1) moving = true;
        const q = l.p;
        l.el.style.transform = q > 0.001 ? `scaleX(${(1 + 0.08 * q).toFixed(4)}) skewX(${(-8 * q).toFixed(2)}deg)` : '';
        // ink at rest, red on the way in, back to ink at the core: continuous at q = 0 (it used to start at full red)
        l.el.style.color = q > 0.001 ? mix(INK, RED, Math.sin(Math.PI * q)) : '';
        l.el.style.webkitTextStroke = q > 0.001 ? `${(0.03 * q).toFixed(4)}em currentColor` : '';
      }
      // rest when nothing is moving: no pointer near, ghost pass over, letters back at rest
      if (!moving) { settled = true; sleep(); }
    };
    const wake = () => { if (visible && !running && !settled) { running = true; last = performance.now(); gsap.ticker.add(tick); } };
    const sleep = () => { if (running) { running = false; gsap.ticker.remove(tick); } };

    measure();
    addEventListener('resize', () => requestAnimationFrame(measure));
    document.fonts?.ready.then(measure);
    if (finePointer()) {
      addEventListener('pointermove', onMove, { passive: true });
      document.documentElement.addEventListener('pointerleave', onLeave);
    }
    ScrollTrigger.addEventListener('refresh', measure);
    // after the intro lets go, the letters ease from rest to the pointer (or the ghost starts its pass)
    document.addEventListener('rantau:intro-done', () => {
      released = performance.now();
      if (!pointer.active) ghostFrom = performance.now() + 400;
      settled = false;
      wake();
    }, { once: true });
    // each time the word comes on screen with no pointer about, the ghost makes its one pass
    onScreen(root, on => {
      visible = on;
      if (!on) return sleep();
      if (!pointer.active) ghostFrom = performance.now() + 400;
      settled = false;
      wake();
    });
  });
}
