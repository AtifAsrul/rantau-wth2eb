// The tali (the gasing's string) turns up all the way down the page as one pen line: wound round the hero slot
// (preloader), the History timeline and the UK (history.ts), and here the teh tarik poured in Join and the
// underline of the footer wordmark. Each length is drawn by the scroll as you pass it.
import { gsap } from './scroll';
import { animate, createDrawable } from 'animejs';
import { clamp } from '../utils/math';

const draw = (el: Element, start: string, end: string, extra?: (p: number) => void) => {
  const d = createDrawable(el);
  const o = { p: 0 };
  animate(d, { draw: '0 0', duration: 0 });
  gsap.to(o, {
    p: 1, ease: 'none', scrollTrigger: { trigger: el, start, end, scrub: 1 },
    onUpdate: () => { animate(d, { draw: `0 ${o.p.toFixed(4)}`, duration: 0 }); extra?.(o.p); },
  });
};

export function initTali() {
  // Join: the jug tips as the stream pours down past the four ways in
  const pour = document.querySelector<HTMLElement>('[data-pour]');
  const stream = pour?.querySelector('[data-tali="join"]');
  const jug = pour?.querySelector<SVGGElement>('[data-jug]');
  if (pour && stream && jug) {
    const d = createDrawable(stream);
    const o = { p: 0 };
    animate(d, { draw: '0 0', duration: 0 });
    gsap.to(o, {
      p: 1, ease: 'none', scrollTrigger: { trigger: pour, start: 'top 70%', end: 'bottom 80%', scrub: 1 },
      onUpdate: () => {
        const tip = clamp(o.p / 0.12);
        jug.setAttribute('transform', `translate(150 120) rotate(${(-35 * tip).toFixed(2)})`);
        animate(d, { draw: `0 ${clamp((o.p - 0.08) / 0.4).toFixed(4)}`, duration: 0 });
      },
    });
  }
  // Footer: the string runs under the wordmark, the last length of the line
  const under = document.querySelector('[data-tali="footer"] path');
  if (under) draw(under, 'top bottom', 'max'); // the page ends before it could reach mid-screen
}
