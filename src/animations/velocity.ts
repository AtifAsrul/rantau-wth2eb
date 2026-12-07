// The big display type leans a touch with the speed of the scroll, like ink dragged across a page: skewY up to
// ±2.5°, eased back to straight when the page stops. Only the titles on screen are touched.
import { gsap } from './scroll';
import { scrollVelocity } from './scroll';
import { onScreen } from '../utils/motion';
import { clamp } from '../utils/math';

export function initVelocity() {
  const els = [...document.querySelectorAll<HTMLElement>('.hist__t, .com__t, .join__t, .vis__claim, .fest__t')];
  const live = new Set<HTMLElement>();
  const setters = new Map(els.map(el => [el, gsap.quickTo(el, 'skewY', { duration: 0.6, ease: 'power3.out' })]));
  els.forEach(el => onScreen(el, on => { if (on) live.add(el); else { live.delete(el); setters.get(el)!(0); } }));
  let last = 0;
  gsap.ticker.add(() => {
    const v = clamp(scrollVelocity() / 40, -1, 1) * 2.5;
    if (Math.abs(v - last) < 0.05) return;
    last = v;
    live.forEach(el => setters.get(el)!(v));
  });
}
