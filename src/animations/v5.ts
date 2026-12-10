// v5 motion, per the Figma "08 Motion" board: every move has a job, and reduced motion shows the last frame
// (main.ts never calls this then). Title spring, the hero coming in, reveals, counters, the kite in the bar that
// swings with the scroll, and hovers that know which side the pointer came in from.
import { gsap, ScrollTrigger, scrollVelocity } from './scroll';
import { SplitText } from 'gsap/SplitText';
import { finePointer } from '../utils/motion';
import { clamp } from '../utils/math';

gsap.registerPlugin(SplitText);

/** Figma "Title reveal": per character from opacity 0, y 36px, scaleY 1.4 → overshoot (scaleY .95, y −4) → rest, 22 ms apart, once. */
function charsIn(el: HTMLElement, delay = 0, trigger: false | Element = el) {
  const split = SplitText.create(el, { type: 'words,chars', wordsClass: 'ch-w' });
  gsap.set(split.chars, { transformOrigin: '50% 100%' });
  const tl = gsap.timeline({ delay, paused: !!trigger, onComplete: () => split.revert() })
    .fromTo(split.chars, { opacity: 0, y: 36, scaleY: 1.4 }, { opacity: 1, y: -4, scaleY: 0.95, duration: 0.42, ease: 'power3.out', stagger: 0.022 })
    .to(split.chars, { y: 0, scaleY: 1, duration: 0.5, ease: 'elastic.out(1, .45)', stagger: 0.022 }, 0.3);
  if (trigger) ScrollTrigger.create({ trigger, start: 'top 85%', once: true, onEnter: () => tl.play() });
  return tl;
}

export function initV5() {
  // section titles
  document.querySelectorAll<HTMLElement>('[data-chars]').forEach(el => charsIn(el));

  // blocks that simply arrive: up and out of a soft blur
  document.querySelectorAll<HTMLElement>('[data-reveal]').forEach(el => {
    gsap.from(el, { y: 40, opacity: 0, filter: 'blur(6px)', duration: 1, ease: 'expo.out', clearProps: 'filter',
      scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
  });

  // figures count up from zero, keeping their own punctuation ("5,800+", "100%"); a year counts from 1950
  document.querySelectorAll<HTMLElement>('[data-count-to]').forEach(el => {
    const raw = el.dataset.countTo!;
    const n = Number(raw.replace(/[^\d.]/g, ''));
    if (!n) return;
    const year = n > 1900 && n < 2100 && !raw.includes(',');
    const fmt = (v: number) => raw.replace(/[\d,.]+/, year ? String(Math.round(v)) : Math.round(v).toLocaleString('en-GB'));
    const o = { v: year ? 1950 : 0 };
    ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true,
      onEnter: () => gsap.to(o, { v: n, duration: 1.6, ease: 'expo.out', onUpdate: () => { el.textContent = fmt(o.v); } }) });
  });

  // hand-drawn icons wipe in once, left to right, as if inked (they are filled outlines, so a clip, not a stroke draw)
  document.querySelectorAll<SVGElement>('main .icon, footer .icon').forEach(el => {
    gsap.fromTo(el, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 0.9, ease: 'power2.inOut', clearProps: 'clipPath',
      scrollTrigger: { trigger: el, start: 'top 92%', once: true } });
  });

  // Vision: each phrase drifts into its own cell as it crosses the screen (scrubbed, so it settles with your scroll)
  document.querySelectorAll<HTMLElement>('[data-scatter-w]').forEach((w, i) => {
    gsap.fromTo(w, { x: (i % 2 ? 1 : -1) * (60 + (i * 37) % 90), y: 70, autoAlpha: 0 }, {
      x: 0, y: 0, autoAlpha: 1, ease: 'none',
      scrollTrigger: { trigger: w, start: 'top 98%', end: 'top 62%', scrub: 0.6 },
    });
  });
  // the value cards come in as one pile and fan out to overlap
  const vals = document.querySelector<HTMLElement>('[data-vals]');
  if (vals) {
    const cards = [...vals.querySelectorAll<HTMLElement>('[data-val]')];
    gsap.from(cards, {
      x: i => (1 - i) * (cards[0]?.offsetWidth ?? 300) * 0.62, y: -20, rotate: 0, ease: 'none',
      scrollTrigger: { trigger: vals, start: 'top 90%', end: 'top 45%', scrub: 0.6 },
    });
  }

  initLogoKite();
  if (finePointer()) initDirectional();
}

/** The hero arrives after the preloader: the name springs up letter by letter, the rest follows down the column. */
/** titlePlaced: the intro already landed RANTAU on the hero, so only the rest rises in. */
export function heroIn(titlePlaced = false) {
  const title = titlePlaced ? null : document.querySelector<HTMLElement>('[data-hero-title]');
  const tl = gsap.timeline();
  // global.css hides these before first paint (with a 2.5s CSS failsafe); take over from that failsafe now
  gsap.set(titlePlaced ? '[data-hero-in]' : '.hero__word, [data-hero-in]', { opacity: 1, animation: 'none' });
  if (title) {
    // proximity.ts wraps letters in .prox-c spans: spring those, so the two effects share the same letters
    const chars = title.querySelectorAll<HTMLElement>('.prox-c');
    if (chars.length) {
      gsap.set(chars, { transformOrigin: '50% 100%' });
      tl.fromTo(chars, { opacity: 0, y: 80, scaleY: 1.5 }, { opacity: 1, y: -6, scaleY: 0.94, duration: 0.5, ease: 'power3.out', stagger: 0.035 })
        .to(chars, { y: 0, scaleY: 1, duration: 0.7, ease: 'elastic.out(1, .4)', stagger: 0.035, clearProps: 'transform' }, 0.35);
    } else tl.add(charsIn(title, 0, false).play(), 0);
  }
  tl.fromTo('[data-hero-in]', { y: 28, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, ease: 'expo.out', stagger: 0.08 }, 0.25);
  return tl;
}

/** The kite in the bar: its string draws on load, it swings with scroll speed, and it climbs when you point at it. */
function initLogoKite() {
  const kite = document.querySelector<SVGGElement>('.bar [data-logo-kite]');
  const str = document.querySelector<SVGPathElement>('.bar [data-logo-string]');
  const flower = document.querySelector<SVGPathElement>('.bar [data-logo-flower]');
  if (!kite || !str) return;
  gsap.set(kite, { transformOrigin: '50% 100%' });
  gsap.fromTo(str, { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.2, ease: 'power2.inOut', delay: 0.4 });
  if (flower) gsap.from(flower, { rotate: -180, scale: 0, duration: 1.1, ease: 'back.out(2)', delay: 0.6 });
  const sway = gsap.quickTo(kite, 'rotation', { duration: 0.8, ease: 'power3.out' });
  let last = 0;
  gsap.ticker.add(() => {
    const v = clamp(scrollVelocity() / 30, -1, 1) * 14;
    if (Math.abs(v - last) > 0.1) { last = v; sway(v); }
  });
  const mark = document.querySelector<HTMLElement>('[data-mark]');
  mark?.addEventListener('pointerenter', () => {
    gsap.fromTo(kite, { y: 0 }, { y: -18, duration: 0.35, ease: 'power2.out', yoyo: true, repeat: 1 });
    if (flower) gsap.fromTo(flower, { rotate: 0 }, { rotate: 144, duration: 0.9, ease: 'expo.out' });
    gsap.fromTo(str, { attr: { d: 'M120 166C118 196 150 196 152 216C153 228 140 232 128 230' } },
      { attr: { d: 'M120 166C130 190 110 204 140 216C160 224 150 236 128 230' }, duration: 0.25, yoyo: true, repeat: 3, ease: 'sine.inOut' });
  });
}

/** Hovers that start where the pointer came in: a button's ink rises from that point, a row's wash slides from that edge. */
function initDirectional() {
  document.querySelectorAll<HTMLElement>('.btn').forEach(b => {
    const at = (e: PointerEvent) => {
      const r = b.getBoundingClientRect();
      b.style.setProperty('--mx', `${e.clientX - r.left}px`);
      b.style.setProperty('--my', `${e.clientY - r.top}px`);
    };
    b.addEventListener('pointerenter', at);
    b.addEventListener('pointerleave', at);
  });
  document.querySelectorAll<HTMLElement>('[data-wash]').forEach(row => {
    const side = (e: PointerEvent) => (e.clientY - row.getBoundingClientRect().top < row.offsetHeight / 2 ? -1 : 1);
    row.addEventListener('pointerenter', e => { row.style.setProperty('--from', String(side(e))); row.classList.add('is-wash'); });
    row.addEventListener('pointerleave', e => { row.style.setProperty('--from', String(side(e))); row.classList.remove('is-wash'); });
  });
}
