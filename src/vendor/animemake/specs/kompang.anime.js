// Kompang (frame drum), about 35 cm across. 1 unit = 5 mm; Y up through the head.
// Everything is built in object coordinates and pivots on GRIP, the rim where the left hand holds the frame, so a
// hit dips the drum about the hand: v.kick(id, { rot: [0, 0, -160] }) on every part, plus a pos kick on the head.
import { around, at, cyl, lathe, merge } from '../kit/shapes.js'
import { PALETTE } from './palette.js'

const GRIP = [-34, 5, 0]

export default {
  name: 'kompang',
  palette: PALETTE,
  spanX: 84, spanY: 84,   // 70 across the lapped skin, about 52 tall at this tilt, room for the dip
  center: [0, 6, 0],
  view: { tilt: 38, roll: 0, yaw: 0 },
  parts: [
    // shallow wooden frame
    { id: 'frame', pivot: GRIP, geo: () => lathe([[29.5, 0], [33.8, 0], [33.8, 9], [32.8, 10], [29.5, 10], [29.5, 0]], 72) },
    // goatskin head, stretched over the top and lapped down the outside of the frame
    { id: 'head', pivot: GRIP,
      geo: () => lathe([[0, 10.2], [33, 10.2], [34, 9], [34, 5], [35, 5], [35, 9.6], [33.8, 11.4], [0, 11.4]], 72),
      // the frame's inner edge showing through the skin
      extra: () => lathe([[29.6, 11.45], [30.6, 11.45], [30.6, 11.75], [29.6, 11.75], [29.6, 11.45]], 72) },
    // brass tacks that nail the lap to the frame
    { id: 'tacks', pivot: GRIP, geo: () => around(merge([at(cyl(1.2, 1.2, 10), 0, 0, 0, 0, 90)]), 20, 35.4, 7) },
  ],
}
