// The intro (components/Preloader.astro), cut like dmat.yt's "Rose Petal" edit breakdown: a new medium every beat and a
// hard cut between them. ~5 s, first visit in a tab only (Base.astro adds html.has-preload before first paint), skipped
// by the button, Esc, a click or a key; a 7 s failsafe always lets the page through. The big RANTAU is painted from
// the first frame so the page has its largest text up at once.
import { gsap } from './scroll';

const KEY = 'rantau:seen';
const NAVY = '#0B1033', PAPER = '#F5F6FA', RED = '#B4182D';

/** Blocks of the bunga raya dissolve and re-form as a songket star (the reel's pixel dissolve + glyph mosaic). */
function mosaic(canvas: HTMLCanvasElement) {
  const g = canvas.getContext('2d')!;
  const dpr = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight;
  canvas.width = W * dpr; canvas.height = H * dpr; g.scale(dpr, dpr);
  const cell = Math.max(10, Math.round(Math.min(W, H) / 46)), cols = Math.ceil(W / cell), rows = Math.ceil(H / cell);
  const cx = W / 2, cy = H / 2, R = Math.min(W, H) * 0.34;
  // the flower: five petals round a centre; the star: an eight-point songket star (two squares, one turned 45°)
  const inFlower = (x: number, y: number) => {
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + i * (Math.PI * 2 / 5), px = cx + Math.cos(a) * R * 0.45, py = cy + Math.sin(a) * R * 0.45;
      if (Math.hypot(x - px, y - py) < R * 0.4) return true;
    }
    return Math.hypot(x - cx, y - cy) < R * 0.2;
  };
  const inStar = (x: number, y: number) => {
    const dx = Math.abs(x - cx), dy = Math.abs(y - cy), s = R * 0.62;
    const sq = dx < s && dy < s, dia = dx + dy < s * 1.42;
    const checker = ((Math.floor(x / cell) + Math.floor(y / cell)) & 1) === 0;
    return (sq || dia) && (checker || dx + dy < s * 0.5);
  };
  const cells: { x: number; y: number; a: boolean; b: boolean; r: number }[] = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = i * cell + cell / 2, y = j * cell + cell / 2;
    const a = inFlower(x, y), b = inStar(x, y);
    if (a || b) cells.push({ x: i * cell, y: j * cell, a, b, r: Math.random() });
  }
  /** k: 0 → flower appearing, 0.5 → full flower, 1 → star */
  return (k: number) => {
    g.fillStyle = NAVY; g.fillRect(0, 0, W, H);
    g.fillStyle = RED;
    for (const c of cells) {
      const on = k < 0.5 ? c.a && c.r < k * 2.2 : (c.r < (k - 0.5) * 2 ? c.b : c.a);
      if (on) g.fillRect(c.x + 1, c.y + 1, cell - 2, cell - 2);
    }
  };
}

export function runPreloader(): Promise<void> {
  const html = document.documentElement;
  const pre = document.querySelector<HTMLElement>('[data-pre]');
  if (!pre || !html.classList.contains('has-preload')) return Promise.resolve();
  try { sessionStorage.setItem(KEY, '1'); } catch { /* private mode: it just plays again next time */ }
  const q = <T extends Element = HTMLElement>(s: string) => pre.querySelector<T>(s)!;
  const qa = (s: string) => [...pre.querySelectorAll<HTMLElement>(s)];
  // the intro always opens on the hero, whatever scroll the browser restored
  history.scrollRestoration = 'manual';
  scrollTo(0, 0);
  window.__lenis?.scrollTo(0, { immediate: true });
  window.__lenis?.stop();

  return new Promise(resolve => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      tl.kill();
      gsap.to(pre, { autoAlpha: 0, duration: 0.35, ease: 'power2.out', onComplete: () => {
        html.classList.remove('has-preload');
        pre.remove();
        window.__lenis?.start();
        resolve();
      } });
      removeEventListener('keydown', onKey);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') finish(); };
    addEventListener('keydown', onKey);
    pre.addEventListener('click', finish);
    setTimeout(finish, 7000);

    const draw = mosaic(q<HTMLCanvasElement>('[data-pre-px]'));
    const px = { k: 0 };
    const guides = q('[data-pre-guides]'), kite = q('[data-pre-kite]'), word = q('[data-pre-word]');
    const crops = qa('[data-pre-crop]'), path = q('[data-pre-path] path'), pop = qa('[data-pre-pop] span');

    gsap.set([q('[data-pre-dots]').children, kite, q('[data-pre-tag]'), q('[data-pre-meta]')], { autoAlpha: 0 });
    gsap.set(guides, { clipPath: 'inset(0 100% 100% 0)' });
    gsap.set(kite, { transformOrigin: '50% 29%' }); // the bunga raya at the spar cross

    const tl = gsap.timeline({ onComplete: finish });
    tl
      // 1. cut-out subject on guides and crosshairs
      .to(guides, { clipPath: 'inset(0 0% 0% 0)', duration: 0.7, ease: 'power2.inOut' }, 0)
      .to(q('[data-pre-dots]').children, { autoAlpha: 1, scale: 1, duration: 0.25, stagger: 0.08, ease: 'back.out(3)', startAt: { scale: 0 } }, 0.35)
      .fromTo(kite, { autoAlpha: 0, scale: 0.7 }, { autoAlpha: 1, scale: 1, duration: 0.5, ease: 'expo.out' }, 0.2)
      .set(q('[data-pre-tag]'), { autoAlpha: 1 }, 0.75)
      // 2. title lock-up with its micro column
      .fromTo(word, { yPercent: 0 }, { yPercent: -4, duration: 0.6, ease: 'power2.out' }, 0.8)
      .set(q('[data-pre-meta]'), { autoAlpha: 1 }, 0.95)
      // 3. macro push-in to the flower, then a hard cut to navy
      .to([guides, q('[data-pre-dots]'), q('[data-pre-tag]'), q('[data-pre-meta]'), word], { autoAlpha: 0, duration: 0.15 }, 1.45)
      .to(kite, { scale: 26, duration: 0.5, ease: 'power3.in' }, 1.4)
      .set(pre, { backgroundColor: NAVY }, 1.9)
      .set(kite, { autoAlpha: 0 }, 1.9)
      // 4. pixel-block dissolve into the songket star
      .set(q('[data-pre-px]'), { opacity: 1 }, 1.9)
      .to(px, { k: 1, duration: 0.8, ease: 'none', onUpdate: () => draw(px.k) }, 1.9)
      // 5. crops in a row on red, joined by the curved string
      .set(q('[data-pre-px]'), { opacity: 0 }, 2.7)
      .set(q('[data-pre-crops]'), { opacity: 1 }, 2.7)
      .from(crops, { y: 40, scale: 0.85, autoAlpha: 0, duration: 0.45, stagger: 0.08, ease: 'back.out(1.6)' }, 2.7)
      .to(path, { strokeDashoffset: 0, duration: 0.8, ease: 'power2.inOut' }, 2.9)
      // 6. letters pop on navy, then black to white
      .set(q('[data-pre-crops]'), { opacity: 0 }, 3.7)
      .set(pre, { backgroundColor: NAVY }, 3.7)
      .fromTo(pop, { autoAlpha: 0, scale: 0.2, y: 30 }, { autoAlpha: 1, scale: 1, y: 0, duration: 0.35, stagger: 0.045, ease: 'back.out(2.6)' }, 3.7)
      .set(pre, { backgroundColor: PAPER }, 4.25)
      .set(pop, { color: RED }, 4.25)
      // 7. the definition, and RANTAU with the kite boxed in; the box opens into the hero
      .set(q('[data-pre-pop]'), { autoAlpha: 0 }, 4.45)
      .fromTo(q('[data-pre-def]'), { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.4, ease: 'expo.out' }, 4.45)
      .fromTo(q('[data-pre-final]'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2 }, 4.45)
      .to(q('[data-pre-box] svg'), { autoAlpha: 0, duration: 0.15 }, 5.2)
      .to(q('[data-pre-box]'), { scale: 40, duration: 0.6, ease: 'power3.in' }, 5.2)
      .to([q('[data-pre-def]'), q('[data-pre-final]')], { autoAlpha: 0, duration: 0.2 }, 5.6);
  });
}
