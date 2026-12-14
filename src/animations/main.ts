// The motion layer, in the order the page is met. Everything here is decoration over a complete static page:
// with reduced motion the page is left as written (no scrub, no fly-outs) apart from the doodles holding still.
import { startScroll, ScrollTrigger } from './scroll';
import { reduceMotion } from '../utils/motion';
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
import { initKite } from './kite';
import { initHeroKite } from './herokite';
import { initSeams } from './seams';
import { initBloom } from './bloom';
import { initHoverKit } from './hoverkit';

const html = document.documentElement;

if (reduceMotion()) {
  html.classList.remove('has-motion', 'has-world');
  initCrowd(); // one still frame of the street
  initBloom(); // one still flower on hover
  initHeroKite(); // one still kite
} else {
  html.classList.add('has-motion');
  startScroll();
  const hero = document.getElementById('top');
  runPreloader().catch(() => false).then(placed => {
    heroIn(placed); // after the intro, and after proximity has split the name into letters
    if (hero) drawScribbles(hero);
    // the 3D world loads after the intro has closed (parsing three.js mid-glide drops frames); without WebGL the sticky stages fold back to drawn lists
    const world = () => import('../webgl/start')
      .then(m => m.startWorld())
      .catch(() => { html.classList.remove('has-world', 'f3-on'); ScrollTrigger.refresh(); });
    if (html.classList.contains('has-world')) {
      // and only once the hero has finished rising (~.6 s after the intro closes)
      if (html.classList.contains('has-preload')) document.addEventListener('rantau:intro-done', () => setTimeout(world, 650), { once: true });
      else world();
    }
  });
  initRise(); // before the scribbles: it rebuilds the titles the rings sit in
  initScribbles();
  initInkset();
  initDoodles();
  initProximity();
  initV5();
  initKite();
  initHeroKite();
  initSeams();
  initBoard();
  initOdometers();
  initHistory();
  initTali();
  initPointer();
  initCommittee();
  initKiteLine();
  initCrowd();
  initBloom();
  initHoverKit();
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
}
