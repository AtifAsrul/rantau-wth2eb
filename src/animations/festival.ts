// Festival Rantau 2027 (Festival.astro): the title slam, the icon row, the zone list, and the captions of the field's
// run. Wide screens with motion and WebGL get html.f3-on: the field itself is drawn by the 3D world
// (webgl/festival.ts, started by webgl/start.ts); this file slams each caption in as the run reaches it and brings
// the zone list in at the end. Everyone else gets the zone list on its own.
import { gsap, ScrollTrigger } from './scroll';
import { FT, chapterAt } from '../utils/festtime';

const motion = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;
const webgl = () => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } };
const span = (p: number, a: number, b: number) => Math.min(1, Math.max(0, (p - a) / (b - a)));

export function initFestival() {
  const root = document.querySelector<HTMLElement>('[data-f3]');
  if (!root) return;
  // the intro's tweens are set up only when the section is near, so none of their style reads land on page load
  if (motion()) { const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near.disconnect(); intro(); } }, { rootMargin: '100% 0px' }); near.observe(document.getElementById('festival')!); }

  // the zone list: one open at a time; pointing at a zone lights it in the field
  const btns = [...root.querySelectorAll<HTMLButtonElement>('[data-zone]')];
  const point = (i: number) => document.dispatchEvent(new CustomEvent('fest:zone', { detail: i }));
  btns.forEach((b, i) => {
    b.addEventListener('click', () => btns.forEach((x, k) => x.setAttribute('aria-expanded', String(k === i))));
    b.addEventListener('pointerenter', () => point(i));
    b.addEventListener('focus', () => point(i));
    b.addEventListener('pointerleave', () => point(-1));
    b.addEventListener('blur', () => point(-1));
  });

  if (!(matchMedia('(min-width: 900px)').matches && motion() && webgl())) return;
  document.documentElement.classList.add('f3-on');

  // the captions: the one for the part of the run on screen slams in, the last one leaves the way it came
  const chs = [...root.querySelectorAll<HTMLElement>('.f3__c')];
  let ch = -1;
  const show = (c: number) => {
    if (c === ch) return;
    const prev = chs[ch];
    ch = c;
    if (prev) gsap.to(prev, { yPercent: -20, opacity: 0, duration: 0.3, ease: 'power2.in', onComplete: () => { if (chs[ch] !== prev) prev.classList.remove('is-on'); } });
    const el = chs[c];
    if (!el) return; // 7: the zone list takes over
    el.classList.add('is-on');
    gsap.killTweensOf(el); // a fade-out still running from when it left would otherwise win
    gsap.set(el, { yPercent: 0, opacity: 1 });
    gsap.fromTo(el.querySelector('.f3__n'), { yPercent: 80, scale: 1.8, rotate: -8, opacity: 0 }, { yPercent: 0, scale: 1, rotate: 0, opacity: 1, duration: 0.7, ease: 'expo.out' });
    const disc = el.querySelector('.f3__dd');
    if (disc) gsap.fromTo(disc, { scale: 0.2, rotate: -40 }, { scale: 1, rotate: 0, duration: 0.8, ease: 'back.out(1.8)' });
    gsap.fromTo(el.querySelectorAll('.f3__ct, .f3__cb'), { y: 40, opacity: 0, clipPath: 'inset(-20% -10% 100% -10%)' }, { y: 0, opacity: 1, clipPath: 'inset(-20% -10% -45% -10%)', clearProps: 'clipPath', duration: 0.6, ease: 'power3.out', stagger: 0.08, delay: 0.1 });
  };
  ScrollTrigger.create({
    trigger: root, start: 'top top', end: 'bottom bottom',
    onUpdate: st => {
      const p = st.progress, side = span(p, FT.settle[0], FT.settle[1]);
      show(chapterAt(p));
      root.style.setProperty('--side', side.toFixed(3));
      root.classList.toggle('is-live', side > 0.5);
    },
    // entering (also by a jump into the middle of the run) shows the caption for where you landed
    onToggle: st => { if (st.isActive) show(chapterAt(st.progress)); },
  });
}

/** the name slams in letter by letter, the icons drop in, the description arrives a line at a time */
function intro() {
  const title = document.querySelector<HTMLElement>('[data-fest-title]');
  if (title) {
    const cs = title.querySelectorAll<HTMLElement>('.fest__c');
    gsap.fromTo(cs, { yPercent: 110, scale: 2.2, rotate: () => gsap.utils.random(-25, 25), opacity: 0, filter: 'blur(10px)' },
      { yPercent: 0, scale: 1, rotate: 0, opacity: 1, filter: 'blur(0px)', duration: 0.9, ease: 'expo.out', stagger: 0.035, clearProps: 'filter',
        scrollTrigger: { trigger: title, start: 'top 82%', once: true } });
  }
  const icons = document.querySelectorAll<HTMLElement>('[data-fest-icons] li');
  gsap.fromTo(icons, { y: 60, rotate: -6, opacity: 0 }, { y: 0, rotate: 0, opacity: 1, duration: 0.9, ease: 'back.out(2.2)', stagger: 0.09,
    scrollTrigger: { trigger: '[data-fest-icons]', start: 'top 88%', once: true } });
  gsap.fromTo('[data-fest-icons] .fest-icons__i', { scale: 0 }, { scale: 1, duration: 0.7, ease: 'back.out(3)', stagger: 0.09, delay: 0.15,
    scrollTrigger: { trigger: '[data-fest-icons]', start: 'top 88%', once: true } });
  const desc = document.querySelector<HTMLElement>('[data-fest-desc]');
  if (desc) gsap.fromTo(desc, { clipPath: 'inset(-20% -10% 100% -10%)', y: 30 }, { clipPath: 'inset(-20% -10% -45% -10%)', y: 0, duration: 1.2, ease: 'power3.out', clearProps: 'clipPath',
    scrollTrigger: { trigger: desc, start: 'top 85%', once: true } });
}
