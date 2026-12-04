// Wau bulan (moon kite), seen from the front. 1 unit ~ 2 cm; Y up the spine, +Z toward the viewer.
// The whole kite banks and sways about the bridle point on the spine (spec `center`, used by v.root), and the
// crescent tail swings on its own hinge where it is lashed to the spine at the waist (pivot [0, 0, 0]).
import { at, box, cyl, extrude, merge, tube } from '../kit/shapes.js'
import { PALETTE } from './palette.js'

const mirror = (half) => [...half, ...half.slice().reverse().filter(([x]) => x !== 0).map(([x, y]) => [-x, y])]
// Chaikin corner cutting on a closed outline (smooths the traced points; keep = indices left sharp, e.g. tips)
const smooth = (pts, keep = [], n = 2) => {
  for (let k = 0; k < n; k++) pts = pts.flatMap((p, i) => {
    const q = pts[(i + 1) % pts.length]
    return keep.some((s) => s[0] === p[0] && s[1] === p[1]) ? [p, [0.75 * p[0] + 0.25 * q[0], 0.75 * p[1] + 0.25 * q[1]]]
      : [[0.75 * p[0] + 0.25 * q[0], 0.75 * p[1] + 0.25 * q[1]], [0.25 * p[0] + 0.75 * q[0], 0.25 * p[1] + 0.75 * q[1]]]
  })
  return pts
}
// right halves, traced from the centre line; mirror() closes them round the left side
const WINGS_RAW = mirror([[0, 52], [6, 51], [12, 48], [22, 44], [34, 41], [44, 38], [50, 34], [48, 31], [40, 27], [30, 22], [20, 16], [12, 10], [7, 5], [6, 0]])
const TAIL_RAW = mirror([[5, 0], [5, -24], [12, -29], [22, -28], [32, -23], [41, -15], [39, -27], [31, -38], [18, -45], [0, -48]])
const TIPS = [[50, 34], [-50, 34], [41, -15], [-41, -15]]
const WINGS = smooth(WINGS_RAW, TIPS), TAIL = smooth(TAIL_RAW, TIPS)
const FRONT = 1.1 // the kite skin's front face (extrude depth 2, plus a hair)
const dot = (r, x, y) => at(cyl(r, 0.4, 14), x, y, FRONT, 0, 90)
const rosette = (x, y, r = 4.5) => merge([dot(1.6, x, y), ...Array.from({ length: 6 }, (_, i) => dot(1.1, x + r * Math.cos(i * Math.PI / 3), y + r * Math.sin(i * Math.PI / 3)))])
// a painted ink line d units inside a closed outline, as thin tubes on the front face (each point moved along
// the bisector of its two edges' inward normals)
const border = (pts, d) => {
  const n = pts.length, area = pts.reduce((a, p, i) => a + p[0] * pts[(i + 1) % n][1] - pts[(i + 1) % n][0] * p[1], 0), s = Math.sign(area)
  const nrm = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l * s, dx / l * s] }
  const q = pts.map((p, i) => { const a = nrm(pts[(i - 1 + n) % n], p), b = nrm(p, pts[(i + 1) % n]), m = [a[0] + b[0], a[1] + b[1]], l = Math.hypot(...m) || 1
    return [p[0] + m[0] / l * d, p[1] + m[1] / l * d, FRONT - 0.2] })
  return merge(q.map((p, i) => tube(p, q[(i + 1) % n], 0.45, 6)))
}
const arc = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n))

export default {
  name: 'wau-bulan',
  palette: PALETTE,
  spanX: 128, spanY: 128,  // 100 wide, 108 tall, room for a 14 degree bank
  center: [0, 6, 0],       // the bridle point: v.root banks and sways the kite about it
  view: { tilt: 12, roll: 0, yaw: -16 },
  parts: [
    { id: 'wings', geo: () => extrude(WINGS, 2, 0.5),
      extra: () => merge([rosette(24, 31), rosette(-24, 31), rosette(0, 40, 3.5), border(WINGS, 2.6)]) },
    // pivot: the lashing at the waist, so the tail swings like a pendulum under the wings
    { id: 'tail', pivot: [0, 0, 0], geo: () => extrude(TAIL, 2, 0.5), extra: () => merge([rosette(0, -37, 4), border(TAIL, 2.4)]) },
    // bamboo spine, standing proud of the skin
    { id: 'spine', geo: () => at(box(2.6, 104, 2.6, 1), 0, 3, 2) },
    // busur: the bent-bamboo bow behind the head and its string (the hummer)
    { id: 'bow', pivot: [0, 41, -3],
      geo: () => {
        const pts = arc(10, (t) => [-34 + 68 * t, 41 + 17 * Math.sin(Math.PI * t), -3])
        return merge([...pts.slice(1).map((p, i) => tube(pts[i], p, 1)), tube([-34, 41, -3], [34, 41, -3], 0.5)])
      } },
  ],
}
