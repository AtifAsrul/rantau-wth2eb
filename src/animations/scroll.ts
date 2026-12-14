// One clock for the whole page: Lenis is driven from GSAP's ticker, and ScrollTrigger updates from Lenis once.
// Every scroll-tied animation, and the WebGL world read from this same tick, so nothing drifts.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { engine } from 'animejs';
import { reduceMotion } from '../utils/motion';

gsap.registerPlugin(ScrollTrigger);
// anime.js runs on the same tick as GSAP, Lenis and the WebGL world: one clock, nothing drifts or double-renders
engine.useDefaultMainLoop = false;
gsap.ticker.add(() => engine.update());

let lenis: Lenis | null = null;
let velocity = 0;

export function startScroll(): Lenis | null {
  if (lenis || reduceMotion()) return lenis;
  lenis = new Lenis({ lerp: 0.1, autoRaf: false }); // in-page links go through scrollToTarget (jump.ts shows them)
  lenis.on('scroll', (l: Lenis) => { velocity = l.velocity; ScrollTrigger.update(); });
  gsap.ticker.add(time => lenis!.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  window.__lenis = lenis;
  if (import.meta.env.DEV) Object.assign(window, { __ST: ScrollTrigger }); // lets a test read every trigger
  return lenis;
}

export const getLenis = () => lenis;
/** Signed scroll velocity in px per frame (0 without Lenis). */
export const scrollVelocity = () => velocity;

/** Where a jump to el puts the top of the screen. Its layout top (offsetTop, so a section mid-seam, which is
 *  transformed, still lands right) less the room CSS keeps for the bar: scroll-padding on html, less the target's
 *  scroll-margin. Sections cancel that room (global.css), so they land exactly where their seam ends; anything
 *  inside a section clears the bar. Lenis would add the same CSS room again to an element target, so pass this number. */
export function landY(el: HTMLElement) {
  // The years share a sticky stage on desktop. Their vertical offset is
  // identical, so invert History's moving reading point to find each stop.
  const mile = el.closest<HTMLElement>('[data-year]');
  const track = mile?.closest<HTMLElement>('[data-track]');
  if (mile && track && matchMedia('(min-width: 900px)').matches && !reduceMotion()) {
    const distance = Math.max(0, track.offsetHeight - innerHeight);
    const centre = mile.offsetLeft + mile.offsetWidth / 2;
    const p = (centre - innerWidth * 0.35) / (distance + innerWidth * 0.45);
    let top = 0;
    for (let e: HTMLElement | null = track; e; e = e.offsetParent as HTMLElement | null) top += e.offsetTop;
    return Math.round(top + distance * Math.min(1, Math.max(0, p)));
  }
  let y = 0;
  for (let e: HTMLElement | null = el; e; e = e.offsetParent as HTMLElement | null) y += e.offsetTop;
  const pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
  return Math.max(0, Math.round(y - pad - margin));
}

/** How a jump is shown: jump.ts sets this to its page transition. `before` runs at the moment the page jumps. */
let jumper: ((el: HTMLElement, before?: () => void) => void) | null = null;
export const setJumper = (fn: typeof jumper) => { jumper = fn; };

/** Scroll to a selector or element: as a page transition when motion runs, else through Lenis or the browser. */
export function scrollToTarget(target: string | HTMLElement, before?: () => void) {
  const el = typeof target === 'string' ? document.querySelector<HTMLElement>(target) : target;
  if (!el) { before?.(); return; }
  if (jumper) return jumper(el, before);
  before?.();
  if (lenis) lenis.scrollTo(landY(el));
  else {
    el.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth' });
    if (!el.matches('a, button, input, select, textarea, [tabindex]')) el.tabIndex = -1;
    el.focus({ preventScroll: true });
    if (el.id) history.replaceState(null, '', `#${el.id}`);
  }
}

export { gsap, ScrollTrigger };
