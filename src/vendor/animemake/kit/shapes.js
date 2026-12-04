// animemake shapes: the only modelling vocabulary a figure spec needs. Import in a spec as
//   import { lathe, box, cyl, tube, extrude, at, merge, ring, place, polar } from 'animemake/shapes'
// Units are whatever the spec picks (8 per inch suits hand-held objects). Y is up. Every helper returns a
// BufferGeometry with position + normal only, never indexed, so any two pieces merge.
import { BufferGeometry, CylinderGeometry, ExtrudeGeometry, Float32BufferAttribute, Matrix4, Shape } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export const D2R = Math.PI / 180

export const clean = (g) => {
  if (g.index) g = g.toNonIndexed()
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k)
  return g
}

/** Anything round: turn an (r, y) profile around Y. List the points COUNTER-CLOCKWISE in the (r right, y up)
 *  plane (up the outside, in across the top, down the inside, out across the bottom), or the faces point inward
 *  and the ink hull covers the part. A profile that starts or ends at r = 0 is a solid; a closed loop is a ring.
 *  Each segment keeps its own normal, so profile corners stay crisp creases in the cel bands. */
export function lathe(profile, segs = 64) {
  const pos = [], nor = [], idx = []
  for (let k = 0; k < profile.length - 1; k++) {
    const [r0, y0] = profile[k], [r1, y1] = profile[k + 1]
    const dr = r1 - r0, dy = y1 - y0, len = Math.hypot(dr, dy) || 1
    const nr = dy / len, ny = -dr / len
    const base = pos.length / 3
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a)
      pos.push(r0 * s, y0, r0 * c, r1 * s, y1, r1 * c)
      nor.push(nr * s, ny, nr * c, nr * s, ny, nr * c)
    }
    for (let i = 0; i < segs; i++) { const a = base + i * 2; idx.push(a, a + 2, a + 1, a + 3, a + 1, a + 2) }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new Float32BufferAttribute(nor, 3))
  g.setIndex(idx)
  return clean(g)
}

/** A flat ring (washer) of inner radius r0, outer r1, thickness h, sitting on y = 0. */
export const ring = (r0, r1, h, segs = 64) => lathe([[r0, 0], [r1, 0], [r1, h], [r0, h], [r0, 0]], segs)

/** A rounded box centred on the origin. Anything boxy: bodies, keys, plates, brackets. */
export const box = (w, h, d, r = 1) => clean(new RoundedBoxGeometry(w, h, d, 2, Math.max(0.01, Math.min(r, w / 2 - 0.01, h / 2 - 0.01, d / 2 - 0.01))))

/** A cylinder along Y centred on the origin (rods, pins, knobs, wires). */
export const cyl = (r, h, n = 16) => clean(new CylinderGeometry(r, r, h, n))

/** A cylinder between two points (struts, cables, spokes). */
export function tube(a, b, r, n = 10) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], len = Math.hypot(dx, dy, dz)
  const g = new CylinderGeometry(r, r, len, n)
  const up = [0, 1, 0], d = [dx / len, dy / len, dz / len]
  const axis = [up[1] * d[2] - up[2] * d[1], up[2] * d[0] - up[0] * d[2], up[0] * d[1] - up[1] * d[0]]
  const al = Math.hypot(...axis), ang = Math.acos(Math.max(-1, Math.min(1, d[1])))
  const m = new Matrix4()
  if (al > 1e-6) m.makeRotationAxis({ x: axis[0] / al, y: axis[1] / al, z: axis[2] / al, isVector3: true }, ang)
  else if (d[1] < 0) m.makeRotationX(Math.PI)
  g.applyMatrix4(m).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)
  return clean(g)
}

/** A flat outline (x, y points, any order around) pushed depth d along Z, front face at z = d / 2, with a small
 *  bevel so its edge catches the light. Logos-free silhouettes: handles, blades, brackets, phone bodies. */
export function extrude(points, d, bevel = 0.6) {
  const s = new Shape(points.map(([x, y]) => ({ x, y, isVector2: true })))
  const g = new ExtrudeGeometry(s, { depth: Math.max(0.01, d - 2 * bevel), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 24 })
  g.translate(0, 0, -(d - 2 * bevel) / 2)
  g.computeVertexNormals()
  return clean(g)
}

/** Move a geometry: turn it rz degrees about Z, then rx about X, then ry about Y, then put it at (x, y, z).
 *  Returns the geometry, cleaned. */
export const at = (g, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) => clean(g).applyMatrix4(place(x, y, z, ry, rx, rz))

/** The same transform as a Matrix4: a part's seat in the object (`at:` in a part). */
export const place = (x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) => new Matrix4().makeTranslation(x, y, z)
  .multiply(new Matrix4().makeRotationY(ry * D2R)).multiply(new Matrix4().makeRotationX(rx * D2R)).multiply(new Matrix4().makeRotationZ(rz * D2R))

export const merge = (list) => mergeGeometries(list.map(clean))

/** A point at radius r and angle deg around Y, at height y (angle 0 faces the viewer's +Z before the yaw). */
export const polar = (r, deg, y = 0) => [r * Math.sin(deg * D2R), y, r * Math.cos(deg * D2R)]

/** n copies of a geometry around Y at radius r, starting at angle a0 (bolts, lugs, keys on a dial). */
export const around = (g, n, r, y = 0, a0 = 0, face = true) => merge(Array.from({ length: n }, (_, i) => {
  const a = a0 + (i * 360) / n
  return at(g.clone(), ...polar(r, a, y), face ? a : 0)
}))
