// Small Malaysian flowers in the one pen, drawn bottom-up so they can grow on scroll (see Flower.astro).
// Every path has pathLength 1 and an order --o: stem first, then leaves, petals, and the detail that names the flower.
export type Kind = 'raya' | 'melur' | 'orkid' | 'kantan' | 'kemboja' | 'teratai';

const P = (d: string, o: number, t = '') => `<path pathLength="1" style="--o:${o}"${t ? ` transform="${t}"` : ''} d="${d}"/>`;
// a petal from the centre out to its tip, len long and w wide, turned by a degrees about (x, y); k skews it (frangipani)
const petal = (x: number, y: number, a: number, len: number, w: number, o: number, k = 0) =>
  P(`M0 0C${len * 0.3} ${-w - k} ${len * 0.9} ${-w * 0.9 - k} ${len} 0C${len * 0.85} ${w * 0.6} ${len * 0.3} ${w - k} 0 0`, o, `translate(${x} ${y}) rotate(${a})`);
const ring = (x: number, y: number, n: number, len: number, w: number, o: number, a0 = -90, spread = 360, k = 0) =>
  Array.from({ length: n }, (_, i) => petal(x, y, a0 + (spread === 360 ? (i * 360) / n : (i * spread) / (n - 1) - spread / 2), len, w, o, k)).join('');
const leaf = (x: number, y: number, a: number, len: number, o: number) => petal(x, y, a, len, len * 0.32, o);

export const flowers: Record<Kind, string> = {
  // bunga raya, the national flower: five broad petals and the long staminal column that names it
  raya:
    P('M50 138C46 112 56 92 52 56', 0) + leaf(50, 104, -150, 26, 1) + leaf(52, 86, -30, 22, 1) +
    ring(52, 46, 5, 28, 15, 2, -70) + P('M52 46c8-6 16-14 24-24', 3) + P('M74 20l4 1M77 24l4-1M73 25l1 4', 4),
  // melur, jasmine: a spray of small star flowers and buds
  melur:
    P('M50 138C50 110 48 90 50 60M50 92C40 80 30 72 26 58M50 84c10-10 20-16 26-30', 0) + leaf(50, 118, -155, 20, 1) + leaf(50, 108, -25, 18, 1) +
    ring(50, 50, 6, 11, 4, 2) + ring(24, 50, 6, 9, 3.5, 3) + ring(78, 48, 6, 9, 3.5, 3) + P('M50 60v-4M26 58l-1-3', 4) + P('M42 70c-4-4-4-10 0-12 4 2 4 8 0 12z', 4),
  // orkid: an arching spray, three sepals, two petals and the cupped lip
  orkid:
    P('M44 138C40 100 46 70 70 52', 0) + leaf(44, 130, -160, 30, 1) + leaf(44, 128, -20, 26, 1) +
    ring(66, 48, 3, 20, 6, 2, -90, 360) + petal(66, 48, -20, 17, 9, 3) + petal(66, 48, -160, 17, 9, 3) + P('M60 52c0 10 12 10 12 0', 4) +
    P('M70 52c6 4 10 10 12 18', 0) + P('M80 70c-3 3-1 7 2 7s5-4 2-7', 4),
  // bunga kantan, torch ginger: a tall stalk and a cone of waxy bracts
  kantan:
    P('M50 138C49 110 51 80 50 54', 0) + leaf(50, 122, -165, 30, 1) +
    ring(50, 44, 7, 22, 7, 2, -90, 200) + ring(50, 38, 5, 14, 5, 3, -90, 140) + P('M44 34c2-10 10-10 12 0-2 6-10 6-12 0z', 4),
  // bunga kemboja, frangipani: a thick branch, long leaves, five twisted petals in a pinwheel
  kemboja:
    P('M48 138c0-20 4-40 2-62', 0) + P('M47 138c0-20 4-40 2-62', 0) + leaf(50, 100, -168, 32, 1) + leaf(50, 94, -14, 30, 1) +
    ring(50, 52, 5, 22, 10, 2, -90, 360, 5) + P('M47 52a3 3 0 1 0 6 0 3 3 0 1 0-6 0', 3),
  // teratai, lotus: a cup of pointed petals on still water, one pad
  teratai:
    P('M8 128c14-4 28 4 42 0s28-4 42 0M20 136c10-2 20 2 30 0s20-2 30 0', 0) + P('M50 126V92', 0) +
    P('M60 128c6-6 22-6 28 0-6 4-22 4-28 0z', 1) +
    ring(50, 92, 5, 34, 9, 2, -90, 120) + ring(50, 92, 2, 24, 8, 3, -90, 50),
};
