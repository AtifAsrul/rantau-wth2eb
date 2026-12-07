// Gasing (Malaysian spinning top), about 10 cm across. 1 unit = 1 mm; Y is the spin axis, the steel tip at the origin.
// Every part is built in object coordinates and pivots on the tip, where a real top spins and wobbles.
// Interaction: flick to spin -> set every part's rot to [0, +720.., 0] on a slow spring, kick rot x/z for the wobble.
// Scroll story: five parts, one per key fact, each lifts out (lift) and lands flat and face-on (land).
import { around, at, cyl, lathe, merge, ring, tube } from '../kit/shapes.js'
import { PALETTE } from './palette.js'

const TIP = [0, 0, 0]

// the body's underside cone, (r, y) from the spike collar up to the band; the string is wound on it
const CONE = [[5, 12], [18, 20], [34, 28], [46, 33]]
const coneR = (y) => {
  for (let i = 1; i < CONE.length; i++) {
    const [r0, y0] = CONE[i - 1], [r1, y1] = CONE[i]
    if (y <= y1) return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0)
  }
  return CONE[CONE.length - 1][0]
}

// the string: a coil wound up the cone from just above the collar to just under the band, and a loose end
const SR = 1.4, Y0 = 15, Y1 = 31, TURNS = 7, SEG = 28
const coil = () => {
  const pts = []
  for (let i = 0; i <= TURNS * SEG; i++) {
    const t = i / (TURNS * SEG), y = Y0 + (Y1 - Y0) * t, a = t * TURNS * Math.PI * 2, r = coneR(y) + SR
    pts.push([r * Math.sin(a), y, r * Math.cos(a)])
  }
  const [ex, ey, ez] = pts[pts.length - 1]
  pts.push([ex + 8, ey + 0.6, ez + 4], [ex + 18, ey + 0.8, ez + 3], [ex + 26, ey + 0.4, ez - 2])
  return merge(pts.slice(1).map((p, i) => tube(pts[i], p, SR, 8)))
}

export default {
  name: 'gasing',
  title: 'Rantau UK',
  lede: 'A gasing, five parts, five facts. Scroll and it comes apart.',
  outro: 'Five parts, one top.',
  palette: PALETTE,
  span: 118,               // story engine: 104 across the band at a 22 degree tilt, the coil's loose end
  spanX: 122, spanY: 122,  // views.js: room for the wobble
  center: [0, 33, 0],
  view: { tilt: 22, roll: 0, yaw: 0, spin: 12, turn: 0 },  // the dome shows on top and the cone under it: a top, not a plate
  parts: [
    // steel spike it spins on, with a collar under the body; lands as an elevation
    { id: 'paku', pivot: TIP, lift: [0, -24, 0], land: [0, 0, 0],
      geo: () => lathe([[0, 0], [1.2, 0.8], [3, 6], [3.4, 9.5], [5, 10], [5, 12], [3.4, 12.5], [3.4, 14], [0, 14]], 24) },
    // iron band round the shoulder (the striking edge of a gasing pangkah); slides up off the dome, lands face-on as a ring
    { id: 'gelang', pivot: TIP, lift: [0, 30, 0], land: [90, 0, 0],
      geo: () => lathe([[49, 35], [52.5, 36], [52.5, 42], [49, 43], [49, 35]], 72) },
    // turned crown knob on top of the dome; lands seen from above as a disc
    { id: 'kepala', pivot: TIP, lift: [0, 24, 0], land: [90, 0, 0],
      geo: () => lathe([[0, 53], [8, 53], [10, 55], [10, 57.5], [7, 59.5], [7, 61], [9.5, 62.5], [9.5, 64.5], [6, 67], [0, 67.5]], 48),
      extra: () => merge([at(ring(3.6, 4.6, 0.35, 40), 0, 67.15, 0), at(cyl(1.6, 0.5, 18), 0, 67.5, 0)]) },
    // turned hardwood body: shallow cone underneath, a rounded shoulder, a low dome. Boxed in by the others, so it
    // comes straight out toward the viewer (in front of them all), then lands as an elevation
    { id: 'badan', pivot: TIP, lift: [0, 22, 56], land: [0, 0, 0],
      geo: () => lathe([[0, 12], ...CONE, [49, 36], [49, 42], [44, 46], [30, 50], [12, 53], [0, 53.4]], 72),
      // painted marks: three dots and a band on the dome, so the spin reads
      extra: () => merge([
        around(at(cyl(4.5, 0.8, 18), 0, 0, 0, 0, 12), 3, 28, 50.9),
        lathe([[38, 47.9], [42, 46.8], [42, 47.6], [38, 48.7], [38, 47.9]], 72),
      ]) },
    // the string wound round the cone; slides off downward (the cone narrows) and lands seen from above, a flat coil
    { id: 'tali', pivot: TIP, lift: [0, -45, 0], land: [90, 0, 0], geo: coil },
  ],
  steps: [
    { part: 'paku', title: '1998', text: 'founded in London' },
    { part: 'gelang', title: '42', text: 'affiliated associations' },
    { part: 'kepala', title: '7', text: 'regional chapters' },
    { part: 'badan', title: '5,800+', text: 'registered members' },
    { part: 'tali', title: '100%', text: 'volunteer-run' },
  ],
}
