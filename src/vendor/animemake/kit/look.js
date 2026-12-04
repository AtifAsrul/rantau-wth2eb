// animemake look: the parts every animemake drawing shares (fixed; a spec never touches it).
//   toonMaterial  lit = paper, half-lit = 45-degree ink screentone, unlit = ink, hard cast shadow, paper rim light
//   lineMaterial  the ink hull (and, wider and behind it, the paper "white gap" hull)
//   buildPart     a spec part -> its meshes (toon body, ink hull, paper hull, flat-ink extra) and landing data
//   disposeScene  frees a scene's geometries, materials and shadow map (a drawing's destroy)
import { BackSide, Color, Euler, Float32BufferAttribute, Matrix4, Mesh, MeshLambertMaterial, Quaternion, ShaderMaterial, Vector3 } from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { clean, D2R } from './shapes.js'

export const rgb = (hex) => { const n = parseInt(hex.replace('#', ''), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255] }
export const PALETTE = { paper: '#e8e8e8', ink: '#2a2a2a', accent: '#ff0000' }

// hull normals: shared vertices, each the angle-weighted mean of the faces around it, so a thin disc's rim pushes
// out sideways (an area-weighted mean lets the big faces swamp it and the disc loses its outline face-on)
export function hullOf(geo) {
  const g = mergeVertices(geo.clone().deleteAttribute('normal'), 1e-3)
  const p = g.attributes.position.array, ix = g.index.array, n = new Float32Array(p.length)
  const a = new Vector3(), b = new Vector3(), c = new Vector3(), e1 = new Vector3(), e2 = new Vector3(), f = new Vector3(), pv = new Vector3()
  for (let t = 0; t < ix.length; t += 3) {
    const i = ix[t], j = ix[t + 1], k = ix[t + 2]
    a.fromArray(p, i * 3); b.fromArray(p, j * 3); c.fromArray(p, k * 3)
    f.subVectors(c, b).cross(e1.subVectors(a, b))
    if (f.lengthSq() < 1e-12) continue
    f.normalize()
    for (const [v, o1, o2] of [[i, b, c], [j, c, a], [k, a, b]]) {
      pv.fromArray(p, v * 3)
      const w = e1.subVectors(o1, pv).normalize().angleTo(e2.subVectors(o2, pv).normalize())
      n[v * 3] += f.x * w; n[v * 3 + 1] += f.y * w; n[v * 3 + 2] += f.z * w
    }
  }
  g.setAttribute('normal', new Float32BufferAttribute(n, 3))
  g.normalizeNormals()
  return g
}

const NOISE = /* glsl */ `
float hn(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
float vn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hn(i), hn(i + vec3(1,0,0)), f.x), mix(hn(i + vec3(0,1,0)), hn(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hn(i + vec3(0,0,1)), hn(i + vec3(1,0,1)), f.x), mix(hn(i + vec3(0,1,1)), hn(i + vec3(1,1,1)), f.x), f.y), f.z); }`

export function toonMaterial(shared, base) {
  const mat = new MeshLambertMaterial({ color: 0xffffff })
  mat.userData.color = { value: new Color(...base) }
  mat.userData.flat = { value: 0 } // 1: one flat colour, no bands or screentone (a landed face that carries text)
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, shared, { uColor: mat.userData.color, uFlat: mat.userData.flat })
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vObj;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position;')
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vObj;\nuniform vec3 uColor, uInk, uPaper;\nuniform float uPitch, uNoise, uFlat;\n${NOISE}`)
      .replace('#include <opaque_fragment>', /* glsl */ `
        float l = dot(outgoingLight, vec3(0.3333)) + (vn(vObj * uNoise) - 0.5) * 0.08; // a hand-cut cel edge
        float nl = 0.0;
        #if NUM_DIR_LIGHTS > 0
          nl = dot(normal, directionalLights[0].direction);
        #endif
        vec2 g = mat2(0.7071, -0.7071, 0.7071, 0.7071) * gl_FragCoord.xy / uPitch;
        float d = length(fract(g) - 0.5);
        float rad = mix(0.16, 0.44, clamp((0.56 - l) / 0.3, 0.0, 1.0));
        float aa = fwidth(d) * 0.75;
        float dots = smoothstep(rad + aa, rad - aa, d);
        vec3 c = l > 0.56 ? uColor : (l > 0.26 ? mix(uColor, uInk, dots) : uInk);
        float rim = 1.0 - abs(normal.z), raa = fwidth(rim);
        float rimOn = smoothstep(0.7 - raa, 0.7 + raa, rim) * step(nl, 0.05);
        c = mix(c, uPaper, rimOn * step(l, 0.3));
        c = mix(c, uColor, uFlat);
        gl_FragColor = vec4(c, 1.0);`)
  }
  mat.customProgramCacheKey = () => 'animemake-toon'
  return mat
}

export function lineMaterial(shared, color, grow, push) {
  return new ShaderMaterial({
    side: BackSide,
    uniforms: { ...shared, uLine: { value: new Color(...color) } },
    vertexShader: /* glsl */ `
      uniform float uWidth; uniform vec2 uRes; uniform float uNoise;
      ${NOISE}
      void main() {
        vec4 clip = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        vec3 n = normalize(normalMatrix * normal);
        float len = length(n.xy);
        float w = uWidth * (0.7 + 0.6 * vn(position * uNoise * 0.5)) + ${grow.toFixed(2)} * uWidth;
        vec2 off = len > 1e-4 ? n.xy / len * smoothstep(0.0, 0.12, len) : vec2(0.0);
        clip.xy += off * w * 2.0 / uRes * clip.w;
        clip.z += ${push.toFixed(4)} * clip.w;
        gl_Position = clip;
      }`,
    fragmentShader: 'uniform vec3 uLine; void main() { gl_FragColor = vec4(uLine, 1.0); }',
  })
}


/** Uniforms every material of one drawing shares (resize sets uRes, uPitch, uWidth). */
export function sharedUniforms(pal, grain = 1) {
  return {
    uInk: { value: new Color(...rgb(pal.ink)) }, uPaper: { value: new Color(...rgb(pal.paper)) },
    uPitch: { value: 5 }, uWidth: { value: 2.2 }, uRes: { value: [1, 1] }, uNoise: { value: 0.22 * grain },
  }
}
/** The ink, halo and flat-ink materials for one set of shared uniforms. */
export function lineSet(shared, pal) {
  return {
    ink: lineMaterial(shared, rgb(pal.ink), 0, 0),
    halo: lineMaterial(shared, rgb(pal.paper), 0.75, 0.0012),
    flat: new ShaderMaterial({ uniforms: shared, vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}', fragmentShader: 'uniform vec3 uInk; void main(){gl_FragColor=vec4(uInk,1.0);}' }),
  }
}
/** A spec part -> { objs (add to a scene), mat (its toon material), c (centre), qLand, flatW, flatH, local, lift }. */
export function buildPart(p, shared, lines, pal) {
  const geo = clean(p.geo())
  geo.computeBoundingBox()
  const c = geo.boundingBox.getCenter(new Vector3()), size = geo.boundingBox.getSize(new Vector3())
  const hullGeo = hullOf(geo)
  const mat = toonMaterial(shared, rgb(pal.paper))
  const mesh = new Mesh(geo, mat)
  mesh.castShadow = mesh.receiveShadow = true
  const objs = [mesh, new Mesh(hullGeo, lines.ink), new Mesh(hullGeo, lines.halo)]
  if (p.extra) objs.push(new Mesh(clean(p.extra()), lines.flat))
  for (const o of objs) { o.matrixAutoUpdate = false; o.frustumCulled = false }
  const [ex, ey, ez] = p.land || [0, 0, 0]
  const qLand = new Quaternion().setFromEuler(new Euler(ex * D2R, ey * D2R, ez * D2R))
  const flat = size.clone().applyQuaternion(qLand)
  return { ...p, local: p.at || new Matrix4(), lift: p.lift || [0, 0, 0], c, size, objs, mat, qLand, flatW: Math.abs(flat.x) || 1, flatH: Math.abs(flat.y) || 1 }
}

/** free what a scene holds on the GPU: every geometry and material in it, and the light's shadow map */
export function disposeScene(scene, light) {
  scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose() })
  light?.shadow.map?.dispose()
}
