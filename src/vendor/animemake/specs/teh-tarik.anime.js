// Teh tarik: a jug held high, pouring an arc of tea into a glass below. 1 unit = 1 mm; Y up, built in object
// coordinates. Pull: the stream scales about its foot (B, in the glass) and the jug moves by (s - 1) * (LIP - B),
// tilting about its lip, so the stream stays joined at both ends. Light 'stream' and 'tea' for the darker cream.
import { at, lathe, merge, tube } from '../kit/shapes.js'
import { PALETTE } from './palette.js'

export const LIP = [22, 140, 0] // the jug's pouring lip
export const FOOT = [40, 64, 0] // where the stream meets the tea
const GX = 45                   // glass centre
const JUG = [-62, 112.6, -50]   // jug seat: x, y, tilt (puts its lip on LIP)

export default {
  name: 'teh-tarik',
  palette: PALETTE,
  spanX: 186, spanY: 262,  // 150 x 226 at rest; a full pull lifts the jug ~46 more
  center: [4, 118, 0],
  view: { tilt: 10, roll: 0, yaw: -10 },
  parts: [
    { id: 'glass', geo: () => at(lathe([[0, 0], [30, 0], [32, 3], [36, 80], [33, 80], [29, 4], [0, 4]], 56), GX, 0, 0) },
    { id: 'tea', geo: () => at(lathe([[0, 58], [31.6, 58], [31.6, 62], [0, 62]], 56), GX, 0, 0) },
    // stainless jug with its loop handle, tipped to pour; it pivots on the lip it pours from
    { id: 'jug', pivot: LIP, geo: () => at(merge([
      lathe([[0, 0], [30, 0], [31, 2], [31, 78], [33, 82], [30, 82], [28, 78], [28, 3], [0, 3]], 56),
      tube([-30, 68, 0], [-46, 66, 0], 3), tube([-46, 66, 0], [-49, 46, 0], 3), tube([-49, 46, 0], [-44, 26, 0], 3), tube([-44, 26, 0], [-30, 22, 0], 3),
    ]), JUG[0], JUG[1], 0, 0, 0, JUG[2]) },
    // the pour: a falling arc, thick at the lip, thinning into the glass; it scales about its foot
    { id: 'stream', pivot: FOOT, geo: () => {
      const q = (t) => [(1 - t) ** 2 * LIP[0] + 2 * t * (1 - t) * 38 + t * t * FOOT[0], (1 - t) ** 2 * LIP[1] + 2 * t * (1 - t) * 128 + t * t * FOOT[1], 0]
      const pts = Array.from({ length: 11 }, (_, i) => q(i / 10))
      return merge(pts.slice(1).map((p, i) => tube(pts[i], p, 3 - 1.2 * (i / 10), 10)))
    } },
  ],
}
