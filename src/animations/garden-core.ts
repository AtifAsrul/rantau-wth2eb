// Pure logic for the typing garden (garden.ts), kept free of imports and DOM so scripts/check-garden.ts can run it in Node.

export type TextDiff = { at: number; removed: string; inserted: string };

/**
 * What changed between two field values: one replaced run, found by common prefix and suffix.
 * Works for keys, paste, autocorrect and phone keyboards alike, since it only looks at the value.
 */
export function diffText(prev: string, next: string): TextDiff {
  const max = Math.min(prev.length, next.length);
  let p = 0;
  while (p < max && prev[p] === next[p]) p++;
  let s = 0;
  while (s < max - p && prev[prev.length - 1 - s] === next[next.length - 1 - s]) s++;
  return { at: p, removed: prev.slice(p, prev.length - s), inserted: next.slice(p, next.length - s) };
}

export type Line = { size: number; width: number; xs: number[] };

/**
 * Lay a line out centred on 0. `edges` are prefix widths in em (edges[0] = 0, edges[n] = whole word), so kerning holds.
 * The font shrinks below `base` only when the word would be wider than `maxWidth`.
 */
export function layoutLine(edges: number[], base: number, maxWidth: number): Line {
  const total = edges[edges.length - 1] ?? 0;
  const size = total > 0 ? Math.min(base, maxWidth / total) : base;
  const width = total * size;
  const xs = edges.slice(0, -1).map(e => -width / 2 + e * size);
  return { size, width, xs };
}

/** mulberry32: a small seeded 0..1 generator, so a letter's sprig is the same every time it is typed. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
