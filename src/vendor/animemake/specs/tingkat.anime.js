// Tingkat (stacked enamel tiffin carrier), five tiers about 15 cm across. 1 unit = 1 mm; Y up, the bottom tier's
// foot at the origin. Each tier is an open bowl with a narrow foot that sits on the rim below it, a painted flower on
// four sides, and a hint of the festival inside its floor; the carrier (two side straps and a top handle) clips round
// the stack. Built in object coordinates.
// Interaction (scene-tingkat.ts): open -> the tiers come apart, the lid (hinged at its back edge) and the carrier lift off.
// Scroll story: each tier slides out toward the viewer and lands seen from above, an open round container.
import { around, at, box, cyl, lathe, merge, ring, tube } from '../kit/shapes.js'
import { PALETTE } from './palette.js'

export const TIER = 58, TIERS = 5, TOP = TIER * TIERS
const R = 72 // tier wall radius
const RI = 69 // inner wall radius
const FL = 38 // floor height: each tier is filled to 20 mm under its rim, so the floor stays in the light when it lands

// counter-clockwise in (r, y): out along the foot, up the wall, the rolled rim, in across its top, down the inside
// wall and in across the floor
const tier = (y) => lathe([[0, y], [66, y], [70, y + 3], [R, y + 8], [R, y + 50], [75, y + 52], [75, y + 57], [73.5, y + TIER],
  [RI, y + TIER], [RI, y + FL + 2], [RI - 2, y + FL], [0, y + FL]], 64)

// a painted flower facing +Z: a centre and five petals, laid on the wall by around()
const flower = () => merge([
  at(cyl(3.4, 1, 14), 0, 0, 0, 0, 90),
  ...Array.from({ length: 5 }, (_, k) => at(cyl(2.6, 1, 12), 8 * Math.cos(k * 1.2566), 8 * Math.sin(k * 1.2566), 0, 0, 90)),
])

// what lies on each floor, flat ink a hair above it (f = floor top): seen when the tier lands face up
const flat = (g, x, z, f, ry = 0) => at(g, x, f + 0.2, z, ry)
const line = (pts, f, r = 0.9) => merge(pts.slice(1).map((p, i) => tube([pts[i][0], f + 0.6, pts[i][1]], [p[0], f + 0.6, p[1]], r, 6)))
const CONTENTS = [
  // t0 (Pasar Malam): string lights, a sagging wire with bulbs hanging off it
  (f) => {
    const w = Array.from({ length: 41 }, (_, i) => { const x = -48 + i * 2.5; return [x, 2 + 14 * Math.cos(x / 17)] })
    const bulbs = w.filter((_, i) => i % 5 === 2).map(([x, z]) => merge([flat(cyl(4.2, 0.3, 18), x, z + 8, f), flat(box(2.6, 0.3, 4, 0.2), x, z + 3.5, f)]))
    return merge([line(w, f, 0.8), ...bulbs])
  },
  // t1 (Rantau Talks): a microphone lying on the floor, its cable coiling off
  (f) => merge([
    flat(cyl(10, 0.3, 28), 18.8, -27, f),
    flat(box(9, 0.3, 46, 4), 0, 0, f, -35),
    line(Array.from({ length: 30 }, (_, i) => { const t = i / 29; return [-13 - t * 36, 19 + t * 10 + 6 * Math.sin(t * 7)] }), f, 0.9),
  ]),
  // t2 (Kampung Kids): a congkak board, two rows of seven holes and a store at each end
  (f) => merge([
    ...[-1, 1].flatMap((s) => Array.from({ length: 7 }, (_, i) => flat(ring(3.2, 4.8, 0.3, 24), -33 + i * 11, s * 7, f))),
    ...[-1, 1].map((s) => flat(ring(5.2, 7, 0.3, 32), s * 50, 0, f)),
    line(Array.from({ length: 49 }, (_, i) => { const a = (i / 48) * Math.PI * 2; return [60 * Math.sin(a), 19 * Math.cos(a)] }), f, 0.8),
  ]),
  // t3 (Pentas Utama): a kompang, the frame drum, with its rim of tacks
  (f) => merge([
    flat(ring(30, 34, 0.3, 64), 0, 0, f),
    ...Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return flat(cyl(1.4, 0.3, 10), 27 * Math.sin(a), 27 * Math.cos(a), f) }),
    flat(cyl(4, 0.3, 18), 0, 0, f),
  ]),
  // t4 (Jalan Makan): satay sticks fanned out, four chunks on each
  (f) => merge([-24, -12, 0, 12, 24].flatMap((deg) => {
    const c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180), P = (d) => [-44 + d * c, d * s * 1.2]
    return [line([P(0), P(88)], f, 0.9), ...[34, 46, 58, 70].map((d) => flat(box(8, 0.3, 7, 2), ...P(d), f, -deg))]
  })),
]

const paint = (i) => {
  const y = i * TIER
  return merge([
    around(flower(), 4, R + 0.4, y + 29, 0),
    at(ring(R - 0.1, R + 0.7, 1.4), 0, y + 13, 0),
    at(ring(R - 0.1, R + 0.7, 1.4), 0, y + 45, 0),
    CONTENTS[i](y + FL),
  ])
}

const tiers = Array.from({ length: TIERS }, (_, i) => ({
  id: `t${i}`, geo: () => tier(i * TIER), extra: () => paint(i),
  lift: [0, 0, 90], // straight out of the stack toward the viewer, clear of the side straps
  land: [90, 0, 0], // face up: the open bowl seen from above, its contents inside
}))

export default {
  name: 'tingkat',
  title: 'Festival Rantau 2027',
  lede: 'Five tiers, five things to do. Scroll and the tingkat opens.',
  outro: 'One tingkat, one festival.',
  palette: PALETTE,
  span: 440,               // story engine: the whole stack and handle at a 22 degree tilt
  spanX: 250, spanY: 420,  // views.js
  center: [0, 190, 0],
  view: { tilt: 22, roll: 0, yaw: 0 },
  parts: [
    ...tiers,
    // the lid: a low dome with a small knob, hinged at its back edge
    { id: 'lid', pivot: [0, TOP + 5, -76],
      geo: () => lathe([[0, TOP], [73, TOP], [76, TOP + 2], [76, TOP + 7], [70, TOP + 10], [50, TOP + 21], [26, TOP + 27], [9, TOP + 29], [9, TOP + 33], [13, TOP + 36], [12, TOP + 40], [0, TOP + 41]], 64) },
    // the carrier: a flat strap down each side, a clip at every rim, and the handle arched over the lid
    { id: 'frame', geo: () => merge([
      ...[-1, 1].flatMap((s) => [
        at(cyl(2.6, TOP + 52, 10), s * 81, (TOP + 52) / 2 + 4, 0),
        ...Array.from({ length: TIERS }, (_, i) => tube([s * 75, i * TIER + 55, 0], [s * 81, i * TIER + 55, 0], 3)),
        tube([s * 81, TOP + 56, 0], [s * 58, TOP + 86, 0], 3),
      ]),
      tube([-58, TOP + 86, 0], [58, TOP + 86, 0], 3),
      at(cyl(7, 74, 16), 0, TOP + 86, 0, 0, 0, 90),
    ]) },
  ],
  // the scene reads highlight k off tier t(4 - k): the top tier holds the first
  steps: [
    { part: 't4', title: 'Jalan Makan', text: '60 stalls planned for 2027: nasi kandar, laksa Sarawak, satay Kajang, cendol and more.' },
    { part: 't3', title: 'Pentas Utama — Main Stage', text: 'Dikir barat, sape music, Chinese orchestra, bharatanatyam and Malaysian bands.' },
    { part: 't2', title: 'Kampung Kids', text: 'Wau-making, congkak and batik painting for under-12s.' },
    { part: 't1', title: 'Rantau Talks', text: 'Careers, homecoming and founder stories in the talks tent.' },
    { part: 't0', title: 'Pasar Malam', text: 'From 18:00 the stalls light up for a night market under string lights.' },
  ],
}
