// The preloader lives only in the gasing's slot inside the hero title: the title itself is painted from the first
// frame (it is the LCP), and scrolling is never locked. While the page loads, the tali winds itself round the slot
// and a split-flap year waits on 1998; when fonts and the window are ready it riffles to 2026 (28 years), the
// string snaps off and the top drops in spinning. Skipped on a repeat visit in this tab and under reduced motion;
// a 3s failsafe always lets it go.
import { gsap } from './scroll';
import { animate, createDrawable } from 'animejs';
import { createBoard } from '../components/lib/split-flap-board/flap';
import { reduceMotion } from '../utils/motion';

const KEY = 'rantau:seen';
const MAX_WAIT = 1100; // ms before the year starts to riffle, however slow the load (riffle + drop adds ~1.3s)
const FAILSAFE = 3000;

export function runPreloader(): Promise<void> {
  const slot = document.querySelector<HTMLElement>('[data-gasing-home]');
  const count = slot?.querySelector<HTMLElement>('[data-count]');
  const top2d = slot?.querySelector<HTMLElement>('.hero__g2d');
  const wind = slot?.querySelectorAll('[data-tali-wind] path');
  let seen = false;
  try { seen = sessionStorage.getItem(KEY) === '1'; sessionStorage.setItem(KEY, '1'); } catch { /* private mode: just play */ }
  if (!slot || !count || !top2d || !wind?.length || seen || reduceMotion()) return Promise.resolve();

  return new Promise(resolve => {
    let done = false;
    const finish = () => { if (done) return; done = true; resolve(); };
    setTimeout(() => { gsap.set(top2d, { autoAlpha: 1, rotate: 0, scale: 1 }); count.hidden = true; finish(); }, FAILSAFE);

    count.hidden = false;
    const board = createBoard(count, ['1998']);
    gsap.set(top2d, { autoAlpha: 0, scale: 0.5, rotate: -140, transformOrigin: '50% 60%' });
    const string = createDrawable(wind);
    animate(string, { draw: '0 0', duration: 0 });
    const winding = animate(string, { draw: ['0 0', '0 1'], duration: 1400, ease: 'out(2)' });

    const loaded = document.readyState === 'complete' ? Promise.resolve() : new Promise(r => addEventListener('load', r, { once: true }));
    const ready = Promise.all([document.fonts?.ready, loaded]);
    const cap = new Promise(r => setTimeout(r, MAX_WAIT));
    const floor = new Promise(r => setTimeout(r, 450));

    Promise.all([Promise.race([ready, cap]), floor]).then(() => {
      if (done) return;
      winding.complete();
      const tl = board.flapTo(['2026']);
      tl.eventCallback('onComplete', () => {
        // the string snaps: it runs off the far end, and the top lands spinning out of it
        animate(string, { draw: ['0 1', '1 1'], duration: 380, ease: 'in(2)' });
        gsap.to(count, { autoAlpha: 0, y: 6, duration: 0.3, delay: 0.25, onComplete: () => { count.hidden = true; } });
        gsap.to(top2d, { autoAlpha: 1, scale: 1, rotate: 0, duration: 0.75, ease: 'back.out(1.8)', delay: 0.12, onComplete: finish });
      });
    });
  });
}
