// The world's entry point, loaded on its own after the preloader so three.js never delays the first paint.
import { createWorld } from './world';
import { gasing } from './gasing';
import { tingkat } from './tingkat';
import { ScrollTrigger } from '../animations/scroll';
import gasingSpec from '../vendor/animemake/specs/gasing.anime.js';
import tingkatSpec from '../vendor/animemake/specs/tingkat.anime.js';

/** Throws when WebGL is unavailable; the caller then drops `has-world` and the page keeps its drawn fallbacks. */
export function startWorld() {
  const world = createWorld();
  try {
    if (document.querySelector('[data-gasing-home]') && document.getElementById('facts')) world.add(gasingSpec, gasing);
    if (document.getElementById('highlights')) world.add(tingkatSpec, tingkat);
  } catch (e) {
    world.destroy(); // no orphan canvas or ticker behind the fallback
    throw e;
  }
  const html = document.documentElement;
  html.classList.add('world-on'); // the 3D objects take over from the drawn ones

  // Reduce Motion switched on with the page open: put the 3D away and fold the stages back to drawn lists
  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  mq.addEventListener('change', () => {
    if (!mq.matches) return;
    world.destroy();
    html.classList.remove('world-on', 'has-world');
    document.querySelectorAll<HTMLElement>('[data-fact], [data-tier]').forEach(el => { el.style.opacity = el.style.transform = el.style.pointerEvents = el.style.userSelect = ''; });
    ScrollTrigger.refresh();
  }, { once: true });
  return world;
}
