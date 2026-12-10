// Gasing, the Malaysian peg top Shane sent as reference (the turned wooden one with red rings, and the street
// version in plastic): a pear-shaped body about as tall as it is wide, its widest point high up under a rounded
// dome with a small button knob where the rope is started, tapering down to a long steel nail that sticks out
// about 0.4 of the body's width. 1 unit = 1 mm; Y is the spin axis, the nail's point at the origin.
// Every part pivots on the point, where a real top spins and wobbles. The page spins it whole; it never comes apart.
import { around, cyl, lathe, merge } from '../kit/shapes.js'
import { PALETTE } from './palette.js'

const TIP = [0, 0, 0]

// the body's outline, [radius, height], neck to knob seat (measured off the reference photo, body 70 mm across)
const BODY = [
  [3.2, 26], [4.6, 28], [6, 30], [12, 36], [20, 44], [26.5, 52], [31.5, 60], [34.5, 67], [35, 72],
  [33.5, 77], [29.5, 81], [23, 84], [14, 85.6], [9.5, 86],
]
/** the body's radius at height y (linear between the outline's points) */
const rAt = (y) => {
  for (let i = 1; i < BODY.length; i++) {
    const [r0, y0] = BODY[i - 1], [r1, y1] = BODY[i]
    if (y <= y1) return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0)
  }
  return BODY[BODY.length - 1][0]
}
/** a painted ring hugging the body from y0 to y1, standing just proud of the wood */
const band = (y0, y1) => {
  const n = 6, ys = Array.from({ length: n + 1 }, (_, i) => y0 + ((y1 - y0) * i) / n)
  const out = ys.map((y) => [rAt(y) + 0.45, y]), inn = ys.slice().reverse().map((y) => [rAt(y) - 0.8, y])
  return lathe([...out, ...inn, out[0]], 96)
}
// five red rings, alternating with the bare wood, like the wooden reference
const RINGS = [[33, 38], [43, 48.5], [53.5, 59], [63.5, 68.5], [73, 77.5]]

export default {
  name: 'gasing',
  title: 'Rantau UK',
  lede: 'A gasing: a pear-shaped peg top on a long steel nail.',
  outro: 'It spins, it slows, it lies down on its side.',
  palette: PALETTE,
  span: 112,               // the 70 mm body and the nail at a 22 degree tilt, plus room for the wobble
  spanX: 112, spanY: 112,
  center: [0, 50, 0],
  view: { tilt: 8, roll: 0, yaw: 0, spin: 12, turn: 0 }, // near side-on, like the reference photos
  parts: [
    // the long steel nail: a sharp point, a straight shank driven up into the neck
    { id: 'paku', pivot: TIP, lift: [0, -16, 0], land: [0, 0, 0],
      geo: () => lathe([[0, 0], [0.7, 1.2], [1.8, 5], [1.8, 31], [0, 31]], 24) },
    // the turned body: narrow neck, a long swelling taper, the widest point high up, a rounded dome
    { id: 'badan', pivot: TIP, lift: [0, 0, 30], land: [0, 0, 0],
      geo: () => lathe([[0, 26], ...BODY, [0, 86]], 96) },
    // the painted rings (lit red by the page), plus six ink dabs on the dome so the spin reads: rings alone look
    // still when they turn ('extra' draws in flat ink)
    { id: 'jalur', pivot: TIP, lift: [0, 0, 30], land: [0, 0, 0],
      geo: () => merge(RINGS.map((r) => band(...r))),
      extra: () => around(cyl(2.3, 1.4, 14), 6, 21, 84.6) },
    // the button knob on top
    { id: 'kepala', pivot: TIP, lift: [0, 16, 0], land: [90, 0, 0],
      geo: () => lathe([[0, 85.5], [9.5, 85.5], [10, 88], [9, 91], [6, 92.3], [0, 92.6]], 40) },
  ],
  steps: [],
}
