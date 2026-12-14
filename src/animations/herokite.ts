// The hero's kite: a small layang-layang (the logo's diamond) flying a tilted loop round RANTAU, on twos at 10 fps
// like stop-motion. The loop has depth: on its far half the kite is drawn in a layer behind the letters, smaller,
// showing the plain back of its sail; on its near half it comes round in front, bigger, face on. So it visibly passes
// behind the word and back out in front of it. Its tail swings and it banks into the turns each frame.
// Waits for the intro; stops off screen. Reduced motion: one still kite at the top right, in front.
import { onTen } from './tempo';
import { onScreen, reduceMotion } from '../utils/motion';

const NS = 'http://www.w3.org/2000/svg';
const LAP = 56; // frames per lap: 5.6 s round the word

// drawn in a 100 × 190 box, the spars crossing at (50, 42)
const face = `
  <path d="M50 2L98 42L50 112L2 42Z" fill="var(--ink)" stroke="var(--ink)" stroke-width="3" stroke-linejoin="round"/>
  <path d="M50 2V112M2 42C22 36 78 36 98 42" fill="none" stroke="var(--paper)" stroke-width="2.4"/>
  <circle cx="50" cy="42" r="6" fill="var(--red)"/><circle cx="50" cy="42" r="2" fill="var(--paper)"/>`;
// the back of the sail: paper, with the spars showing through as ink
const back = `
  <path d="M50 2L98 42L50 112L2 42Z" fill="var(--paper)" stroke="var(--ink)" stroke-width="3" stroke-linejoin="round"/>
  <path d="M50 2V112M2 42C22 36 78 36 98 42" fill="none" stroke="var(--ink)" stroke-width="2"/>`;
const tail = (swing: number) => {
  const s = swing.toFixed(1), h = (swing * 0.6).toFixed(1);
  return `<path d="M50 112C${40 + swing} 132 ${60 - swing} 146 ${50 + +h} 164S${50 - swing} 180 ${50 + +s} 188" fill="none" stroke="var(--ink)" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M${50 + swing * 0.4} 140l-8 -5v10zM${50 + swing * 0.4} 140l8 -5v10z" fill="var(--red)"/>
    <path d="M${50 + +h} 168l-7 -4v8zM${50 + +h} 168l7 -4v8z" fill="var(--red)"/>`;
};

export function initHeroKite() {
  const title = document.querySelector<HTMLElement>('[data-hero-title]');
  const word = title?.querySelector<HTMLElement>('[data-hero-word]');
  if (!title || !word) return;

  const layer = (cls: string) => {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', `hk ${cls}`);
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    const g = document.createElementNS(NS, 'g');
    svg.append(g);
    return { svg, g };
  };
  const behind = layer('hk--back'), front = layer('hk--front');
  title.prepend(behind.svg);
  title.append(front.svg);

  let frame = 0, theta = -Math.PI * 0.15;
  const draw = () => {
    const r = word.getBoundingClientRect(), t = title.getBoundingClientRect();
    // the loop, in the title's own coordinates, a little wider than the word and tipped like a ring seen from above
    const cx = r.left - t.left + r.width / 2, cy = r.top - t.top + r.height * 0.46;
    const rx = r.width * 0.56, ry = r.height * 0.42, tip = -0.18;
    const ox = Math.cos(theta) * rx, oy = Math.sin(theta) * ry;
    const x = cx + ox * Math.cos(tip) - oy * Math.sin(tip), y = cy + ox * Math.sin(tip) + oy * Math.cos(tip);
    const near = Math.sin(theta); // +1 nearest the viewer, -1 furthest behind the letters
    const size = r.height * (0.16 + 0.24 * (near + 1) / 2) / 100; // px per drawing unit
    // banking into the turn: it leans the way it is heading, with a jitter like a hand-held frame
    const jit = Math.sin(frame * 12.9898) * 3;
    const bank = -Math.cos(theta) * 24 + jit;
    const swing = Math.sin(frame * 0.9) * 9;
    const on = near >= 0 ? front : behind, off = near >= 0 ? behind : front;
    off.g.innerHTML = '';
    on.g.innerHTML = (near >= 0 ? face : back) + tail(swing);
    on.g.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${bank.toFixed(1)}) scale(${size.toFixed(3)}) translate(-50 -42)`);
  };

  if (reduceMotion()) { theta = Math.PI * 0.32; draw(); return; }

  let stop: (() => void) | null = null;
  const step = () => { frame++; theta += (Math.PI * 2) / LAP; draw(); };
  const run = (on: boolean) => {
    if (on && !stop) { draw(); stop = onTen(step); }
    if (!on && stop) { stop(); stop = null; }
  };
  const go = () => onScreen(title, run, '80px 0px');
  // the intro lands its RANTAU on this one: the kite only takes off once it has
  if (document.documentElement.classList.contains('has-preload')) document.addEventListener('rantau:intro-done', () => setTimeout(go, 500), { once: true });
  else go();
  addEventListener('resize', () => { if (!stop) draw(); });
}
