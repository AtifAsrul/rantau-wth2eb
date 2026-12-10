// Wau (the Rantau UK kite), the logo in 3D. 1 unit = 1 unit of the logo's 240 viewBox (src/components/Logo.astro):
// x = svgX - 120, y = 70 - svgY, so the spars cross at the origin. Y up; the sail faces the viewer (+Z).
// Parts: the sail (an ink plate on a thin cambered body whose wings sweep back), the two bamboo spars with the
// paper eye at their cross, the bunga raya, and the string from the bottom tip (a separate part, pivoting there).
// The flower is red through the accent: call light('bunga', true) (views.js) or thing.light('bunga', true) (world.ts).
// Pose: kitePose(t, { bank, pitch, yaw, flutter }) gives the root turn and each part's turn, in degrees, for
// views.js (v.root / v.set) or world.ts (thing.frame rot / thing.seated rot). The whole kite turns about the cross.
import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, SphereGeometry, TubeGeometry, Vector3 } from 'three'
import { at, clean, cyl, extrude, merge, tube } from '../kit/shapes.js'
import { PALETTE } from './palette.js'

// the diamond, from the logo's points 120,12 / 204,70 / 120,168 / 36,70
export const TOP = [0, 58], RIGHT = [84, 0], BOTTOM = [0, -98], LEFT = [-84, 0]
const SWEEP = 14   // how far the wingtips sweep back (-Z): the sail's camber, so it reads as 3D when it banks
const T = 2        // sail thickness
const sweep = (x) => -SWEEP * (x / 84) ** 2

// the sail's surface over the diamond (u, v in 0..1, bilinear over top, right, bottom, left), pushed to depth z
const quad = (u, v) => {
  const lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
  const a = lerp2(TOP, RIGHT, u), b = lerp2(LEFT, BOTTOM, u)
  return lerp2(a, b, v)
}
// a thin cambered solid: front sheet, back sheet, and the four edge walls. shrink pulls the outline in toward the
// cross (the ink plate), N is the grid size. Each sheet is smoothed on its own, so the rim stays a crisp crease.
function sheet(front, back, shrink = 1, N = 24) {
  const pts = (z0) => {
    const p = []
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const [x, y] = quad(i / N, j / N).map((c) => c * shrink)
      p.push(x, y, sweep(x) + z0)
    }
    return p
  }
  const grid = (z0, flip) => {
    const g = new BufferGeometry(), idx = []
    g.setAttribute('position', new Float32BufferAttribute(pts(z0), 3))
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1
      // the (u, v) grid runs top -> right and top -> left: counter-clockwise seen from +Z is a, c, b
      flip ? idx.push(a, b, c, b, d, c) : idx.push(a, c, b, b, c, d)
    }
    g.setIndex(idx); g.computeVertexNormals()
    return g
  }
  // walls along the outline, walking the rim counter-clockwise seen from +Z: top -> left -> bottom -> right -> top
  const rim = []
  for (let k = 0; k <= N; k++) rim.push(quad(0, k / N))            // top -> left
  for (let k = 1; k <= N; k++) rim.push(quad(k / N, 1))            // left -> bottom
  for (let k = N - 1; k >= 0; k--) rim.push(quad(1, k / N))        // bottom -> right
  for (let k = N - 1; k >= 0; k--) rim.push(quad(k / N, 0))        // right -> top
  const pos = [], nor = []
  for (let k = 0; k < rim.length - 1; k++) {
    const [x0, y0] = rim[k].map((c) => c * shrink), [x1, y1] = rim[k + 1].map((c) => c * shrink)
    const l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = (y1 - y0) / l, ny = -(x1 - x0) / l // outward for a CCW loop
    const f0 = sweep(x0) + front, f1 = sweep(x1) + front, b0 = sweep(x0) + back, b1 = sweep(x1) + back
    pos.push(x0, y0, b0, x1, y1, b1, x1, y1, f1, x0, y0, b0, x1, y1, f1, x0, y0, f0)
    for (let i = 0; i < 6; i++) nor.push(nx, ny, 0)
  }
  const wall = new BufferGeometry()
  wall.setAttribute('position', new Float32BufferAttribute(pos, 3))
  wall.setAttribute('normal', new Float32BufferAttribute(nor, 3))
  return merge([grid(front, false), grid(back, true), wall])
}

// the cross spar: the logo's bow (36,70 C 78,58 162,58 204,70), riding on the swept sail
const bow = (t) => {
  const P = [[-84, 0], [-42, 12], [42, 12], [84, 0]], s = 1 - t
  const x = s ** 3 * P[0][0] + 3 * s * s * t * P[1][0] + 3 * s * t * t * P[2][0] + t ** 3 * P[3][0]
  const y = s ** 3 * P[0][1] + 3 * s * s * t * P[1][1] + 3 * s * t * t * P[2][1] + t ** 3 * P[3][1]
  return [x, y]
}
const SPAR = 2, SZ = T / 2 + SPAR // spars sit on the sail's face
// one smooth swept tube through the points (a chain of short tubes outlines every joint), capped with two beads
const polyline = (pts, r, n = 10) => {
  const curve = new CatmullRomCurve3(pts.map((p) => new Vector3(...p)))
  const cap = (p) => at(new SphereGeometry(r, n, 6), ...p)
  return merge([clean(new TubeGeometry(curve, pts.length * 3, r, n, false)), cap(pts[0]), cap(pts[pts.length - 1])])
}

// the bunga raya: five petals (circles r 9 at 10.5 from the eye, from the logo), as one outline round the eye
const PETAL_R = 9, PETAL_D = 10.5
const flowerOutline = (n = 180) => Array.from({ length: n }, (_, k) => {
  const th = (k / n) * Math.PI * 2
  let r = 0
  for (let p = 0; p < 5; p++) {
    const d = th - (Math.PI / 2 + (p * 2 * Math.PI) / 5), s = Math.sin(d), c = Math.cos(d)
    const q = PETAL_R ** 2 - (PETAL_D * s) ** 2
    if (q >= 0) r = Math.max(r, PETAL_D * c + Math.sqrt(q))
  }
  return [r * Math.cos(th), r * Math.sin(th)]
})
const FZ = SZ + SPAR + 0.2 // flower lies on the spars

// the string, the logo's path from the bottom tip (120,166 C118,196 150,196 152,216 C153,228 140,232 128,230),
// trailing back from the sail as it falls. Exported so a later step can rebuild or bend it.
export const STRING_PIVOT = [0, -96, 0]
export function stringPoints(n = 48, back = 26) {
  const seg = [[[0, -96], [-2, -126], [30, -126], [32, -146]], [[32, -146], [33, -158], [20, -162], [8, -160]]]
  const pts = []
  for (let k = 0; k <= n; k++) {
    const g = k / n, w = g < 0.75 ? 0 : 1, t = w ? (g - 0.75) / 0.25 : g / 0.75, P = seg[w], s = 1 - t
    const x = s ** 3 * P[0][0] + 3 * s * s * t * P[1][0] + 3 * s * t * t * P[2][0] + t ** 3 * P[3][0]
    const y = s ** 3 * P[0][1] + 3 * s * s * t * P[1][1] + 3 * s * t * t * P[2][1] + t ** 3 * P[3][1]
    pts.push([x, y, -back * g * g])
  }
  return pts
}

/** The kite's pose at time t (seconds): bank (roll, degrees, + leans right), pitch (nose back, degrees), yaw
 *  (degrees), flutter (0..1, how hard the wind works it). Returns { root, parts: { id: rot } }, all in degrees. */
export function kitePose(t = 0, { bank = 0, pitch = 0, yaw = 0, flutter = 0.5 } = {}) {
  const f = flutter, w = (a, b) => Math.sin(t * a + b)
  return {
    // a kite yaws into its bank, and the wind shakes it in small quick turns
    root: [pitch + f * (2.2 * w(9.1, 0) + 1.2 * w(14.3, 1)), yaw + bank * 0.35 + f * 3 * w(6.7, 2), -bank + f * (2.6 * w(7.9, 3) + w(17.1, 0.5))],
    parts: {
      layar: [0, 0, 0], rangka: [0, 0, 0],
      // the flower trembles a touch on its pin
      bunga: [0, 0, f * 4 * w(11.3, 1.7)],
      // the string lags the kite: it swings from the bottom tip against the bank, and whips a little
      tali: [f * 6 * w(5.3, 0.8), f * 10 * w(4.1, 2.4), bank * 0.6 + f * 9 * w(3.7, 0.2) + 3 * f * w(12.1, 1)],
    },
  }
}

export default {
  name: 'kite',
  title: 'Rantau UK',
  lede: 'A wau, flown from home.',
  outro: 'One kite, one string home.',
  palette: PALETTE,
  span: 240,               // story engine: tip to the string's curl (58 to -162) and the swept wings
  spanX: 200, spanY: 236,  // views.js: room to bank
  center: [0, -52, 0],
  view: { tilt: 8, roll: 0, yaw: 0, spin: 0, turn: 0 },
  parts: [
    // the sail: a navy diamond (ink plate) on a thin paper body; the paper shows on its rim and back as it banks
    { id: 'layar', pivot: [0, 0, 0], lift: [0, 0, -40], land: [0, 0, 0],
      geo: () => sheet(T / 2, -T / 2),
      extra: () => sheet(T / 2 + 0.35, T / 2 + 0.05, 1, 24) },
    // the bamboo: a straight spine tip to tip, the cross spar bowed up and swept back, the paper eye at the cross
    { id: 'rangka', pivot: [0, 0, 0], lift: [0, 0, 30],
      geo: () => merge([
        tube([0, 58, SZ], [0, -98, SZ], SPAR),
        polyline(Array.from({ length: 33 }, (_, k) => { const [x, y] = bow(k / 32); return [x, y, sweep(x) + SZ] }), SPAR),
        at(cyl(3.8, 2.4, 24), 0, 0, FZ + 2.6, 0, 90),
      ]) },
    // the bunga raya at the cross (red through the accent), pinned by the eye
    { id: 'bunga', pivot: [0, 0, FZ], lift: [0, 0, 36], land: [0, 0, 0],
      geo: () => at(extrude(flowerOutline(), 2, 0.5), 0, 0, FZ + 1) },
    // the string from the bottom tip
    { id: 'tali', pivot: STRING_PIVOT, lift: [0, -30, 0], land: [0, 0, 0],
      geo: () => polyline(stringPoints(), 2, 8) },
  ],
  steps: [
    { part: 'layar', title: '[Wau]', text: '[copy]' },
    { part: 'bunga', title: '[Bunga raya]', text: '[copy]' },
    { part: 'tali', title: '[Tali]', text: '[copy]' },
  ],
}
