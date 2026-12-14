// Festival Rantau's field (Riverside Fields), as a toy model on a board in the site's toon look: 1 unit = 10 cm;
// Y up, the board's top at y = 0, the viewer at +Z. Gate front left by the river; the main stage at the back; a
// street of four food stalls front left under cone canopies; the talks tent back right; the kids' corner front right
// with its congkak boards under a shade; and the lantern path of the night market winding from the gate to the stage.
// The roofs (canopies, stage roof, tent roof, kids' shade) lift on their own axes; each zone lights in red in turn.
import { at, box, cyl, extrude, lathe, merge, tube } from '../kit/shapes.js'
import { PALETTE } from './palette.js'

const cone = (r, h) => lathe([[0, 0], [r, 0], [0, h]], 40)
const ball = (r) => lathe(Array.from({ length: 13 }, (_, i) => { const a = -Math.PI / 2 + (i / 12) * Math.PI; return [Math.max(0, Math.cos(a) * r), Math.sin(a) * r] }), 24)
const STALLS = [-168, -128, -88, -48].map((x) => [x, 22])
// the lantern path: gate → middle → stage steps
const LAMPS = [[-150, 92], [-104, 70], [-58, 52], [-14, 24], [24, -26]]

export const ZONES = [
  { parts: ['stalls', 'canopies'], at: [-108, 18, 22] }, // Jalan Makan
  { parts: ['stage', 'stage-roof'], at: [20, 40, -100] }, // Pentas Utama
  { parts: ['kids', 'kids-shade'], at: [130, 12, 82] }, // Kampung Kids
  { parts: ['tent', 'tent-roof'], at: [140, 28, -48] }, // Rantau Talks
  { parts: ['lamps'], at: [-60, 30, 40] }, // Pasar Malam
]
export const ROOFS = ['canopies', 'stage-roof', 'tent-roof', 'kids-shade']

export default {
  name: 'festival',
  palette: PALETTE,
  spanX: 470, spanY: 300,
  center: [0, 30, 0],
  view: { tilt: 32, roll: 0, yaw: 0 },
  parts: [
    // the board the field is laid on, with the path drawn on it in ink
    { id: 'ground', geo: () => at(box(430, 10, 290, 4), 0, -5, 0),
      extra: () => merge(LAMPS.slice(0, -1).map(([x, z], i) => {
        const [x2, z2] = LAMPS[i + 1]
        return tube([x, 0.6, z], [x2, 0.6, z2], 1.4, 6)
      })) },
    { id: 'gate', geo: () => merge([
      at(cyl(4, 54), -198, 27, 118), at(cyl(4, 54), -146, 27, 118),
      at(box(66, 8, 9, 2), -172, 56, 118), at(box(44, 13, 4, 1.5), -172, 43, 118),
    ]) },
    { id: 'stage', geo: () => merge([
      at(box(136, 14, 66, 2), 20, 7, -100), at(box(136, 74, 6, 2), 20, 51, -131),
      at(box(18, 34, 16, 2), -58, 31, -78), at(box(18, 34, 16, 2), 98, 31, -78),
      at(cyl(2.4, 74), -44, 51, -70), at(cyl(2.4, 74), 84, 51, -70),
    ]) },
    { id: 'stage-roof', lift: [0, 70, 0], geo: () => at(extrude([[-76, 0], [76, 0], [0, 26]], 80, 1), 20, 88, -100) },
    { id: 'stalls', geo: () => merge(STALLS.map(([x, z]) => at(box(30, 22, 24, 2), x, 11, z))) },
    { id: 'canopies', lift: [0, 46, 0], geo: () => merge(STALLS.flatMap(([x, z]) => [at(cone(22, 16), x, 26, z), at(cyl(1.2, 6), x, 24, z)])) },
    { id: 'tent', geo: () => at(cyl(36, 32, 40), 140, 16, -48) },
    { id: 'tent-roof', lift: [0, 62, 0], geo: () => at(cone(44, 34), 140, 32, -48) },
    { id: 'kids', geo: () => merge([
      at(box(84, 4, 58, 1.5), 130, 2, 82),
      at(box(32, 4, 9, 1.5), 112, 6, 72), at(box(32, 4, 9, 1.5), 148, 6, 96),
      at(box(22, 10, 16, 1.5), 160, 9, 64), at(cyl(1.6, 46), 130, 25, 82),
    ]) },
    { id: 'kids-shade', lift: [0, 40, 0], geo: () => at(cone(34, 9), 130, 48, 82) },
    { id: 'lamps', geo: () => merge(LAMPS.flatMap(([x, z]) => [at(cyl(1.8, 46), x, 23, z), at(ball(6), x, 50, z)])) },
  ],
}
