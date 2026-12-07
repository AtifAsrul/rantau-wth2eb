// Tingkat (stacked enamel tiffin carrier), five tiers about 15 cm across. 1 unit = 1 mm; Y up, the bottom tier's
// foot at the origin. Each tier has a narrow foot that sits in the rim below it, a painted flower on four sides,
// and the carrier (two side straps and a top handle) clips round the stack. Built in object coordinates.
// Interaction (scene-tingkat.ts): open -> the tiers come apart, the lid and the carrier lift off.
import { around, at, cyl, lathe, merge, ring, tube } from '../kit/shapes.js'
import { PALETTE } from './palette.js'

export const TIER = 58, TIERS = 5, TOP = TIER * TIERS
const R = 72 // tier wall radius

// counter-clockwise in (r, y): out along the foot, up the wall, the rolled rim, back in across the top
const tier = (y) => lathe([[0, y], [66, y], [70, y + 3], [R, y + 8], [R, y + 50], [75, y + 52], [75, y + 57], [71, y + TIER], [0, y + TIER]], 64)

// a painted flower facing +Z: a centre and five petals, laid on the wall by around()
const flower = () => merge([
  at(cyl(3.4, 1, 14), 0, 0, 0, 0, 90),
  ...Array.from({ length: 5 }, (_, k) => at(cyl(2.6, 1, 12), 8 * Math.cos(k * 1.2566), 8 * Math.sin(k * 1.2566), 0, 0, 90)),
])
const paint = (y) => merge([
  around(flower(), 4, R + 0.4, y + 29, 0),
  at(ring(R - 0.1, R + 0.7, 1.4), 0, y + 13, 0),
  at(ring(R - 0.1, R + 0.7, 1.4), 0, y + 45, 0),
])

const tiers = Array.from({ length: TIERS }, (_, i) => ({ id: `t${i}`, geo: () => tier(i * TIER), extra: () => paint(i * TIER) }))

export default {
  name: 'tingkat',
  palette: PALETTE,
  spanX: 250, spanY: 420,
  center: [0, 190, 0],
  view: { tilt: 22, roll: 0, yaw: 0 },
  parts: [
    ...tiers,
    // the lid: a low dome with a small knob
    { id: 'lid', geo: () => lathe([[0, TOP], [73, TOP], [76, TOP + 2], [76, TOP + 7], [70, TOP + 10], [50, TOP + 21], [26, TOP + 27], [9, TOP + 29], [9, TOP + 33], [13, TOP + 36], [12, TOP + 40], [0, TOP + 41]], 64) },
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
}
