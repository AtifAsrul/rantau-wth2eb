// How one section hands over to the next. After a reel of page transitions that don't feel generated (kopp: bending
// pages, a blue scribble, a clip from a small box, a dark sweep, a colour stack, a diagonal clip with a blurred
// title, a logo cover), each section declares its entrance in markup with data-seam, all scrubbed by the scroll:
//   bend      — it comes up from below bent back like a page, flattening as it lands (Hero → About)
//   box       — it opens out of a small rounded box in the middle of the screen (About → History)
//   scribble  — a huge navy pen scribble covers the screen and is rubbed out again, uncovering it (→ Vision)
//   stack     — it slides up over the last one like a fresh sheet; the old sheet shrinks and sinks (→ Committee, Join)
//   diagonal  — a diagonal edge wipes it on while its title comes into focus (→ Festival)
//   sweep     — a navy panel sweeps across; the last section dims under it in steps (→ Highlights)
//   cover     — a navy cover rises with the kite on it, the kite draws itself, the cover lifts away (→ Programme)
//   kite      — it opens out of a diamond, the logo's kite, growing from the middle of the screen with a red edge (→ Footer)
// Only transforms, clips and opacity, never layout, so nothing shifts. Everything ends with its styles cleared.
// Reduced motion: main.ts never calls this.
import { gsap, ScrollTrigger } from './scroll';

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const io = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const steps = (t: number, n: number) => Math.round(t * n) / n;

/** run fn(progress) as the section's top travels from `start` to `end` (and once, on every refresh) */
function scrub(sec: HTMLElement, start: string, end: string | (() => string), fn: (p: number) => void) {
  ScrollTrigger.create({ trigger: sec, start, end, onUpdate: st => fn(st.progress), onRefresh: st => fn(st.progress) });
}
/** a transform on a section isolates it, and its doodles would multiply onto nothing (white boxes): while it
 *  moves, the section itself multiplies onto the paper instead (ink on paper barely changes) */
const blend = (el: HTMLElement, on: boolean) => { el.style.mixBlendMode = on ? 'multiply' : ''; };

/** one fixed layer over the page that the cover-type seams draw on */
function layer(cls: string, html = '') {
  const el = document.createElement('div');
  el.className = `seam-fx ${cls}`;
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = html;
  document.body.append(el);
  return el;
}

const KITE = `<svg viewBox="0 0 240 240" class="seam-kite"><path d="M120 12L204 70L120 168L36 70Z" pathLength="1"/><path d="M120 12V168M36 70C78 58 162 58 204 70" pathLength="1"/><path d="M120 166C118 196 150 196 152 216C153 228 140 232 128 230" pathLength="1"/></svg>`;

export function initSeams() {
  document.querySelectorAll<HTMLElement>('[data-seam]').forEach(sec => {
    const kind = sec.dataset.seam;
    const prev = sec.previousElementSibling as HTMLElement | null;

    if (kind === 'bend') {
      const kids = [...sec.querySelectorAll<HTMLElement>(':scope > .wrap > *, :scope > .wrap')].slice(0, 6);
      scrub(sec, 'top bottom', 'top 25%', p => {
        const t = io(p);
        sec.style.transformOrigin = '50% 0%';
        sec.style.transform = p < 1 ? `perspective(1400px) translateY(${(1 - t) * 90}px) rotateX(${(1 - t) * 16}deg) skewY(${(1 - t) * 2}deg)` : '';
        blend(sec, p < 1);
        // the first blocks follow a beat behind, so the page reads as one sheet with things riding on it
        kids.forEach((k, i) => { const q = io(span(p, 0.1 + i * 0.08, 0.7 + i * 0.05)); k.style.translate = q < 1 ? `0 ${(1 - q) * 40}px` : ''; });
      });
    }

    if (kind === 'box') {
      scrub(sec, 'top bottom', 'top 15%', p => {
        const t = io(p), x = (1 - t) * 28, y = (1 - t) * 22, r = (1 - t) * 2.5;
        sec.style.clipPath = p < 1 ? `inset(${y}% ${x}% 0% ${x}% round ${r}rem)` : '';
      });
    }

    if (kind === 'scribble') {
      // a zigzag of one huge pen stroke across the whole screen: drawn on, then rubbed out from where it began
      const fx = layer('seam-scribble', `<svg viewBox="0 0 100 100" preserveAspectRatio="none"><path pathLength="1" d="M-12 4C30 0 70 10 112 6C70 22 30 14 -12 26C30 40 70 30 112 44C70 58 30 50 -12 64C30 76 70 70 112 82C70 96 30 90 -12 104"/></svg>`);
      const path = fx.querySelector('path')!;
      scrub(sec, 'top 92%', 'top 8%', p => {
        const a = span(p, 0, 0.5), b = span(p, 0.5, 1);
        fx.style.visibility = p > 0 && p < 1 ? 'visible' : 'hidden';
        path.style.strokeDasharray = b > 0 ? `0 ${b} ${1 - b} 2` : `${a} 2`;
      });
    }

    if (kind === 'stack' && prev) {
      sec.classList.add('seam-sheet');
      const tilt = sec.id === 'join' ? -1.5 : 0;
      scrub(sec, 'top bottom', 'top 10%', p => {
        const t = io(p);
        prev.style.transformOrigin = '50% 100%';
        prev.style.transform = p > 0 ? `translateY(${t * 6}%) scale(${1 - t * 0.08})` : '';
        prev.style.opacity = p > 0 ? String(1 - t * 0.5) : '';
        blend(prev, p > 0);
        sec.style.transform = tilt && p < 1 ? `rotate(${(1 - t) * tilt}deg)` : '';
      });
    }

    if (kind === 'diagonal') {
      const title = sec.querySelector<HTMLElement>('h2');
      scrub(sec, 'top bottom', 'top 20%', p => {
        // the wiping edge runs across the screen (not the tall section): from the bottom left to the top right, the
        // bottom of the screen leading its top by 40% of the width
        const t = io(p), w = innerWidth, bot = (t * 1.4) * w, top = bot - 0.4 * w;
        const r = sec.getBoundingClientRect(), y0 = -r.top, y1 = innerHeight - r.top;
        sec.style.clipPath = p < 1 ? `polygon(0 0, ${top.toFixed(0)}px 0, ${top.toFixed(0)}px ${y0.toFixed(0)}px, ${bot.toFixed(0)}px ${y1.toFixed(0)}px, ${bot.toFixed(0)}px 100%, 0 100%)` : '';
        if (title) title.style.filter = p < 1 ? `blur(${((1 - span(p, 0.3, 1)) * 14).toFixed(1)}px)` : '';
      });
    }

    if (kind === 'sweep' && prev) {
      const fx = layer('seam-sweep');
      // only the last section dims: the arriving one stays at full strength (its 3D tin can't be dimmed with it)
      scrub(sec, 'top bottom', 'top 20%', p => {
        fx.style.visibility = p > 0 && p < 1 ? 'visible' : 'hidden';
        fx.style.transform = `translateX(${(-110 + io(p) * 220).toFixed(2)}%)`;
        // the dimming goes in steps, like a lamp turned down notch by notch (no soft gradient anywhere)
        prev.style.opacity = p > 0 ? String(1 - steps(span(p, 0, 0.6), 5) * 0.75) : '';
      });
    }

    if (kind === 'cover') {
      const fx = layer('seam-cover', KITE);
      const lines = [...fx.querySelectorAll<SVGPathElement>('path')];
      scrub(sec, 'top 85%', 'top 5%', p => {
        // up from the bottom (0–.35), the kite draws itself (.2–.6), up and away (.65–1)
        const up = io(span(p, 0, 0.35)), off = io(span(p, 0.65, 1)), d = span(p, 0.2, 0.6);
        fx.style.visibility = p > 0 && p < 1 ? 'visible' : 'hidden';
        fx.style.transform = `translateY(${((1 - up) * 100 - off * 100).toFixed(2)}%)`;
        lines.forEach(l => { l.style.strokeDasharray = `${d.toFixed(3)} 2`; }); // pathLength=1
        fx.style.setProperty('--swing', `${(Math.sin(p * 18) * 8 * (1 - off)).toFixed(1)}deg`);
      });
    }

    if (kind === 'kite') {
      // the window is a diamond centred on the screen (not on the tall section), its edge drawn in red as it grows
      const fx = layer('seam-kitewin', '<svg><path/></svg>');
      const edge = fx.querySelector('path')!;
      // it ends at the page's end, which comes before 'top 15%' when the footer is shorter than the screen
      scrub(sec, 'top bottom', () => `top ${Math.max(15, 100 - (sec.offsetHeight / innerHeight) * 100 + 2).toFixed(0)}%`, p => {
        const r = sec.getBoundingClientRect(), cx = innerWidth / 2, cy = innerHeight / 2 - r.top;
        const k = io(p) * Math.max(innerWidth, innerHeight) * 1.25;
        const pts = [[cx, cy - k], [cx + k, cy], [cx, cy + k], [cx - k, cy]];
        sec.style.clipPath = p < 1 ? `polygon(${pts.map(([x, y]) => `${x.toFixed(0)}px ${y.toFixed(0)}px`).join(',')})` : '';
        fx.style.visibility = p > 0 && p < 1 ? 'visible' : 'hidden';
        edge.setAttribute('d', `M${pts.map(([x, y]) => `${x.toFixed(0)} ${(y + r.top).toFixed(0)}`).join('L')}Z`);
      });
    }

    // the songket band, where a section has one, is woven in tile by tile (40px tiles), like a shuttle passing
    const band = sec.querySelector<HTMLElement>('[data-songket]');
    if (band) gsap.fromTo(band, { clipPath: 'inset(0 100% 0 0)' }, {
      clipPath: 'inset(0 0% 0 0)', duration: 1.1, ease: `steps(${Math.max(8, Math.ceil(band.offsetWidth / 40))})`,
      scrollTrigger: { trigger: band, start: 'top 92%', once: true },
    });

    // every seam ends the same way: the section's first block rises out of a mask
    const first = sec.querySelector<HTMLElement>('[data-seam-in]');
    if (first) gsap.from(first.children, {
      yPercent: 40, autoAlpha: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08,
      scrollTrigger: { trigger: first, start: 'top 85%', once: true },
    });
  });
}
