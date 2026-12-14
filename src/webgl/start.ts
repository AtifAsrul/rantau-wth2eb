// The world's entry point, loaded on its own after the preloader so three.js never delays the first paint.
import { createWorld } from './world';
import { gasing } from './gasing';
import { tingkat } from './tingkat';
import { festival } from './festival';
import { ScrollTrigger } from '../animations/scroll';
import gasingSpec from '../vendor/animemake/specs/gasing.anime.js';
import tingkatSpec from '../vendor/animemake/specs/tingkat.anime.js';
import festivalSpec from '../vendor/animemake/specs/festival.anime.js';

// Each object's build is ~20 ms of geometry: one at a time in idle time, so nothing on screen stalls (built in one
// go it was a 60+ ms freeze, right as the intro's word landed)
const idle = () => new Promise<void>(r => 'requestIdleCallback' in window ? requestIdleCallback(() => r(), { timeout: 600 }) : setTimeout(r, 40));

/** Rejects when WebGL is unavailable; the caller then drops `has-world` and the page keeps its drawn fallbacks. */
export async function startWorld() {
  const world = createWorld();
  try {
    if (document.getElementById('facts')) { await idle(); world.add(gasingSpec, gasing); }
    if (document.getElementById('highlights')) { await idle(); world.add(tingkatSpec, tingkat); }
    // the festival field only runs where its sticky track does (wide screens; festival.ts sets f3-on)
    if (document.documentElement.classList.contains('f3-on')) { await idle(); world.add(festivalSpec, festival); }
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
    html.classList.remove('world-on', 'has-world', 'f3-on');
    document.querySelectorAll<HTMLElement>('[data-fact], [data-tier]').forEach(el => { el.style.opacity = el.style.transform = el.style.pointerEvents = el.style.userSelect = ''; el.inert = false; });
    ScrollTrigger.refresh();
  }, { once: true });
  return world;
}
