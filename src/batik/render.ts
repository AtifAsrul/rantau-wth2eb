// The batik garden: a sarong panel whose badan grows Malaysian batik around typed letters.
// Ported from Type Garden; roses became bunga raya, kekwa and labu, the vines kept their weave and boil.
import { rng, spr, eo, jit, type Rand } from './rng.ts';
import { vine, curl, bez, weave, layerAt, at, strokeRange, sub, type Pt, type Seg } from './geom.ts';
import {
  PALETTE, bungaRaya, kekwa, labu, daun, dotsAlong, pucukRebung, awanLarat, retak, label,
  type Palette, type Bloom,
} from './motifs.ts';
import { panel, textLayout, textDiff, type Panel } from './layout.ts';

export type BatikOptions = {
  seed?: number;
  text?: string;
  /** Draw the finished panel once, with no growth, boil or loop. */
  reduce?: boolean;
  crackle?: boolean;
  font?: string;
  palette?: Palette;
};
export type Batik = {
  setText(text: string): void;
  pause(): void;
  resume(): void;
  exportPNG(): Promise<Blob | null>;
  destroy(): void;
};

type Flower = 'bunga raya' | 'kekwa' | 'bunga labu';
type Tip = Flower | 'sulur' | 'daun';
type Stem = { t: 'stem'; id: number; pts: Pt[]; segs: Seg[]; d0: number; dur: number; w: number; dots: boolean; sulur: boolean };
type Leaf = { t: 'leaf'; id: number; x: number; y: number; a: number; L: number; bend: number; layer: 0 | 1; d0: number };
type Flw = { t: 'bloom'; id: number; kind: Flower; x: number; y: number; R: number; rot: number; ph: number; layer: 0 | 1; d0: number };
type El = Stem | Leaf | Flw;
/** A letter, or a free spray in the badan (ch '', own scale sc). Element coordinates are in units of the scale. */
type Sprig = { ch: string; id: number; birth: number; dead: number | null; els: El[]; x: number; y: number; tx: number; ty: number; w1: number; sc: number };

const MAX = 40;
// shortcut: stroke-to-size ratio is a guess, sync with docs/design/stroke.md once the font is measured
const PEN = 0.022;
const DRAW: Record<Flower, Bloom> = { 'bunga raya': bungaRaya, kekwa, 'bunga labu': labu };
const TIPS: [Tip, number][] = [['bunga raya', 0.3], ['kekwa', 0.22], ['bunga labu', 0.15], ['sulur', 0.18], ['daun', 0.15]];

function pickTip(r: Rand): Tip {
  let x = r();
  for (const [t, p] of TIPS) if ((x -= p) < 0) return t;
  return 'daun';
}

type Grow = { base?: Pt; dir?: number; pts?: Pt[]; len: number; d0: number; tip?: Tip; depth?: boolean; layer0?: 0 | 1; w: number };

function grow(r: Rand, E: El[], nid: () => number, o: Grow) {
  const tip = o.tip ?? pickTip(r);
  let P = o.pts ?? vine(o.base!, o.dir!, o.len, 0.35 + r() * 0.45, 1 + r() * 1.6, r() * 6.28, (r() - 0.5) * 1.2);
  if (tip === 'sulur') P = curl(P, r() < 0.5 ? -1 : 1, 0.05 + r() * 0.05);
  const segs = weave(r, o.layer0 ?? (r() < 0.5 ? 0 : 1)), dur = Math.max(320, o.len * 620);
  E.push({ t: 'stem', id: nid(), pts: P, segs, d0: o.d0, dur, w: o.depth ? 0.8 : 1, dots: r() < 0.55, sulur: tip === 'sulur' });
  let sd = r() < 0.5 ? -1 : 1;
  for (let i = 0, nl = Math.floor(r() * 2.6); i < nl; i++) {
    const u = 0.25 + r() * 0.6, [q, a] = at(P, u);
    sd = -sd;
    E.push({ t: 'leaf', id: nid(), x: q[0], y: q[1], a: a + sd * (0.55 + r() * 0.5), L: (0.14 + r() * 0.18) * (o.depth ? 0.8 : 1), bend: (r() - 0.5) * 1.2, layer: layerAt(segs, u), d0: o.d0 + dur * u });
  }
  const [tp, ta] = at(P, 1), td = o.d0 + dur * 0.8, tl = layerAt(segs, 1);
  if (tip === 'bunga raya' || tip === 'kekwa' || tip === 'bunga labu') {
    const R = (0.16 + r() * 0.14) * (o.depth ? 0.75 : 1); // batik-lukis scale: larger, simpler blooms
    // flowers are opaque, so any that land in the line of type go behind it and the word stays readable
    const over = o.w > 0 && tp[1] > -0.85 && tp[1] < 0.15;
    const layer = over ? 0 : r() < 0.6 ? 1 : tl;
    E.push({ t: 'bloom', id: nid(), kind: tip, x: tp[0], y: tp[1], R, rot: tip === 'bunga labu' ? ta : r() * 6.28, ph: r() * 6.28, layer, d0: td });
  } else if (tip === 'daun') {
    E.push({ t: 'leaf', id: nid(), x: tp[0], y: tp[1], a: ta + (r() - 0.5) * 0.3, L: 0.16 + r() * 0.14, bend: r() - 0.5, layer: tl, d0: td });
  }
  if (!o.depth && r() < 0.3) {
    const u = 0.35 + r() * 0.35, [q, a] = at(P, u);
    grow(r, E, nid, { base: q, dir: a + (r() < 0.5 ? -1 : 1) * (0.7 + r() * 0.4), len: o.len * (0.35 + r() * 0.2), d0: o.d0 + dur * u, depth: true, layer0: layerAt(segs, u), w: o.w });
  }
}

function genLetter(r: Rand, id: number, w: number, first: boolean, prevW: number | null): El[] {
  const E: El[] = [];
  let k = 0;
  const nid = () => id * 100 + k++, inX = () => (r() - 0.5) * w * 0.7;
  for (let i = 0, n = 1 + (r() < 0.45 ? 1 : 0); i < n; i++)
    grow(r, E, nid, { base: [inX(), -r() * 0.3], dir: -Math.PI / 2 + (r() - 0.5) * 0.9, len: 0.6 + r() * 0.5, d0: 40 + i * 130, tip: first && i === 0 ? 'bunga raya' : undefined, w });
  if (r() < 0.35) grow(r, E, nid, { base: [inX(), -0.1 - r() * 0.35], dir: Math.PI / 2 + (r() - 0.5) * 0.8, len: 0.3 + r() * 0.3, d0: 160, w });
  if (prevW != null && r() < 0.6) {
    // a vine bridging back to the previous letter
    const a: Pt = [inX(), -0.05 - r() * 0.55], b: Pt = [-(prevW + w) / 2 + (r() - 0.5) * 0.25, -0.05 - r() * 0.55];
    const bulge = (r() < 0.55 ? -1 : 1) * (0.4 + r() * 0.4), dx = b[0] - a[0];
    let P = bez(a, [a[0] + dx * 0.15, a[1] + bulge], [b[0] - dx * 0.15, b[1] + bulge * 0.9], b, 40);
    if (r() < 0.45) P = P.slice(0, Math.floor(P.length * (0.7 + r() * 0.2)));
    grow(r, E, nid, { pts: P, len: Math.abs(dx) + Math.abs(bulge), d0: 90, tip: r() < 0.5 ? 'sulur' : r() < 0.5 ? 'daun' : 'kekwa', w });
  }
  if (first) grow(r, E, nid, { base: [-w * 0.3, -0.15 - r() * 0.4], dir: Math.PI + (r() - 0.5) * 1.2, len: 0.45 + r() * 0.3, d0: 120, tip: 'sulur', w });
  return E;
}

function genSpray(r: Rand, id: number, dir: number): El[] {
  const E: El[] = [];
  let k = 0;
  const nid = () => id * 100 + k++;
  for (let i = 0, n = 2 + Math.floor(r() * 2); i < n; i++)
    grow(r, E, nid, { base: [0, 0], dir: dir + (i - (n - 1) / 2) * 0.8 + (r() - 0.5) * 0.4, len: 0.7 + r() * 0.5, d0: i * 120, w: 0 });
  return E;
}

export function createBatik(canvas: HTMLCanvasElement, opts: BatikOptions = {}): Batik {
  const C = opts.palette ?? PALETTE, seed = opts.seed ?? 1, reduce = !!opts.reduce;
  const font = opts.font ?? '"Caveat Brush", Newsreader, Georgia, serif';
  const ctx = canvas.getContext('2d')!;
  const bg = document.createElement('canvas'), bgc = bg.getContext('2d')!;
  const widths = new Map<string, number>();
  let W = 0, H = 0, dpr = 1, S = 40, P: Panel;
  let letters: Sprig[] = [], sprays: Sprig[] = [];
  let uid = 1, t0 = 0, started = false, pending = opts.text ?? '';
  let raf = 0, visible = true, paused = false, busyUntil = 0, last = 0, gone = false;
  // reduced motion: everything was born long ago, so every growth reads as finished
  const born = () => (reduce ? -1e9 : performance.now());

  canvas.setAttribute('role', 'img');

  const mw = (ch: string) => {
    let w = widths.get(ch);
    if (w == null) {
      ctx.font = `100px ${font}`;
      w = (ctx.measureText(ch).width / 100) * (ch === ' ' ? 1.2 : 1);
      widths.set(ch, w);
    }
    return w;
  };
  const live = () => letters.filter((l) => l.dead == null);

  function relayout(snap: boolean) {
    if (!W) return;
    const A = live(), lay = textLayout(A.map((l) => l.ch), A.map((l) => mw(l.ch)), P.badan);
    S = lay.S;
    A.forEach((l, i) => {
      l.tx = lay.pos[i].tx;
      l.ty = lay.pos[i].ty;
      if (snap || Number.isNaN(l.x)) {
        l.x = l.tx;
        l.y = l.ty;
      }
    });
  }

  function paintGround() {
    bgc.setTransform(dpr, 0, 0, dpr, 0, 0);
    bgc.fillStyle = C.paper;
    bgc.fillRect(0, 0, W, H);
    for (const b of [P.tepiTop, P.tepiBot, P.kepala]) {
      const across = b === P.kepala && P.vertical;
      const g = bgc.createLinearGradient(b.x, b.y, b.x + (across ? b.w : 0), b.y + (across ? 0 : b.h));
      g.addColorStop(0, C.cream);
      g.addColorStop(0.5, C.deep);
      g.addColorStop(1, C.cream);
      bgc.fillStyle = g;
      bgc.fillRect(b.x, b.y, b.w, b.h);
    }
    if (opts.crackle !== false) retak(bgc, C, W, H, rng(seed), Math.round((W * H) / 2500));
  }

  function placeSprays() {
    const B = P.badan, r = rng(seed * 7 + 3), sc = Math.min(B.h * 0.2, 72);
    const n = Math.max(2, Math.min(7, Math.round((B.w * B.h) / 55000)));
    sprays = [];
    for (let i = 0; i < n; i++) {
      const top = i % 2 === 0, x = B.x + B.w * ((i + 0.5) / n) + (r() - 0.5) * B.w * 0.08, id = 9000 + i;
      // sprays hang from the top band and rise from the bottom one, leaving the middle to the word
      const y = top ? B.y + 4 : B.y + B.h - 4;
      sprays.push({ ch: '', id, birth: t0 + 400 + i * 160, dead: null, els: genSpray(r, id, top ? Math.PI / 2 : -Math.PI / 2), x, y, tx: x, ty: y, w1: 0, sc });
    }
  }

  function resize() {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = r.width;
    H = r.height;
    canvas.width = bg.width = Math.round(W * dpr);
    canvas.height = bg.height = Math.round(H * dpr);
    P = panel(W, H);
    paintGround();
    placeSprays();
    relayout(true);
    draw(performance.now());
  }

  type Labels = Map<string, [number, number, number]>;
  let tbox = [0, 0, 0, 0]; // the word's box this frame: no label may sit on it
  const note = (L: Labels, name: string, p: Pt, a: number) => {
    if (a <= 0 || L.has(name)) return;
    const [x0, y0, x1, y1] = tbox, lx0 = p[0] - 90, lx1 = p[0] + 100, ly0 = p[1] - 20, ly1 = p[1] + 2;
    if (lx1 > x0 && lx0 < x1 && ly1 > y0 && ly0 < y1) return;
    for (const [x, y] of L.values()) if (Math.abs(x - p[0]) < 110 && Math.abs(y - p[1]) < 20) return; // labels never stack
    L.set(name, [p[0], p[1], a]);
  };

  function drawPanel(t: number, L: Labels) {
    const lw = Math.max(1, Math.min(W, H) * 0.006);
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = lw;
    ctx.strokeRect(lw, lw, W - 2 * lw, H - 2 * lw);
    const rule = (x0: number, y0: number, x1: number, y1: number) => {
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    };
    // tepi: awan larat along both borders, each closed off by a double rule
    for (const b of [P.tepiTop, P.tepiBot]) {
      const y = b === P.tepiTop ? b.y + b.h : b.y, d = b === P.tepiTop ? -3 * lw : 3 * lw;
      rule(0, y, W, y);
      rule(0, y + d, W, y + d);
      const amp = b.h * 0.2, x0 = b.x + b.h * 0.4;
      awanLarat(ctx, C, x0, b.x + b.w - b.h * 0.4, b.y + b.h / 2, amp, eo((t - 100) / 1800), seed % 6, lw * 1.1);
      if (b === P.tepiTop) note(L, 'awan larat', [x0 + amp * 3, b.y + b.h / 2 + amp], eo((t - 900) / 500));
    }
    // kepala: two facing rows of pucuk rebung, a stem of bunga raya and kekwa between them
    const K = P.kepala, v = P.vertical, sd = v ? K.w : K.h, long = v ? K.h : K.w;
    ctx.lineWidth = lw;
    if (v) {
      rule(K.x + K.w, K.y, K.x + K.w, K.y + K.h);
      rule(K.x + K.w + 3 * lw, K.y, K.x + K.w + 3 * lw, K.y + K.h);
    } else {
      rule(K.x, K.y + K.h, K.x + K.w, K.y + K.h);
      rule(K.x, K.y + K.h + 3 * lw, K.x + K.w, K.y + K.h + 3 * lw);
    }
    const th = sd * 0.3, n = Math.max(2, Math.floor(long / (sd * 0.24))), step = long / n;
    for (let i = 0; i < n; i++) {
      const fr = eo((t - 200 - i * 60) / 500), m = (i + 0.5) * step;
      if (v) {
        pucukRebung(ctx, C, K.x, K.y + m, step * 0.92, th, 0, fr, lw);
        pucukRebung(ctx, C, K.x + K.w, K.y + m, step * 0.92, th, Math.PI, fr, lw);
      } else {
        pucukRebung(ctx, C, K.x + m, K.y, step * 0.92, th, Math.PI / 2, fr, lw);
        pucukRebung(ctx, C, K.x + m, K.y + K.h, step * 0.92, th, -Math.PI / 2, fr, lw);
      }
    }
    note(L, 'pucuk rebung', v ? [K.x + th, K.y + step / 2] : [K.x + step / 2, K.y + th], eo((t - 700) / 500));
    const m = Math.max(1, Math.floor(long / (sd * 0.55))), sp = long / m, R = sd * 0.15, stem: Pt[] = [];
    for (let k = 0; k <= 60; k++) {
      const q = (k / 60) * long, off = Math.sin((q / sp) * Math.PI * 2) * sd * 0.05;
      stem.push(v ? [K.x + K.w / 2 + off, K.y + q] : [K.x + q, K.y + K.h / 2 + off]);
    }
    strokeRange(ctx, stem, 0, eo((t - 400) / 1400), C.ink, lw);
    for (let i = 0; i < m; i++) {
      const q = (i + 0.5) * sp, x = v ? K.x + K.w / 2 : K.x + q, y = v ? K.y + q : K.y + K.h / 2;
      (i % 2 ? kekwa : bungaRaya)(ctx, C, x, y, R, i * 0.7 + seed, t - 600 - i * 180, i * 1.3, lw);
    }
  }

  // stems sway for a moment after they sprout (Type Garden's recoil), tip more than base
  function wp(l: Sprig, x: number, y: number, sc: number, age: number, j: number[]): Pt {
    let X = l.x + x * sc + j[0], Y = l.y + y * sc + j[1];
    const t = age / 1000;
    if (!reduce && t > 0 && t < 2.5) {
      const hh = Math.max(0, Math.abs(y)), d = Math.exp(-t * 3.2), s = l.id % 2 ? 1 : -1;
      X += sc * 0.07 * hh * d * Math.sin(t * 11) * s;
      Y += sc * 0.035 * hh * d * Math.sin(t * 11 + 1.2);
    }
    return [X, Y];
  }

  function drawSprig(l: Sprig, now: number, layer: 0 | 1, f: number, L: Labels) {
    const sc = l.sc || S, age = now - l.birth, kk = l.dead == null ? 1 : 1 - eo((now - l.dead) / 260);
    const amp = reduce ? 0 : Math.max(0.6, sc * 0.008), lw = Math.max(0.9, sc * PEN);
    for (const e of l.els) {
      const j = jit(e.id, f, amp);
      if (e.t === 'stem') {
        const fr = eo((age - e.d0) / e.dur) * kk;
        if (fr <= 0) continue;
        const Pp = e.pts.map((p) => wp(l, p[0], p[1], sc, age, j));
        for (const sg of e.segs) if (sg.layer === layer) strokeRange(ctx, Pp, sg.u0, Math.min(sg.u1, fr), C.ink, lw * e.w);
        if (layer === 0 && e.dots) dotsAlong(ctx, C, sub(Pp, 0, fr), sc * 0.1, sc * 0.05, Math.max(0.8, sc * 0.012));
        if (layer === 1 && e.sulur && fr > 0.98) note(L, 'sulur kacang', Pp[Pp.length - 1], eo((age - e.d0 - e.dur) / 500));
      } else if (e.layer === layer) {
        const p = wp(l, e.x, e.y, sc, age, j);
        if (e.t === 'leaf') {
          const s = spr((age - e.d0) / 1000, 7, 15) * kk;
          if (s > 0) daun(ctx, C, p[0], p[1], e.a + j[2], e.L * sc * s, e.bend, lw);
        } else {
          const a = age - e.d0, R = e.R * sc * kk;
          if (a < 0 || kk <= 0.001) continue;
          DRAW[e.kind](ctx, C, p[0], p[1], R, e.rot + j[2], a, e.ph, lw);
          note(L, e.kind, [p[0] + R * 0.8, p[1] - R * 0.8], eo((a - 500) / 500));
        }
      }
    }
  }

  /** Paints one frame; `ahead` ms pushes every growth forward (for a finished PNG). Returns true while letters glide. */
  function draw(now: number, ahead = 0): boolean {
    if (!W) return false;
    const dt = Math.max(0, Math.min(64, now - (last || now)));
    if (!ahead) last = now;
    const tt = now + ahead;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(bg, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!started) return false;
    const L: Labels = new Map();
    drawPanel(tt - t0, L);
    letters = letters.filter((l) => l.dead == null || tt - l.dead < 300);
    const k = reduce || ahead ? 1 : 1 - Math.exp(-dt / 80);
    let moving = false;
    for (const l of letters) {
      if (l.dead != null) continue;
      l.x += (l.tx - l.x) * k;
      l.y += (l.ty - l.y) * k;
      if (Math.abs(l.tx - l.x) > 0.3 || Math.abs(l.ty - l.y) > 0.3) moving = true;
    }
    tbox = [Infinity, Infinity, -Infinity, -Infinity];
    for (const l of letters)
      if (l.dead == null && l.ch !== ' ')
        tbox = [Math.min(tbox[0], l.x - l.w1 * S * 0.5), Math.min(tbox[1], l.y - S * 0.8), Math.max(tbox[2], l.x + l.w1 * S * 0.5), Math.max(tbox[3], l.y + S * 0.25)];
    const all = [...sprays, ...letters], f = reduce ? 0 : Math.floor(now / 120);
    for (const l of all) drawSprig(l, tt, 0, f, L);
    ctx.font = `${S}px ${font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = C.ink;
    for (const l of letters) {
      if (l.ch === ' ') continue;
      ctx.globalAlpha = l.dead == null ? 1 : 1 - eo((tt - l.dead) / 260);
      ctx.fillText(l.ch, l.x, l.y);
    }
    ctx.globalAlpha = 1;
    for (const l of all) drawSprig(l, tt, 1, f, L);
    for (const [name, [x, y, a]] of L) label(ctx, C, name, x, y, a, W);
    return moving;
  }

  function frame() {
    raf = 0;
    const now = performance.now(), moving = draw(now);
    if (!paused && visible && (moving || now < busyUntil)) raf = requestAnimationFrame(frame);
  }
  const wake = () => {
    if (!raf && !paused && visible && !reduce) raf = requestAnimationFrame(frame);
  };
  const stop = () => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  };

  function start() {
    if (started || gone) return;
    started = true;
    t0 = born();
    busyUntil = performance.now() + 3400;
    if (W) placeSprays();
    setText(pending);
  }

  function setText(text: string) {
    const next = [...text].slice(0, MAX);
    if (!started) {
      pending = next.join('');
      return;
    }
    const A = live(), { p, add } = textDiff(A.map((l) => l.ch), next), now = performance.now();
    for (const l of A.slice(p)) l.dead = now;
    if (reduce) letters = live();
    let prev = live().at(-1) ?? null;
    add.forEach((ch, k) => {
      const id = uid++, w = mw(ch), first = !prev || prev.ch === ' ';
      const r = rng((seed * 1000003) ^ Math.imul(p + k + 1, 2654435761) ^ (ch.codePointAt(0) ?? 0));
      const els = ch === ' ' ? [] : genLetter(r, id, w, first, first ? null : prev!.w1);
      letters.push({ ch, id, birth: reduce ? -1e9 : now + (add.length > 1 ? k * 70 : 0), dead: null, els, x: NaN, y: NaN, tx: 0, ty: 0, w1: w, sc: 0 });
      prev = letters[letters.length - 1];
    });
    relayout(false);
    busyUntil = Math.max(busyUntil, now + 2600 + add.length * 70);
    const word = next.join('').trim();
    canvas.setAttribute('aria-label', `Batik panel${word ? ` grown from “${word}”` : ''}: pucuk rebung on the kepala, awan larat along the borders, and bunga raya, kekwa, bunga labu and sulur kacang across the body.`);
    if (reduce) draw(now);
    else wake();
  }

  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (!visible) return stop();
    if (!paused) start();
    wake();
  });
  io.observe(canvas);
  document.fonts?.ready.then(() => {
    if (gone) return;
    widths.clear();
    relayout(true);
    draw(performance.now());
  });

  return {
    setText,
    pause() {
      paused = true;
      stop();
    },
    resume() {
      paused = false;
      if (visible) start();
      wake();
    },
    exportPNG() {
      if (!started) start();
      draw(performance.now(), 60000);
      return new Promise((res) => canvas.toBlob(res, 'image/png'));
    },
    destroy() {
      gone = true;
      stop();
      ro.disconnect();
      io.disconnect();
    },
  };
}
