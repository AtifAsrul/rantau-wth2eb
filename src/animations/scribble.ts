// Pen marks draw themselves the first time they come on screen: the red rings round a word, the link underlines.
// anime.js createDrawable on each path (they all have pathLength 1). The overshoot at the end of a ring is in its
// path, so the pen finishes past where it started.
// Marks inside a rising title are looked up when they draw, not when the page starts: SplitText rebuilds a title's
// lines (and re-splits it when fonts land or the window resizes), so an element captured early may be gone.
import { animate, createDrawable } from 'animejs';
import { whenNear } from '../utils/motion';

const HIDE = 'svg[data-scribble] path';

function hide(root: Element) {
  root.querySelectorAll(HIDE).forEach(p => animate(createDrawable(p), { draw: '0 0', duration: 0 }));
}

/** Draw every mark inside `root` now. */
export function drawScribbles(root: Element) {
  root.querySelectorAll<SVGSVGElement>('svg[data-scribble]').forEach((svg, i) => {
    const paths = createDrawable(svg.querySelectorAll('path'));
    animate(paths, { draw: ['0 0', '0 1'], duration: 900 + (i % 3) * 120, delay: (_, j) => j * 160, ease: 'inOut(3)' });
  });
}

export function initScribbles() {
  const hero = document.getElementById('top');
  if (hero) hide(hero); // drawn by the preloader when it lets go
  const seen = new Set<Element>();
  document.querySelectorAll<SVGSVGElement>('svg[data-scribble]').forEach(svg => {
    if (svg.closest('#top')) return;
    const box = svg.closest('[data-rise]') ?? svg;
    if (seen.has(box)) return;
    seen.add(box);
    hide(box);
    whenNear(box, () => drawScribbles(box), '0px 0px -12% 0px');
  });
}
