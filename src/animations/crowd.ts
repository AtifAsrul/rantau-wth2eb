// The footer's busy street. Crowd walk adapted from Skiper UI (skiper39 CrowdCanvas, itself after the Open Peeps
// crowd), ported from React to vanilla TS on the page's one GSAP ticker. Kept from it: each person crosses in 10s
// at a random timeScale of 0.5–1.5, bobs on a 0.25s yoyo of 10px, starts at a depth from power2.in, walks either
// way (mirrored with scaleX), is drawn in order of depth (anchorY), and is recycled when they leave.
// Changed: our own people (the crowd sprite sheet, or the doodle posters until it exists) scaled to the street;
// sprites multiply onto each other so overlapping ink shows through white paper; drawing runs only while the
// street is on screen; under reduced motion it draws one still frame. The street walks in front of the wordmark,
// so depth is scale (never height): every waist cut stays under the street's bottom edge.
import { gsap } from './scroll';
import { onScreen, reduceMotion } from '../utils/motion';

const X_DURATION = 10, Y_DURATION = 0.25, BOB = 10;
const rand = (a: number, b: number) => a + Math.random() * (b - a);

interface Peep { img: CanvasImageSource; sx: number; sy: number; sw: number; sh: number; x: number; y: number; w: number; h: number; anchorY: number; scaleX: number; depth: number; walk?: gsap.core.Timeline }

const load = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = no; i.src = src; });

export async function initCrowd() {
  const canvas = document.querySelector<HTMLCanvasElement>('[data-crowd]');
  if (!canvas) return;
  const ctx = canvas.getContext('2d')!;
  const { sheet, cols = '6', rows = '4', people = '', dir = '/doodles' } = canvas.dataset;

  // the cast: cells of the sheet, or one poster per person
  let cast: Omit<Peep, 'x' | 'y' | 'w' | 'h' | 'anchorY' | 'scaleX' | 'depth'>[] = [];
  try {
    if (sheet) {
      const img = await load(sheet);
      const c = Number(cols), r = Number(rows), sw = img.naturalWidth / c, sh = img.naturalHeight / r;
      for (let j = 0; j < r; j++) for (let i = 0; i < c; i++) cast.push({ img, sx: i * sw, sy: j * sh, sw, sh });
    } else {
      const imgs = await Promise.all(people.split(',').filter(Boolean).map(n => load(`${dir}/${n}.webp`).catch(() => null)));
      cast = imgs.filter((i): i is HTMLImageElement => !!i).map(img => ({ img, sx: 0, sy: 0, sw: img.naturalWidth, sh: img.naturalHeight }));
    }
  } catch { return; }
  if (!cast.length) return;

  let W = 0, H = 0, dpr = 1, size = 0;
  const available: Peep[] = cast.map(c => ({ ...c, x: 0, y: 0, w: 0, h: 0, anchorY: 0, scaleX: 1, depth: 0 }));
  const crowd: Peep[] = [];

  const resize = () => {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    size = Math.min(H * 0.9, 240); // a person's height (waist up) on this street
    [...available, ...crowd].forEach(fit);
  };

  // the street walks in front of the wordmark, so every waist-cut edge must stay under the canvas's bottom edge
  // (the ground line): depth is size, not height. Skiper39's power2.in spread is kept, so most people walk near
  // and full size, and a few further back are smaller and drawn first
  const fit = (p: Peep) => { p.h = size * (1 - p.depth * 0.38); p.w = p.h * (p.sw / p.sh); };
  const reset = (p: Peep) => {
    const direction = Math.random() > 0.5 ? 1 : -1;
    p.depth = gsap.parseEase('power2.in')(Math.random());
    fit(p);
    const startY = H - p.h * 0.94 + BOB * 1.5; // the bob's high point still keeps the cut below the edge
    let startX: number, endX: number;
    if (direction === 1) { startX = -p.w; endX = W; p.scaleX = 1; }
    else { startX = W + p.w; endX = 0; p.scaleX = -1; }
    p.x = startX; p.y = startY; p.anchorY = -p.depth; // further back is drawn first
    return { startY, endX };
  };

  const walk = (p: Peep, { startY, endX }: { startY: number; endX: number }) => {
    const tl = gsap.timeline({ paused: !running });
    tl.timeScale(rand(0.5, 1.5));
    tl.to(p, { duration: X_DURATION, x: endX, ease: 'none' }, 0);
    tl.to(p, { duration: Y_DURATION, repeat: X_DURATION / Y_DURATION, yoyo: true, y: startY - BOB }, 0);
    return tl;
  };

  const add = () => {
    if (!available.length) return null;
    const p = available.splice((Math.random() * available.length) | 0, 1)[0];
    p.walk = walk(p, reset(p)).eventCallback('onComplete', () => {
      crowd.splice(crowd.indexOf(p), 1);
      available.push(p);
      add();
    });
    crowd.push(p);
    crowd.sort((a, b) => a.anchorY - b.anchorY);
    return p;
  };

  const render = () => {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const p of crowd) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.scale(p.scaleX, 1);
      ctx.drawImage(p.img, p.sx, p.sy, p.sw, p.sh, 0, 0, p.w, p.h);
      ctx.restore();
    }
  };

  let running = false;
  const start = () => { if (running) return; running = true; crowd.forEach(p => p.walk?.resume()); gsap.ticker.add(render); };
  const stop = () => { if (!running) return; running = false; crowd.forEach(p => p.walk?.pause()); gsap.ticker.remove(render); };

  resize();
  // fill the street at once, everyone already part-way along
  // a few people with room between them (about 6 across a desktop, 3 on a phone), spread evenly along the street
  // Skiper39's initCrowd: everyone at once, each part-way along
  while (available.length) add()?.walk?.progress(Math.random());
  render();
  addEventListener('resize', () => { resize(); crowd.forEach(p => p.walk?.progress(p.walk.progress())); render(); });

  if (reduceMotion()) return;
  onScreen(canvas, on => (on ? start() : stop()), '120px 0px');
}
