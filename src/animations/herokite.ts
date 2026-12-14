// The hero's kite: a small layang-layang (the logo's diamond) flying a tilted loop round RANTAU, all the time, at the
// screen's own frame rate. The loop has depth: on its far half the kite is drawn in a layer behind the letters,
// smaller, showing the plain back of its sail; on its near half it comes round in front, bigger, face on. It banks
// into the turns and its tail swings. Nothing here listens to the pointer.
// Waits for the intro; stops off screen. Reduced motion: one still kite at the top right, in front.
import { gsap } from './scroll';
import { onScreen, reduceMotion } from '../utils/motion';

const NS = 'http://www.w3.org/2000/svg';
const LAP = 7; // seconds per lap round the word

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

  // two layers, each holding the kite drawn once: the face in front, the back behind; only the transform and the
  // tail change per frame
  const layer = (cls: string, art: string) => {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', `hk ${cls}`);
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    const g = document.createElementNS(NS, 'g');
    g.innerHTML = `${art}<g data-tail></g>`;
    svg.append(g);
    return { svg, g, tail: g.querySelector('[data-tail]')! };
  };
  const behind = layer('hk--back', back), front = layer('hk--front', face);
  title.prepend(behind.svg);
  title.append(front.svg);

  // the loop is measured once per layout, not every frame
  let box = { cx: 0, cy: 0, rx: 0, ry: 0, h: 0 };
  const measure = () => {
    const r = word.getBoundingClientRect(), t = title.getBoundingClientRect();
    box = { cx: r.left - t.left + r.width / 2, cy: r.top - t.top + r.height * 0.46, rx: r.width * 0.56, ry: r.height * 0.42, h: r.height };
  };
  const tip = -0.18, still = LAP * 0.21;
  let running = false, t0 = 0, held = still;
  const draw = (time: number) => {
    const theta = -Math.PI * 0.15 + (time / LAP) * Math.PI * 2;
    const ox = Math.cos(theta) * box.rx, oy = Math.sin(theta) * box.ry;
    const x = box.cx + ox * Math.cos(tip) - oy * Math.sin(tip), y = box.cy + ox * Math.sin(tip) + oy * Math.cos(tip);
    const near = Math.sin(theta); // +1 nearest the viewer, -1 furthest behind the letters
    const size = box.h * (0.16 + 0.24 * (near + 1) / 2) / 100; // px per drawing unit
    const bank = -Math.cos(theta) * 22 + Math.sin(time * 2.3) * 3; // leans the way it heads, with a little flutter
    const on = near >= 0 ? front : behind, off = near >= 0 ? behind : front;
    off.g.style.display = 'none';
    on.g.style.display = '';
    on.tail.innerHTML = tail(Math.sin(time * 5.5) * 9);
    on.g.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${bank.toFixed(2)}) scale(${size.toFixed(4)}) translate(-50 -42)`);
  };
  measure();
  addEventListener('resize', () => { measure(); if (!running) draw(still); });
  document.fonts?.ready.then(measure);

  if (reduceMotion()) { draw(still); return; }

  const tick = (time: number) => draw(held + time - t0);
  const run = (on: boolean) => {
    if (on && !running) { running = true; t0 = gsap.ticker.time; gsap.ticker.add(tick); }
    if (!on && running) { running = false; held += gsap.ticker.time - t0; gsap.ticker.remove(tick); }
  };
  draw(still);
  const go = () => { measure(); onScreen(title, run, '80px 0px'); };
  // it takes off once the intro has gone
  if (document.documentElement.classList.contains('has-preload')) document.addEventListener('rantau:intro-done', () => setTimeout(go, 300), { once: true });
  else go();
}
