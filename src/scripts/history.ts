// History: a sticky year that counts between milestones as you scroll, a
// scribbled line that draws down, and titles that rise in.
import { syncGsap, reduceMotion } from './scroll';

export function initHistory() {
  const root = document.querySelector<HTMLElement>('[data-history]');
  if (!root) return;
  const items = [...root.querySelectorAll<HTMLElement>('.milestone')];
  const years = items.map(li => +li.dataset.year!);
  const digits = [...root.querySelectorAll<HTMLElement>('[data-year] .digit > span')];
  const era = root.querySelector<HTMLElement>('[data-era]')!;
  const line = root.querySelector<SVGPathElement>('[data-line]')!;
  const section = root.closest<HTMLElement>('.history')!;
  document.documentElement.classList.add('js-history');

  let shown = String(years[0]);
  const write = (y: number) => {
    const s = String(Math.round(y)).padStart(4, '0');
    if (s === shown) return;
    [...s].forEach((d, i) => {
      const el = digits[i];
      if (el && el.textContent !== d) { el.textContent = d; el.classList.remove('roll'); void el.offsetWidth; el.classList.add('roll'); }
    });
    shown = s;
  };

  // titles rise as each milestone reaches the middle of the screen
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('is-in');
    era.textContent = (e.target as HTMLElement).dataset.era!;
    section.dataset.tone = (e.target as HTMLElement).dataset.tone!;
    if (reduceMotion()) write(+(e.target as HTMLElement).dataset.year!);
  }), { rootMargin: '-45% 0px -45% 0px' });
  items.forEach(li => io.observe(li));
  if (reduceMotion()) return;
  line.style.setProperty('--draw', '1');

  const smooth = (t: number) => t * t * (3 - 2 * t);
  // GSAP and Lenis load only when History is about to scroll into view.
  const near = new IntersectionObserver(async ([e]) => {
    if (!e.isIntersecting) return;
    near.disconnect();
    const { ScrollTrigger } = await syncGsap();
    ScrollTrigger.create({
      trigger: root.querySelector('.milestones'),
      start: 'top 55%',
      end: 'bottom 70%',
      scrub: 0.5,
      onUpdate(self) {
        line.style.setProperty('--draw', String(1 - self.progress));
        const mid = innerHeight * 0.5;
        const tops = items.map(li => li.getBoundingClientRect().top - mid);
        let i = -1;
        tops.forEach((t, k) => { if (t <= 0) i = k; });
        if (i === -1) return write(years[0]);
        if (i === items.length - 1) return write(years[i]);
        const span = tops[i + 1] - tops[i], t = Math.min(1, Math.max(0, -tops[i] / span));
        // hold on the milestone's year for the first 35% of the gap, then count
        write(years[i] + (years[i + 1] - years[i]) * smooth(Math.max(0, (t - 0.35) / 0.65)));
      },
    });
  }, { rootMargin: '100% 0px' });
  near.observe(root);
}
