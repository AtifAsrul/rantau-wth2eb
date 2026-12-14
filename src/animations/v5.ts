// v5 motion, per the Figma "08 Motion" board: every move has a job, and reduced motion shows the last frame
// (main.ts never calls this then). Title spring, the hero coming in, reveals, counters, the kite in the bar that
// swings with the scroll, and hovers that know which side the pointer came in from.
import { gsap, ScrollTrigger, scrollVelocity } from './scroll';
import { SplitText } from 'gsap/SplitText';
import { finePointer } from '../utils/motion';
import { clamp } from '../utils/math';
import { MID, SLOW, SPRING } from './tempo';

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

/** The navy highlights in long copy wipe on as each comes well into view (a dialog's open on its first show). */
function initEmphasis() {
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('is-on');
    io.unobserve(e.target);
  }), { rootMargin: '0px 0px -18% 0px' });
  document.querySelectorAll('[data-hl]').forEach(el => io.observe(el));
}

export function initV5() {
  initEmphasis();
  // Split just before entry. Measuring and splitting all seven headings on
  // the first frame forces repeated layout while the intro is playing.
  document.querySelectorAll<HTMLElement>('[data-chars]').forEach(el => {
    ScrollTrigger.create({ trigger: el, start: 'top 115%', once: true, onEnter: () => charsIn(el) });
  });

  // blocks that simply arrive: up and out of a soft blur
  document.querySelectorAll<HTMLElement>('[data-reveal]').forEach(el => {
    gsap.from(el, { y: 40, opacity: 0, filter: 'blur(6px)', duration: 1, ease: 'expo.out', clearProps: 'filter',
      scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
  });

  // figures arrive a character at a time ("1", "9", "9", "8"), each rising out of a soft blur with a little
  // overshoot (reel: staggered digits). The characters are the final text from the start, so nothing reflows.
  document.querySelectorAll<HTMLElement>('[data-count-to]').forEach(el => {
    const raw = el.textContent!.trim();
    el.innerHTML = `<span class="sr-only">${raw}</span>` + [...raw].map(ch => `<span class="dg" aria-hidden="true">${ch}</span>`).join('');
    const dg = el.querySelectorAll<HTMLElement>('.dg');
    gsap.set(dg, { yPercent: 60, opacity: 0, filter: 'blur(4px)' });
    ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true,
      onEnter: () => gsap.to(dg, { yPercent: 0, opacity: 1, filter: 'blur(0px)', duration: SLOW * 1.5, ease: SPRING, stagger: 0.06, clearProps: 'filter' }) });
  });
  // the Key Facts reveal builds dozens of from-random tweens: set them up only as the grid comes near, so their
  // style reads stay off the page load
  const bento = document.querySelector('.bento');
  if (bento) { const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near.disconnect(); factsIn(); walkers(); } }, { rootMargin: '120% 0px' }); near.observe(bento); }

  // hand-drawn icons wipe in once, left to right, as if inked (they are filled outlines, so a clip, not a stroke draw)
  // one batched trigger for them all (one per icon was a measurable load cost); the festival's icons have their own entrance
  const icons = [...document.querySelectorAll<SVGElement>('main .icon, footer .icon')].filter(el => !el.closest('#festival'));
  gsap.set(icons, { clipPath: 'inset(0 100% 0 0)' });
  ScrollTrigger.batch(icons, { start: 'top 92%', once: true,
    onEnter: batch => gsap.to(batch, { clipPath: 'inset(0 0% 0 0)', duration: 0.9, ease: 'power2.inOut', stagger: 0.05, clearProps: 'clipPath' }) });

  // Vision: each phrase drifts into its own cell as it crosses the screen (scrubbed, so it settles with your scroll)
  document.querySelectorAll<HTMLElement>('[data-scatter-w]').forEach((w, i) => {
    gsap.fromTo(w, { x: (i % 2 ? 1 : -1) * (60 + (i * 37) % 90), y: 70, autoAlpha: 0 }, {
      x: 0, y: 0, autoAlpha: 1, ease: 'none',
      scrollTrigger: { trigger: w, start: 'top 98%', end: 'top 62%', scrub: 0.6 },
    });
  });
  // What we hold to: each word inks in left to right as its row crosses the screen (scrubbed, ending on the full
  // word), then the bunga raya chop presses on once, with a little squash, like a stamp hitting paper
  document.querySelectorAll<HTMLElement>('[data-val]').forEach(row => {
    const ink = row.querySelector<HTMLElement>('.val__ink'), chop = row.querySelector<SVGElement>('[data-val-chop]');
    // the clip reaches past the box so italic overhangs and descenders are never cut
    if (ink) gsap.fromTo(ink, { clipPath: 'inset(-20% 110% -35% -8%)' }, { clipPath: 'inset(-20% -8% -35% -8%)', ease: 'none',
      scrollTrigger: { trigger: row, start: 'top 85%', end: 'center 45%', scrub: 0.5 } });
    if (chop) gsap.timeline({ scrollTrigger: { trigger: row, start: 'center 50%', once: true } })
      .fromTo(chop, { scale: 1.8, rotate: -24, autoAlpha: 0 }, { scale: 0.9, rotate: 0, autoAlpha: 1, duration: MID, ease: 'power3.in', transformOrigin: '50% 50%' })
      .to(chop, { scale: 1, duration: SLOW, ease: SPRING });
  });

  initLogoKite();
  initRoll();
  if (finePointer()) initDirectional();
}

/** Every pill button and arrow link gets the same label rollover (global.css .roll): its words are copied once,
 *  the copy waits below, and on hover the label rolls up and away as the copy rolls into its place. */
function initRoll() {
  document.querySelectorAll<HTMLElement>('.btn, .arrow').forEach(b => {
    const label = [...b.childNodes].find(n => n.textContent!.trim() && (n.nodeType === Node.TEXT_NODE || (n instanceof HTMLSpanElement && !n.classList.contains('sr-only'))));
    if (!label) return;
    const roll = document.createElement('span');
    roll.className = 'roll';
    const a = document.createElement('span'), copy = document.createElement('span');
    a.textContent = copy.textContent = label.textContent!.trim();
    copy.setAttribute('aria-hidden', 'true');
    roll.append(a, copy);
    label.replaceWith(roll);
  });
}

/** The hero arrives after the preloader: the name springs up letter by letter, the rest follows down the column. */
/** titlePlaced: the intro already landed RANTAU on the hero, so only the rest rises in. */
export function heroIn(titlePlaced = false) {
  const title = titlePlaced ? null : document.querySelector<HTMLElement>('[data-hero-title]');
  const tl = gsap.timeline();
  // Take over from the CSS failsafe on repeat visits.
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
  if (!kite || !str) return;
  gsap.set(kite, { transformOrigin: '50% 100%' });
  gsap.fromTo(str, { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.2, ease: 'power2.inOut', delay: 0.4 });
  const sway = gsap.quickTo(kite, 'rotation', { duration: 0.8, ease: 'power3.out' });
  let last = 0;
  gsap.ticker.add(() => {
    const v = clamp(scrollVelocity() / 30, -1, 1) * 14;
    if (Math.abs(v - last) > 0.1) { last = v; sway(v); }
  });
  const mark = document.querySelector<HTMLElement>('[data-mark]');
  mark?.addEventListener('pointerenter', () => {
    gsap.fromTo(kite, { y: 0 }, { y: -18, duration: 0.35, ease: 'power2.out', yoyo: true, repeat: 1 });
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

/** Key facts, drawn in with the scroll (scrubbed, so scrolling back undoes it): the bento's rules draw on, the 42
 *  dots pop in a scattered wave in 10 fps steps with every seventh turning red last, the UK outline draws itself and
 *  the seven pins drop in, the walkers come in from the right, the 1998 rider and the satay man wipe in. */
function factsIn() {
  const bento = document.querySelector<HTMLElement>('.bento');
  if (!bento) return;
  const dots = [...bento.querySelectorAll<HTMLElement>('[data-dots] > span')];
  const red = dots.filter((_, i) => (i + 1) % 7 === 0), ink = dots.filter((_, i) => (i + 1) % 7 !== 0);
  const map = bento.querySelector<SVGElement>('[data-mini-map]');
  const pins = bento.querySelectorAll<HTMLElement>('.mini__pin');
  const tl = gsap.timeline({ defaults: { ease: 'none' } })
    .fromTo(bento, { '--ln': 0 }, { '--ln': 1, duration: 1.2, ease: 'power2.inOut' }, 0)
    .fromTo(ink, { scale: 0 }, { scale: 1, duration: 0.3, ease: 'steps(3)', stagger: { each: 0.025, from: 'random' } }, 0.25)
    .fromTo(red, { scale: 0, backgroundColor: 'var(--ink)' }, { scale: 1, duration: 0.3, ease: 'steps(3)', stagger: 0.06 }, '>-0.1')
    .to(red, { backgroundColor: 'var(--red)', duration: 0.2, ease: 'steps(2)', stagger: 0.05 })
    .fromTo(map, { '--draw': 1 }, { '--draw': 0, duration: 0.9, ease: 'power1.inOut' }, 0.35)
    .fromTo(pins, { y: -26, scale: 0 }, { y: 0, scale: 1, duration: 0.35, ease: 'bounce.out', stagger: 0.09 }, 1.1)
    .fromTo('[data-walkers]', { xPercent: 70, autoAlpha: 0 }, { xPercent: 0, autoAlpha: 1, duration: 0.8, ease: 'power3.out' }, 0.4)
    .fromTo('[data-fact-who]', { clipPath: 'inset(0 0 0 100%)' }, { clipPath: 'inset(0 0 0 0%)', duration: 0.7, ease: 'power2.out' }, 0.2)
    .fromTo('[data-fact-art]', { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: 0.7, ease: 'power2.out' }, 0.9);
  // the stage is sticky on wide screens with the world on, so the bento sits still while this plays
  ScrollTrigger.create({ trigger: bento, start: 'top 85%', end: () => `+=${Math.max(innerHeight * 0.75, bento.offsetHeight * 0.9)}`, scrub: 0.5, animation: tl });
}

/** 5,800+: each walker walks in place (its own loop) while the street carries them right to left; whoever leaves
 *  on the left comes back on the right, so six people make an endless street. Runs only while it can be seen. */
function walkers() {
  const street = document.querySelector<HTMLElement>('[data-walkers]');
  if (!street) return;
  const people = [...street.querySelectorAll<HTMLElement>('[data-walker]')];
  const set = people.map(p => gsap.quickSetter(p, 'x', 'px'));
  let xs: number[] = [], span = 0, w = 0;
  const lay = () => {
    w = people[0].offsetWidth;
    // the loops carry a lot of white round each figure, so they walk close: 55% of a frame apart
    span = Math.max(street.offsetWidth + w, people.length * w * 0.55);
    xs = people.map((_, i) => i * (span / people.length));
  };
  lay();
  addEventListener('resize', lay);
  let on = false;
  new IntersectionObserver(([en]) => { on = en.isIntersecting; }).observe(street);
  gsap.ticker.add((_, dt) => {
    if (!on) return;
    const v = (w * 0.38) * dt / 1000; // about a third of a body a second: a stroll
    xs.forEach((x, i) => { let n = x - v; if (n < -w) n += span; xs[i] = n; set[i](n); });
  });
}
