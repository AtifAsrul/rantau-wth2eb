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
  lenis = new Lenis({ lerp: 0.1, autoRaf: false }); // in-page links go through scrollToTarget (kite.ts flies them)
  lenis.on('scroll', (l: Lenis) => { velocity = l.velocity; ScrollTrigger.update(); });
  gsap.ticker.add(time => lenis!.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  window.__lenis = lenis;
  return lenis;
}

export const getLenis = () => lenis;
/** Signed scroll velocity in px per frame (0 without Lenis). */
export const scrollVelocity = () => velocity;

/** How a jump is shown: kite.ts sets this to its flyby (the page jumps while the kite covers the screen). */
let jumper: ((el: HTMLElement) => void) | null = null;
export const setJumper = (fn: typeof jumper) => { jumper = fn; };

/** Scroll to a selector or element: behind the kite when motion runs, else through Lenis or the browser. */
export function scrollToTarget(target: string | HTMLElement) {
  const el = typeof target === 'string' ? document.querySelector<HTMLElement>(target) : target;
  if (!el) return;
  if (jumper) jumper(el);
  else if (lenis) lenis.scrollTo(el, { offset: -64 });
  else el.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth' });
}

export { gsap, ScrollTrigger };
