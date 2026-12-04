// Tingkat (tiffin carrier): three enamel tiers, a domed lid, and the clamp frame with its folding handle.
// 1 unit = 5 mm; Y up. Each tier slides on the frame rods through its side ears and tilts about its left ear (its
// pivot sits on the rod); the handle folds on its hinge at the crossbar. Open: v.set each part's pos up, staggered.
import { at, box, cyl, lathe, merge, place, tube } from '../kit/shapes.js'
import { PALETTE } from './palette.js'

const TIER = 11, ROD = 19.5
const ears = (y) => merge([at(box(6.6, 3, 4.5, 1), -ROD + 0.7, y, 0), at(box(6.6, 3, 4.5, 1), ROD - 0.7, y, 0)]) // reach from the wall out past the rod
const tier = () => merge([lathe([[0, 0], [14.5, 0], [15.6, 1], [16, 2.5], [16, 9.5], [16.9, 10], [16.9, 11], [0, 11]], 64), ears(8.5)])
const rimLine = () => lathe([[15.95, 5.2], [16.25, 5.2], [16.25, 6], [15.95, 6], [15.95, 5.2]], 64) // the painted band
const EAR = [-ROD, 8.5, 0] // the left ear, on the rod
const TOP = 3 * TIER + 5   // crossbar height over the lid

export default {
  name: 'tingkat',
  palette: PALETTE,
  spanX: 88, spanY: 88,    // 42 wide, 52 tall closed, 78 open
  center: [0, 38, 0],
  view: { tilt: 22, roll: 0, yaw: -24 },
  parts: [
    { id: 'tier1', at: place(0, 0, 0), pivot: EAR, geo: tier, extra: rimLine },
    { id: 'tier2', at: place(0, TIER, 0), pivot: EAR, geo: tier, extra: rimLine },
    { id: 'tier3', at: place(0, 2 * TIER, 0), pivot: EAR, geo: tier, extra: rimLine },
    { id: 'lid', at: place(0, 3 * TIER, 0), pivot: [-ROD, 1, 0],
      geo: () => merge([lathe([[0, 0], [16.9, 0], [16.9, 1.2], [15, 2.4], [10, 4], [3, 4.6], [3, 6], [0, 6]], 64), ears(1)]) },
    // clamp frame: two rods through every ear, a crossbar over the lid, a latch in the middle
    { id: 'frame', geo: () => merge([
      at(cyl(0.8, TOP - 5, 10), -ROD, (TOP + 5) / 2, 0), at(cyl(0.8, TOP - 5, 10), ROD, (TOP + 5) / 2, 0),
      at(box(2 * ROD + 3, 2.4, 3.4, 1), 0, TOP + 1, 0), at(box(5, 3.4, 4.4, 1), 0, TOP + 1.2, 0)]) },
    // carry handle, hinged on the crossbar (pivot on the hinge line)
    { id: 'handle', pivot: [0, TOP + 2, 0], geo: () => {
      const pts = Array.from({ length: 9 }, (_, i) => { const a = Math.PI * i / 8; return [-11 * Math.cos(a), TOP + 2 + 10 * Math.sin(a), 0] })
      return merge([...pts.slice(1).map((p, i) => tube(pts[i], p, 1.2)), at(box(4, 2.4, 2.4, 0.8), -11, TOP + 2.4, 0), at(box(4, 2.4, 2.4, 0.8), 11, TOP + 2.4, 0)])
    } },
  ],
}
