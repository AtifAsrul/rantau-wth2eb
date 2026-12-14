// The intro (components/Preloader.astro): RANTAU in sliced letters on a navy sheet, then the sheet lifts away with
// the word and the hero springs up underneath. About 2.5 s, first visit in a tab only (Base.astro adds
// html.has-preload before first paint). No skip control; a 5 s failsafe always lets the page through.
// Resolves when the hero should start its own entrance (always false: the hero sets its own title).
import { gsap } from './scroll';

const KEY = 'rantau:seen';
const WAIT_MS = 1200; // the longest the intro waits for the serif before it sets the word anyway

export function runPreloader(): Promise<boolean> {
  const html = document.documentElement;
  const pre = document.querySelector<HTMLElement>('[data-pre]');
  if (!pre || !html.classList.contains('has-preload')) return Promise.resolve(false);
  try { sessionStorage.setItem(KEY, '1'); } catch { /* private mode: it just plays again next time */ }
  // the intro always opens on the hero, whatever scroll the browser restored
  history.scrollRestoration = 'manual';
  scrollTo(0, 0);
  window.__lenis?.scrollTo(0, { immediate: true });
  window.__lenis?.stop();

  const word = pre.querySelector<HTMLElement>('[data-pre-word]')!;
  const letters = [...pre.querySelectorAll<HTMLElement>('.pre__l')];

  return new Promise(resolve => {
    let done = false, started = false;
    const close = () => {
      if (done) return;
      done = true;
      tl.kill();
      html.classList.remove('has-preload');
      pre.remove();
      window.__lenis?.start();
      document.dispatchEvent(new Event('rantau:intro-done')); // proximity, the hero kite and the 3D world wait for this
    };
    const reveal = () => { if (!started) { started = true; resolve(false); } };
    const failsafe = setTimeout(() => { reveal(); close(); }, 5000);

    const tl = gsap.timeline({ paused: true, onComplete: () => { clearTimeout(failsafe); close(); } });
    if (import.meta.env.DEV) Object.assign(window, { __preTl: tl }); // lets a test scrub the intro frame by frame
    // 1. the bands rise letter by letter, the bottom band leading and the top one a beat behind, each from a little
    //    off to one side, so for a moment the letters read cut and then close up clean
    // Sample GSAP's original ease once. The browser can then run all 18
    // transforms on the compositor while the scroll effects initialise.
    const ease = gsap.parseEase('expo.out');
    const bands = [-6, 6].map(x => Array.from({ length: 61 }, (_, i) => {
      const left = 1 - ease(i / 60);
      return { transform: `translate3d(${x * left}%, ${150 * left}%, 0)` };
    }));
    const rise = () => letters.forEach((l, i) => {
      l.querySelectorAll<HTMLElement>('.pre__s').forEach((s, b) => {
        s.animate(bands[b === 1 ? 0 : 1], { delay: 50 + i * 65 + (2 - b) * 70, duration: 850, fill: 'both' });
      });
    });
    // 2. the sheet lifts off the page from the bottom edge up, carrying the word; the hero rises in under it
    tl.addLabel('lift', 1.3)
      .add(reveal, 'lift')
      .to(pre, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.95, ease: 'expo.inOut' }, 'lift')
      .to(word, { yPercent: -60, duration: 0.95, ease: 'expo.inOut' }, 'lift');
    gsap.set(pre, { clipPath: 'inset(0% 0% 0% 0%)' });

    // the word must set in its own face (Safari often gets the web font late): wait for it, at most WAIT_MS
    const font = document.fonts?.load('400 1em "Instrument Serif"') ?? Promise.resolve();
    Promise.race([font, new Promise(r => setTimeout(r, WAIT_MS))]).catch(() => {}).then(() => {
      if (done) return;
      rise();
      tl.play();
    });
  });
}
