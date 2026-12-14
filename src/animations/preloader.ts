// The intro (components/Preloader.astro): the kite on its guides, RANTAU set letter by letter with a red overprint
// slipping into register, then the word glides onto the hero's RANTAU while the paper fades off the page.
// ~3 s, first visit in a tab only (Base.astro adds html.has-preload before first paint), skipped by the button, Esc,
// a click or a key; a 6 s failsafe always lets the page through.
// Resolves when the page should start its own entrance: true if the word was handed to the hero (so the hero title
// must not animate in again), false if the intro was skipped first.
import { gsap } from './scroll';

const KEY = 'rantau:seen';
const WAIT_MS = 1500; // the longest the kite beat waits for the serif; after that the intro lets the page in

export function runPreloader(): Promise<boolean> {
  const html = document.documentElement;
  const pre = document.querySelector<HTMLElement>('[data-pre]');
  if (!pre || !html.classList.contains('has-preload')) return Promise.resolve(false);
  try { sessionStorage.setItem(KEY, '1'); } catch { /* private mode: it just plays again next time */ }
  const q = <T extends Element = HTMLElement>(s: string) => pre.querySelector<T>(s)!;
  // the intro always opens on the hero, whatever scroll the browser restored
  history.scrollRestoration = 'manual';
  scrollTo(0, 0);
  window.__lenis?.scrollTo(0, { immediate: true });
  window.__lenis?.stop();

  const heroWord = document.querySelector<HTMLElement>('[data-hero-word]');
  // the hero word stays hidden until the intro's copy lands on it (not at the CSS failsafe's 2.5 s)
  if (heroWord) gsap.set(heroWord, { opacity: 0, animation: 'none' });

  return new Promise(resolve => {
    let handed = false, done = false;
    const close = () => {
      if (done) return;
      done = true;
      removeEventListener('keydown', onKey);
      html.classList.remove('has-preload');
      pre.remove();
      window.__lenis?.start();
      document.dispatchEvent(new Event('rantau:intro-done')); // proximity and the 3D world wait for this
    };
    const finish = () => { // skip: let go at once
      if (done) return;
      tl.kill();
      if (handed) { if (heroWord) gsap.set(heroWord, { opacity: 1 }); close(); return; }
      gsap.to(pre, { autoAlpha: 0, duration: 0.35, ease: 'power2.out', onComplete: () => { close(); resolve(false); } });
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') finish(); };
    addEventListener('keydown', onKey);
    pre.addEventListener('click', finish);
    setTimeout(finish, 6000);

    const guides = q('[data-pre-guides]'), dots = q('[data-pre-dots]').children, kite = q('[data-pre-kite]');
    const lock = q('[data-pre-lock]'), red = q('[data-pre-red]'), skip = q('[data-pre-skip]');
    const navyL = pre.querySelectorAll('[data-pre-word] .pre__m > span'), redL = red.querySelectorAll('.pre__m > span');

    gsap.set([dots, kite], { autoAlpha: 0 });
    gsap.set(guides, { clipPath: 'inset(0 100% 100% 0)' });
    gsap.set([navyL, redL], { yPercent: 160, rotate: 8, transformOrigin: '0% 100%' });
    gsap.set(red, { x: '.07em', y: '.05em' }); // the overprint starts out of register
    gsap.set(lock, { autoAlpha: 1 }); // CSS hid it for first paint; the letters are now below their masks

    // RANTAU must rise in its own face: set in the fallback serif and swapped mid-rise, it jumped and shrank (Safari
    // often gets the web font late). The kite beat holds until the font is in, at most WAIT_MS longer.
    let fontIn = false;
    const font = (document.fonts?.load('400 1em "Instrument Serif"') ?? Promise.resolve()).then(() => { fontIn = true; }, () => { fontIn = true; });

    const tl = gsap.timeline();
    if (import.meta.env.DEV) Object.assign(window, { __preTl: tl }); // lets a test scrub the intro frame by frame
    tl
      // 1. the kite cut-out on guides and crosshairs
      .to(guides, { clipPath: 'inset(0 0% 0% 0)', duration: 0.7, ease: 'power2.inOut' }, 0)
      .to(dots, { autoAlpha: 1, scale: 1, duration: 0.25, stagger: 0.08, ease: 'back.out(3)', startAt: { scale: 0 } }, 0.35)
      .fromTo(kite, { autoAlpha: 0, scale: 0.7 }, { autoAlpha: 1, scale: 1, duration: 0.5, ease: 'expo.out' }, 0.2)
      .add(() => {
        if (fontIn) return;
        tl.pause();
        // the font came: set the word. It didn't (a very slow line): let the page in rather than set RANTAU in the
        // fallback face and watch it change shape mid-glide
        Promise.race([font, new Promise(r => setTimeout(r, WAIT_MS))]).then(() => { if (!done) fontIn ? tl.play() : finish(); });
      }, 0.98)
      // 2. the guides let go and the kite climbs away as RANTAU sets: red plate first, navy a beat behind
      .to([guides, dots], { autoAlpha: 0, duration: 0.3, ease: 'power1.out' }, 1.05)
      .to(kite, { y: '-60vh', x: '28vw', rotate: 18, scale: 0.55, duration: 1.1, ease: 'power3.in' }, 1.0)
      .to(redL, { yPercent: 0, rotate: 0, duration: 0.8, stagger: 0.06, ease: 'expo.out' }, 1.1)
      .to(navyL, { yPercent: 0, rotate: 0, duration: 0.8, stagger: 0.06, ease: 'expo.out' }, 1.2)
      .to(red, { x: 0, y: 0, duration: 0.7, ease: 'power3.inOut' }, 1.75)
      .set(red, { autoAlpha: 0 }, 2.45)
      // 3. the word glides onto the hero's own RANTAU; the paper fades off the page around it
      .add(() => {
        handed = true;
        resolve(true); // the tagline and buttons rise while the word is still moving
      }, 2.35)
      .to(skip, { autoAlpha: 0, duration: 0.2 }, 2.3)
      .to(pre, { backgroundColor: 'rgba(245, 246, 250, 0)', duration: 0.7, ease: 'power2.inOut' }, 2.35);

    if (heroWord) {
      // measured when the move starts, so the web font and any resize are settled
      tl.to(lock, {
        x: () => { const a = heroWord.getBoundingClientRect(), b = lock.getBoundingClientRect(); return a.left + a.width / 2 - (b.left + b.width / 2); },
        y: () => { const a = heroWord.getBoundingClientRect(), b = lock.getBoundingClientRect(); return a.top + a.height / 2 - (b.top + b.height / 2); },
        duration: 0.9, ease: 'expo.inOut', immediateRender: false,
      }, 2.3);
    }
    tl.add(() => { if (heroWord) gsap.set(heroWord, { opacity: 1 }); close(); }, 3.2);
  });
}
