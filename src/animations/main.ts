// The motion layer, in the order the page is met. Everything here is decoration over a complete static page:
// with reduced motion the page is left as written (no scrub, no fly-outs) apart from the doodles holding still.
import { startScroll, ScrollTrigger } from './scroll';
import { reduceMotion, whenNear } from '../utils/motion';
import { runPreloader } from './preloader';
import { initScribbles, drawScribbles } from './scribble';
import { initRise } from './rise';
import { initInkset } from './inkset';
import { initDoodles } from './doodles';
import { initProximity } from './proximity';
import { initBoard, initOdometers } from './numbers';
import { initHistory } from './history';
import { initTali } from './tali';
import { initPointer } from './pointer';
import { initCommittee } from './committee';
import { initKiteLine } from './kiteline';
import { initCrowd } from './crowd';
import { initV5, heroIn } from './v5';
import { initJump } from './jump';
import { initHeroKite } from './herokite';
import { initSeams } from './seams';
import { initBloom } from './bloom';
import { initHoverKit } from './hoverkit';

const html = document.documentElement;
initDoodles();
const street = document.querySelector('[data-crowd]');
if (street) whenNear(street, initCrowd, '1600px 0px');

if (reduceMotion()) {
  html.classList.remove('has-motion', 'has-world');
  initBloom(); // one still flower on hover
  initHeroKite(); // one still kite
} else {
  html.classList.add('has-motion');
  startScroll();
  const hero = document.getElementById('top');
  runPreloader().catch(() => false).then(placed => {
    heroIn(placed); // after the intro, and after proximity has split the name into letters
    if (hero) drawScribbles(hero);
    // Without WebGL the sticky stages fold back to drawn lists.
    const world = () => import('../webgl/start')
      .then(m => m.startWorld())
      .catch(() => { html.classList.remove('has-world', 'f3-on'); ScrollTrigger.refresh(); });
    if (!html.classList.contains('has-world')) return;
    // A menu jump can bypass the gasing. Warm the shared canvas near any of its stages.
    const stages = new IntersectionObserver(entries => {
      if (!entries.some(e => e.isIntersecting)) return;
      stages.disconnect();
      if (!reduceMotion()) world();
    }, { rootMargin: '800px 0px' });
    document.querySelectorAll('#facts, #festival, #highlights').forEach(el => stages.observe(el));
  });
  initProximity();
  initJump();
  initHeroKite();
  initPointer();
  initCommittee();
  // Give the intro a frame between groups of DOM reads. Keep the order deterministic
  // and do a single final measurement after fonts and all triggers are ready.
  const steps = [initRise, initScribbles, initInkset, initHistory, initV5, initBoard,
    initOdometers, initTali, initKiteLine, initBloom, initHoverKit, initSeams];
  function prepare() {
    const step = steps.shift();
    if (!step) {
      document.fonts.ready.then(() => ScrollTrigger.refresh());
      return;
    }
    step();
    requestAnimationFrame(prepare);
  }
  requestAnimationFrame(prepare);
}
