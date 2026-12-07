// Shoes at the door: in a Malaysian home you can tell who is in by the shoes left outside. We don't know what the
// committee look like, so each member is the pair they would leave on the step, picked from their bio.
// One pen (line-bible.md). Side views stand on y=0 with the heel at x=0 and the toe to the right.
import { svg } from './faces';

const line = (w = 2.6) => `fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;
const paper = (w = 2.6) => `fill="var(--paper)" stroke="currentColor" stroke-width="${w}" stroke-linejoin="round"`;
const solid = 'fill="currentColor"';

// one shoe, side view
const S = {
  boot: `<path ${solid} d="M1 0h66v7H1z"/><path ${paper()} d="M4 0V-40q0-5 5-5h18q4 0 4 5v18q18 2 29 10 6 4 6 10v2z"/><path ${line(2)} d="M31-38l-7 4 7 4-7 4 7 4M46-17q11 4 15 14"/>`,
  flat: `<path ${paper()} d="M2 0Q0-10 9-12q11 3 22 0 20-3 30 5 5 4 1 7z"/><path ${line(2)} d="M24-12q-8-5-4 2M24-12q8-5 4 2"/>`,
  kid: `<path ${solid} d="M1 0h40v5H1z"/><path ${paper()} d="M3 0Q1-14 9-17q6-1 9 4 10-2 18 4 6 4 6 9z"/><path ${line(2)} d="M15-11h8M17-7h8"/>`,
  heel: `<path ${paper()} d="M6-20q4-7 12-3 16 8 32 14 12 4 13 7 0 3-5 3H26Q18-8 10-10z"/><path ${solid} d="M5-19l5 7-1 13H5z"/>`,
  capal: `<path ${paper(3)} d="M3 0Q0-6 7-7h50q8 0 8 4 0 4-6 4H7z"/><path ${solid} d="M17-7Q30-27 47-7h-7Q30-18 24-7z"/>`,
  winter: `<path ${solid} d="M1 0h64v6H1z"/><path ${paper()} d="M6 0V-33h25v15q20 2 30 10 5 4 3 8z"/><path ${paper()} d="M3-32q2-8 6-2 3-8 7-2 3-8 7-2 3-8 7-2 3-7 5 1l-1 6H4z"/>`,
  clog: `<path ${paper()} d="M4 0Q1-15 14-17q8-6 26-6 22 2 24 17 0 6-6 6z"/><path ${line(2)} d="M7-11q-8-9 3-15"/><circle ${solid} cx="31" cy="-17" r="2.2"/><circle ${solid} cx="41" cy="-18" r="2.2"/><circle ${solid} cx="51" cy="-15" r="2.2"/>`,
  trainer: `<path ${paper()} d="M2 0Q0-17 10-21q8-2 14 4 13-1 25 5 14 5 15 10v2z"/><path ${line(2)} d="M2-5h62M26-16l6-3M30-13l6-3M34-10l6-3M12-11q13-1 22-7"/>`,
} as const;

// one selipar jepun from above: the sole like a footprint and the Y of its strap
const selipar = (x: number, y: number, a: number) => `<g transform="translate(${x} ${y}) rotate(${a})"><path ${paper()} d="M0-30C9-31 12-20 11-8 10 6 12 22 6 28-1 33-9 28-10 18-11 6-11-3-12-12-12-24-8-30 0-30z"/><path ${line(3.4)} d="M-1-20Q-11-12-11 0M-1-20Q9-12 11 0"/><circle ${solid} cx="-1" cy="-20" r="2.6"/></g>`;

// a pair: the far shoe a little up and along, the near one in front of it
const pair = (s: string, x: number, far = 14) => `<g transform="translate(${x + far} -5)">${s}</g><g transform="translate(${x} 0)">${s}</g>`;

// the step they are left on, and a scene: the pairs (drawn from x=0, `w` units wide) scaled up and centred on it
const W = 260, K = 1.4;
const step = `<path ${line(2)} d="M6 94q62-3 124 0t124 0"/>`;
const scene = (inner: string, w: number) => svg(`<g transform="translate(${(W - w * K) / 2} 92) scale(${K})">${inner}</g>${step}`, 'ink shoes', `0 0 ${W} 100`);

// in content order: Haris, Mei Ling, Kavitha, Adam, Siti Hajar, Daniel, Arvin, Jessica
export const shoes: string[] = [
  scene(pair(S.boot, 0), 81),                                                      // civil engineer: site boots
  scene(pair(S.flat, 0) + pair(S.kid, 84, 9) + pair(S.kid, 126, 9), 177),          // mother of two: hers and two small pairs
  scene(pair(S.heel, 0), 78),                                                      // solicitor: court heels
  scene(pair(S.capal, 0), 79),                                                     // community iftars: capal for the surau
  scene(pair(S.winter, 0), 79),                                                    // "your first winter": snow boots
  scene(pair(S.clog, 0), 78),                                                      // NHS nurse: ward clogs
  scene(pair(S.trainer, 0), 78),                                                   // festival producer: worn trainers
  scene(selipar(14, -32, -10) + selipar(46, -34, 12), 60),                         // selipar jepun, the shoes every Malaysian owns
];
