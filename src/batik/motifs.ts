// Malaysian (East Coast) batik motifs, drawn as wax-resist line work: cream fills, dark-brown outlines.
// Shapes follow the reference sheet: floral and foliage only, no figures, wayang or parang.
// Every bloom takes `age` in ms since it started opening, so it animates and, at large ages, rests.
import { spr, eo, type Rand } from './rng.ts';
import { type Pt, fill, poly, stroke, strokeRange, dot } from './geom.ts';

export type Palette = { paper: string; cream: string; deep: string; ink: string };
/** 60/30/10 mono: paper ground, darker cream bands, dark-brown ink. */
export const PALETTE: Palette = { paper: '#F4ECDD', cream: '#E7D8BF', deep: '#D5C09C', ink: '#3A281B' };

type Ctx = CanvasRenderingContext2D;
export type Bloom = (c: Ctx, C: Palette, x: number, y: number, R: number, rot: number, age: number, ph: number, lw: number) => void;

/** Local frame: unit coordinates scaled by R and turned by a, about (x, y). */
const frame = (x: number, y: number, R: number, a: number) => {
  const ca = Math.cos(a), sa = Math.sin(a);
  return (u: number, v: number): Pt => [x + (u * ca - v * sa) * R, y + (u * sa + v * ca) * R];
};

/** Bunga raya: five broad ruffled petals, veins, and the long staminal column with its dotted tip. */
export const bungaRaya: Bloom = (c, C, x, y, R, rot, age, ph, lw) => {
  if (R < 1) return;
  for (let i = 0; i < 5; i++) {
    const s = spr((age - i * 70) / 1000, 8, 14);
    if (s <= 0.001) continue;
    const T = frame(x, y, R, rot + i * 1.2566 + (1 - Math.min(1, s)) * 0.5);
    const P: Pt[] = [T(0.1, 0)];
    for (let k = 0; k <= 12; k++) {
      const f = -0.6 + (1.2 * k) / 12, r = (0.9 + 0.08 * Math.sin(f * 11 + ph + i)) * s;
      P.push(T(Math.cos(f) * r, Math.sin(f) * r));
    }
    fill(c, P, C.paper, C.ink, lw);
    for (const f of [-0.26, 0, 0.26]) stroke(c, [T(0.2, 0), T(Math.cos(f) * 0.6 * s, Math.sin(f) * 0.6 * s)], C.ink, lw * 0.55);
  }
  // the long staminal column is what makes a hibiscus read as bunga raya
  const fr = eo((age - 480) / 520);
  if (fr > 0) {
    const T = frame(x, y, R, rot + 0.63);
    stroke(c, [T(0, 0), T(1.15 * fr, 0)], C.ink, lw * 1.1);
    if (fr > 0.85)
      for (let k = 0; k < 5; k++) {
        const q = T(1.15 + 0.1 * Math.cos(k * 1.2566), 0.1 * Math.sin(k * 1.2566));
        dot(c, q[0], q[1], Math.max(1, R * 0.045), C.ink);
      }
  }
  dot(c, x, y, Math.max(1.2, R * 0.1), C.ink);
};

/** Bunga kekwa (chrysanthemum): two rings of many thin petals round a dotted disc. */
export const kekwa: Bloom = (c, C, x, y, R, rot, age, ph, lw) => {
  if (R < 1) return;
  const rings: [number, number, number, number, number][] = [
    [17, 0.22, 0.78, 0.085, 0],
    [11, 0.16, 0.48, 0.08, 0.5],
  ];
  rings.forEach(([n, r0, len, w, off], ri) => {
    for (let i = 0; i < n; i++) {
      const s = spr((age - ri * 200 - i * 22) / 1000, 9, 15);
      if (s <= 0.001) continue;
      const T = frame(x, y, R, rot + ((i + off) / n) * Math.PI * 2 + 0.04 * Math.sin(ph + i));
      const L = len * s, m = r0 + L / 2, P: Pt[] = [];
      for (let k = 0; k < 14; k++) {
        const t = (k / 14) * Math.PI * 2;
        P.push(T(m + (Math.cos(t) * L) / 2, Math.sin(t) * w * Math.min(1, s)));
      }
      fill(c, P, C.paper, C.ink, lw * 0.8);
    }
  });
  const fr = eo((age - 350) / 400);
  if (fr > 0) {
    const T = frame(x, y, R, rot), D: Pt[] = [];
    for (let k = 0; k < 16; k++) D.push(T(Math.cos((k / 16) * 6.283) * 0.2 * fr, Math.sin((k / 16) * 6.283) * 0.2 * fr));
    fill(c, D, C.cream, C.ink, lw * 0.8);
    for (let k = 0; k < 7; k++) {
      const q = T(Math.cos(k * 0.9) * 0.11 * fr, Math.sin(k * 0.9) * 0.11 * fr);
      dot(c, q[0], q[1], Math.max(0.8, R * 0.025), C.ink);
    }
  }
};

/** Bunga labu (pumpkin flower): three notched lobes opening along `rot`, with a curling tendril. */
export const labu: Bloom = (c, C, x, y, R, rot, age, ph, lw) => {
  if (R < 1) return;
  for (let i = 0; i < 3; i++) {
    const s = spr((age - i * 90) / 1000, 8, 13);
    if (s <= 0.001) continue;
    const T = frame(x, y, R, rot + (i - 1) * 0.95);
    const P: Pt[] = [T(0.05, 0)];
    for (let k = 0; k <= 12; k++) {
      const f = -0.5 + k / 12, notch = 0.14 * Math.exp(-((f * 7) ** 2));
      const r = (0.92 - notch + 0.05 * Math.sin(f * 9 + ph)) * s;
      P.push(T(Math.cos(f) * r, Math.sin(f) * r));
    }
    fill(c, P, C.paper, C.ink, lw);
    stroke(c, [T(0.15, 0), T(0.55 * s, 0)], C.ink, lw * 0.55);
  }
  const T = frame(x, y, R, rot);
  fill(c, [T(-0.05, -0.18), T(0.18, 0), T(-0.05, 0.18), T(-0.22, 0)], C.ink);
  const fr = eo((age - 300) / 700);
  if (fr > 0) {
    const side = ph > Math.PI ? 1 : -1, cA = rot + Math.PI + side * 1.1;
    const cc: Pt = [x + Math.cos(cA) * R * 0.55, y + Math.sin(cA) * R * 0.55];
    const a0 = Math.atan2(y - cc[1], x - cc[0]), P: Pt[] = [];
    for (let k = 0; k <= 40; k++) {
      const u = k / 40, t = a0 + side * u * Math.PI * 2.6, rr = R * 0.55 * (1 - 0.75 * u);
      P.push([cc[0] + Math.cos(t) * rr, cc[1] + Math.sin(t) * rr]);
    }
    strokeRange(c, P, 0, fr, C.ink, lw * 0.8);
  }
};

/** Daun: a leaf with a centre vein, from its base along heading a. */
export function daun(c: Ctx, C: Palette, bx: number, by: number, a: number, L: number, bend: number, lw: number) {
  if (L < 0.5) return;
  const ca = Math.cos(a), sa = Math.sin(a), px = -sa, py = ca;
  const ax = (u: number): Pt => {
    const b = Math.sin(Math.PI * u) * bend * 0.15 * L;
    return [bx + ca * u * L + px * b, by + sa * u * L + py * b];
  };
  const hw = (u: number) => L * 0.2 * Math.sin(Math.PI * Math.pow(u, 0.8));
  const N = 12, s1: Pt[] = [], s2: Pt[] = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N, q = ax(u), w = hw(u);
    s1.push([q[0] + px * w, q[1] + py * w]);
    s2.push([q[0] - px * w, q[1] - py * w]);
  }
  const tip = ax(1), base = ax(0);
  fill(c, [base, ...s1.slice(1, N), tip, tip, ...s2.slice(1, N).reverse(), base], C.paper, C.ink, lw * 0.8);
  if (L > 6) {
    const v: Pt[] = [];
    for (let i = 0; i <= 8; i++) v.push(ax(0.08 + (0.72 * i) / 8));
    stroke(c, v, C.ink, lw * 0.5);
  }
}

/** Canting dots: the wax-pen dots that trail a stem, alternating sides every `gap` px. */
export function dotsAlong(c: Ctx, C: Palette, P: Pt[], gap: number, off: number, r: number) {
  let acc = gap / 2, side = 1;
  for (let i = 1; i < P.length; i++) {
    const dx = P[i][0] - P[i - 1][0], dy = P[i][1] - P[i - 1][1], d = Math.hypot(dx, dy);
    if (!d) continue;
    acc += d;
    if (acc < gap) continue;
    acc = 0;
    side = -side;
    dot(c, P[i][0] - (dy / d) * off * side, P[i][1] + (dx / d) * off * side, r, C.ink);
  }
}

/** Pucuk rebung (bamboo shoot): base centred on (bx, by), apex h away along dir; grows from its base. */
export function pucukRebung(c: Ctx, C: Palette, bx: number, by: number, w: number, h: number, dir: number, fr: number, lw: number) {
  if (fr <= 0) return;
  const ca = Math.cos(dir), sa = Math.sin(dir);
  const T = (u: number, v: number): Pt => [bx + ca * u * h * fr - (sa * v * w) / 2, by + sa * u * h * fr + (ca * v * w) / 2];
  poly(c, [T(0, -1), T(1, 0), T(0, 1)], C.paper, C.ink, lw);
  poly(c, [T(0.12, -0.6), T(0.76, 0), T(0.12, 0.6)], null, C.ink, lw * 0.6);
  stroke(c, [T(0.04, 0), T(0.88, 0)], C.ink, lw * 0.6);
  for (const u of [0.28, 0.46, 0.62]) {
    stroke(c, [T(u, 0), T(u - 0.12, -(1 - u) * 0.45)], C.ink, lw * 0.5);
    stroke(c, [T(u, 0), T(u - 0.12, (1 - u) * 0.45)], C.ink, lw * 0.5);
  }
  if (fr > 0.95) {
    const q = T(1.12, 0);
    dot(c, q[0], q[1], lw * 1.2, C.ink);
  }
}

/** Awan larat: one continuous cloud-scroll vine along a band, with a curl and a leaf off every crest. */
export function awanLarat(c: Ctx, C: Palette, x0: number, x1: number, cy: number, amp: number, fr: number, ph: number, lw: number) {
  if (fr <= 0) return;
  const lam = amp * 6, P: Pt[] = [];
  for (let x = x0; x <= x1; x += 3) P.push([x, cy + amp * Math.sin(((x - x0) / lam) * 2 * Math.PI + ph)]);
  strokeRange(c, P, 0, fr, C.ink, lw);
  const xe = x0 + (x1 - x0) * fr;
  for (let k = 0; ; k++) {
    const xc = x0 + (lam * (Math.PI / 2 + k * Math.PI - ph)) / (2 * Math.PI);
    if (xc > xe) break;
    if (xc < x0 + amp) continue;
    const s = k % 2 === 0 ? 1 : -1, g = eo((xe - xc) / (lam * 0.5)), base: Pt = [xc, cy + s * amp];
    const cc: Pt = [xc + amp * 0.5, cy + s * amp * 0.3], r0 = Math.hypot(base[0] - cc[0], base[1] - cc[1]);
    const a0 = Math.atan2(base[1] - cc[1], base[0] - cc[0]), S: Pt[] = [];
    for (let i = 0; i <= 24; i++) {
      const u = i / 24, t = a0 - s * u * Math.PI * 1.6, rr = r0 * (1 - 0.7 * u);
      S.push([cc[0] + Math.cos(t) * rr, cc[1] + Math.sin(t) * rr]);
    }
    strokeRange(c, S, 0, g, C.ink, lw * 0.8);
    daun(c, C, base[0], base[1], Math.PI - s * 0.6, amp * 1.1 * g, 0.5, lw);
  }
}

/** Retak: the fine crackle where brittle wax split and dye crept in. Drawn once, onto the ground. */
export function retak(c: Ctx, C: Palette, W: number, H: number, r: Rand, count: number) {
  c.save();
  c.globalAlpha = 0.09;
  c.strokeStyle = C.ink;
  c.lineWidth = 0.7;
  c.lineCap = 'round';
  for (let k = 0; k < count; k++) {
    let x = r() * W, y = r() * H, a = r() * Math.PI * 2;
    c.beginPath();
    c.moveTo(x, y);
    for (let s = 0, n = 6 + Math.floor(r() * 18); s < n; s++) {
      a += (r() - 0.5) * 0.9;
      const d = 3 + r() * 7;
      x += Math.cos(a) * d;
      y += Math.sin(a) * d;
      c.lineTo(x, y);
    }
    c.stroke();
  }
  c.restore();
}

/** A small italic name tag with a leader line, kept inside the canvas width W. */
export function label(c: Ctx, C: Palette, text: string, x: number, y: number, alpha: number, W: number) {
  if (alpha <= 0) return;
  c.save();
  c.globalAlpha = Math.min(1, alpha);
  c.font = 'italic 12px Newsreader, Georgia, serif';
  c.textBaseline = 'middle';
  const tw = c.measureText(text).width, flip = x + 14 + tw > W - 6, dx = flip ? -1 : 1;
  const tx = flip ? x - 12 - tw : x + 12;
  stroke(c, [[x, y], [x + 9 * dx, y - 9]], C.ink, 0.8);
  c.textAlign = 'left';
  c.lineWidth = 4;
  c.strokeStyle = C.paper;
  c.lineJoin = 'round';
  c.strokeText(text, tx, y - 10);
  c.fillStyle = C.ink;
  c.fillText(text, tx, y - 10);
  c.restore();
}
