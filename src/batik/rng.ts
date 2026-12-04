// Seeded randomness and easing, ported from Type Garden.

export type Rand = () => number;

/** mulberry32: a tiny seedable generator, so the same word always grows the same batik. */
export function rng(seed: number): Rand {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const hash = (n: number) => {
  const x = Math.sin(n) * 43758.5453;
  return x - Math.floor(x);
};

/** Damped spring from 0 to 1 (overshoots a little, like a petal snapping open). */
export const spr = (t: number, k = 7, w = 16) => (t <= 0 ? 0 : 1 - Math.exp(-t * k) * Math.cos(t * w));

/** Ease-out cubic, clamped. */
export const eo = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - (1 - t) ** 3);

/** Line boil: a per-frame wobble (dx, dy, rotation) that makes ink look hand-redrawn. */
export function jit(id: number, f: number, amp: number): [number, number, number] {
  if (!amp) return [0, 0, 0];
  return [
    (hash(id * 1.37 + f * 7.13) * 2 - 1) * amp,
    (hash(id * 2.71 + f * 3.11) * 2 - 1) * amp,
    (hash(id * 5.3 + f * 1.7) * 2 - 1) * 0.035,
  ];
}
