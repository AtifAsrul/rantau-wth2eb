// One Lenis instance for the page, synced to GSAP's ticker once GSAP is loaded.
import type Lenis from 'lenis';
let lenis: Lenis | null = null;
let pending: Promise<Lenis | null> | null = null;
export const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function getLenis(): Promise<Lenis | null> {
  if (reduceMotion()) return Promise.resolve(null);
  return (pending ??= import('lenis').then(({ default: L }) => {
    lenis = new L({ lerp: 0.1, anchors: { offset: -60 } });
    (window as any).__lenis = lenis;
    let raf = (t: number) => { lenis!.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
    return lenis;
  }));
}

export async function syncGsap() {
  const [{ gsap }, { ScrollTrigger }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')]);
  gsap.registerPlugin(ScrollTrigger);
  const l = await getLenis();
  if (l) l.on('scroll', ScrollTrigger.update);
  return { gsap, ScrollTrigger };
}
