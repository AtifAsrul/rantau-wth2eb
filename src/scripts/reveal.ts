// Scroll motion for the whole page, loaded on idle with GSAP:
//  [data-reveal]  headings rise line by line out of a mask (DY / Extrafazant SplitText)
//  [data-scrub]   statement paragraphs ink in word by word as you scroll (DY)
//  [data-count]   big numbers count up once ("5,800+", "100%", "7,400" keep their shape)
// Nothing is hidden before this runs, and anything already on screen is left alone.
import { syncGsap, reduceMotion } from './scroll';

export async function initReveal() {
  if (reduceMotion()) return;
  const { gsap, ScrollTrigger } = await syncGsap();
  const { SplitText } = await import('gsap/SplitText');
  gsap.registerPlugin(SplitText);
  await document.fonts?.ready;
  const below = (el: Element) => el.getBoundingClientRect().top > innerHeight * 0.92;

  document.querySelectorAll<HTMLElement>('[data-reveal]').forEach(el => {
    if (!below(el)) return;
    const split = SplitText.create(el, { type: 'lines', mask: 'lines', aria: 'none' });
    gsap.from(split.lines, { yPercent: 105, duration: 1.1, ease: 'expo.out', stagger: 0.08, scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
  });

  document.querySelectorAll<HTMLElement>('[data-scrub]').forEach(el => {
    const split = SplitText.create(el, { type: 'words', aria: 'none' });
    gsap.fromTo(split.words, { opacity: 0.16 }, { opacity: 1, ease: 'none', stagger: 0.1, scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 55%', scrub: 0.6 } });
  });

  document.querySelectorAll<HTMLElement>('[data-count]').forEach(el => {
    const m = el.textContent!.match(/^(\D*)([\d,]+)(\D*)$/);
    if (!m || !below(el)) return;
    const [, pre, num, post] = m, to = +num.replace(/,/g, ''), fmt = (n: number) => pre + (to >= 1000 && num.includes(',') ? Math.round(n).toLocaleString('en-GB') : String(Math.round(n))) + post;
    const o = { n: to < 1900 || to > 2100 ? 0 : to - 40 };
    el.textContent = fmt(o.n);
    gsap.to(o, { n: to, duration: 1.6, ease: 'power3.out', onUpdate: () => { el.textContent = fmt(o.n); }, scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
  });

  // the hand-drawn underline draws itself on links as they come into view
  document.querySelectorAll('.scribble:not(.is-on)').forEach(el => ScrollTrigger.create({ trigger: el, start: 'top 85%', once: true, onEnter: () => el.classList.add('is-on') }));
  ScrollTrigger.refresh();
}
