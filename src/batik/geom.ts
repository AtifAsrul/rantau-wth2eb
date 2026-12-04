// Paths and stroke helpers, ported from Type Garden.
import type { Rand } from './rng.ts';

export type Pt = [number, number];
/** Part of a stem drawn behind (0) or in front of (1) the letters, so stems weave over and under. */
export type Seg = { u0: number; u1: number; layer: 0 | 1 };
type Ctx = CanvasRenderingContext2D;

export function bez(a: Pt, b: Pt, c: Pt, d: Pt, n: number): Pt[] {
  const P: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    P.push([
      u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0],
      u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1],
    ]);
  }
  return P;
}

/** Point and heading at fraction u along a polyline. */
export function at(P: Pt[], u: number): [Pt, number] {
  const n = P.length, i = Math.min(n - 2, Math.max(1, Math.round(u * (n - 1))));
  return [P[i], Math.atan2(P[i + 1][1] - P[i - 1][1], P[i + 1][0] - P[i - 1][0])];
}

/** A wavy stem: heading `dir`, swaying `amp` radians over `waves` half-waves, bending by `bend`. */
export function vine(base: Pt, dir: number, len: number, amp: number, waves: number, ph: number, bend: number, n = 40): Pt[] {
  const P: Pt[] = [[base[0], base[1]]], step = len / n;
  let x = base[0], y = base[1];
  for (let i = 1; i <= n; i++) {
    const u = i / n, a = dir + bend * u + amp * Math.sin(u * Math.PI * waves + ph) * Math.min(1, u * 3);
    x += Math.cos(a) * step;
    y += Math.sin(a) * step;
    P.push([x, y]);
  }
  return P;
}

/** Ends a stem in a tightening tendril spiral (sulur). Mutates and returns P. */
export function curl(P: Pt[], sign: number, rad: number): Pt[] {
  const n = P.length, e = P[n - 1], a = Math.atan2(e[1] - P[n - 2][1], e[0] - P[n - 2][0]);
  const c: Pt = [e[0] - Math.sin(a) * sign * rad, e[1] + Math.cos(a) * sign * rad];
  const a0 = Math.atan2(e[1] - c[1], e[0] - c[0]);
  for (let i = 1; i <= 14; i++) {
    const u = i / 14, t = a0 + sign * u * Math.PI * 1.6, rr = rad * (1 - 0.5 * u);
    P.push([c[0] + Math.cos(t) * rr, c[1] + Math.sin(t) * rr]);
  }
  return P;
}

export function weave(r: Rand, startLayer: 0 | 1): Seg[] {
  const cuts: number[] = [];
  for (let i = 0, nc = 1 + Math.floor(r() * 3); i < nc; i++) cuts.push(0.15 + r() * 0.7);
  cuts.sort((a, b) => a - b);
  const segs: Seg[] = [];
  let u0 = 0, layer = startLayer;
  for (const c of cuts) {
    if (c <= u0) continue;
    segs.push({ u0, u1: c, layer });
    u0 = r() < 0.3 ? Math.min(0.98, c + 0.02 + r() * 0.03) : c; // a small gap reads as the stem dipping under
    layer = layer === 0 ? 1 : 0;
  }
  segs.push({ u0, u1: 1, layer });
  return segs;
}

export function layerAt(segs: Seg[], u: number): 0 | 1 {
  for (const s of segs) if (u >= s.u0 && u <= s.u1) return s.layer;
  return segs[segs.length - 1].layer;
}

/** Trace through the midpoints with quadratic curves, so placed points read as a brush stroke. */
export function trace(c: Ctx, p: Pt[], closed: boolean) {
  const n = p.length;
  if (n < 2) return;
  const m = (a: Pt, b: Pt) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  if (closed) {
    const s = m(p[n - 1], p[0]);
    c.moveTo(s[0], s[1]);
    for (let i = 0; i < n; i++) {
      const q = m(p[i], p[(i + 1) % n]);
      c.quadraticCurveTo(p[i][0], p[i][1], q[0], q[1]);
    }
    c.closePath();
  } else {
    c.moveTo(p[0][0], p[0][1]);
    for (let i = 1; i < n - 1; i++) {
      const q = m(p[i], p[i + 1]);
      c.quadraticCurveTo(p[i][0], p[i][1], q[0], q[1]);
    }
    c.lineTo(p[n - 1][0], p[n - 1][1]);
  }
}

/** The stretch of a polyline between fractions a and b. */
export function sub(P: Pt[], a: number, b: number): Pt[] {
  const n = P.length - 1, ia = a * n, ib = b * n;
  const lerp = (t: number): Pt => {
    const i = Math.min(n - 1, Math.floor(t)), f = t - i;
    return [P[i][0] + (P[i + 1][0] - P[i][0]) * f, P[i][1] + (P[i + 1][1] - P[i][1]) * f];
  };
  const pts = [lerp(ia)];
  for (let i = Math.floor(ia) + 1; i < ib; i++) pts.push(P[i]);
  pts.push(lerp(ib));
  return pts;
}

export function stroke(c: Ctx, p: Pt[], col: string, w: number) {
  if (p.length < 2) return;
  c.beginPath();
  trace(c, p, false);
  c.strokeStyle = col;
  c.lineWidth = w;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.stroke();
}

export const strokeRange = (c: Ctx, P: Pt[], a: number, b: number, col: string, w: number) => {
  if (b > a) stroke(c, sub(P, a, b), col, w);
};

/** Smoothed closed shape, filled, with an optional ink outline. */
export function fill(c: Ctx, p: Pt[], col: string, ink?: string, w = 1) {
  c.beginPath();
  trace(c, p, true);
  c.fillStyle = col;
  c.fill();
  if (ink) {
    c.strokeStyle = ink;
    c.lineWidth = w;
    c.lineJoin = 'round';
    c.stroke();
  }
}

/** Straight-edged polygon (for the sharp pucuk rebung triangles). */
export function poly(c: Ctx, p: Pt[], col: string | null, ink?: string, w = 1) {
  c.beginPath();
  p.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])));
  c.closePath();
  if (col) {
    c.fillStyle = col;
    c.fill();
  }
  if (ink) {
    c.strokeStyle = ink;
    c.lineWidth = w;
    c.lineJoin = 'round';
    c.stroke();
  }
}

export function dot(c: Ctx, x: number, y: number, r: number, col: string) {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = col;
  c.fill();
}
