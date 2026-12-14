// One motion spec for the whole site, so every new move shares the same clock: three durations, two eases and a
// 10 fps step clock for the hand-made, stop-motion moments (the logo's flowers, the letter's wax seal).
import { gsap } from './scroll';

export const FAST = 0.16, MID = 0.24, SLOW = 0.4;
export const EASE = 'power2.out', SPRING = 'back.out(2)';

const ten = new Set<(frame: number) => void>();
let acc = 0, frame = 0;
const tick = (_t: number, dms: number) => {
  acc += dms;
  if (acc < 100) return;
  acc %= 100;
  frame++;
  ten.forEach(fn => fn(frame));
};

/** Runs fn ten times a second (on whole frames, like animation on twos at 20 fps) until the returned stop is called. */
export function onTen(fn: (frame: number) => void): () => void {
  if (!ten.size) gsap.ticker.add(tick);
  ten.add(fn);
  return () => { ten.delete(fn); if (!ten.size) gsap.ticker.remove(tick); };
}
