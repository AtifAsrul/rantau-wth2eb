// The WebGL world: one fixed canvas under the text that draws the page's two 3D objects (the gasing and the
// tingkat) wherever the page asks for them. The camera works in CSS pixels, so an object sits exactly on its page
// anchor and a part can fly out of it and land flat in a box beside its text (the animejs.com move), with nothing
// clipping it to a slot. Built on the vendored animemake kit (toon body, ink hull, paper halo).
// It draws on the shared GSAP tick, only while an object is on screen and something moved, never while hidden.
import {
  DirectionalLight, Euler, Group, LinearSRGBColorSpace, Matrix4, OrthographicCamera, PCFShadowMap, Quaternion, Scene,
  Vector3, WebGLRenderer,
} from 'three';
import { buildPart, lineSet, rgb, sharedUniforms } from '../vendor/animemake/kit/look.js';
import { D2R } from '../vendor/animemake/kit/shapes.js';
import { PALETTE } from '../vendor/animemake/specs/palette.js';
import { gsap } from '../animations/scroll';

/** A client rect as its centre and size, in CSS pixels. */
export type Box = { x: number; y: number; w: number; h: number };
export const boxOf = (el: Element): Box => {
  // a section mid-bend (seams.ts) is tilted toward the eye below its hinge, where it is clipped: its rect there is
  // thousands of px across, so anything anchored in it would be drawn huge over the page above. Treat it as hidden.
  if (el.closest('[style*="rotateX"]')) return { x: 0, y: 0, w: 0, h: 0 };
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };
};
export const onScreen = (b: Box) => b.w > 1 && b.y + b.h / 2 > 0 && b.y - b.h / 2 < innerHeight;

/** Whether an element is near the viewport, kept by an IntersectionObserver, so an object far off screen costs no
 *  layout reads at all. A margin lets a part that flew out of it still be drawn as the anchor leaves. */
export function near(el: Element, margin = '25%') {
  let on = false;
  new IntersectionObserver(([e]) => { on = e.isIntersecting; }, { rootMargin: `${margin} 0px` }).observe(el);
  return () => on;
}

export const clamp = (x: number) => Math.min(1, Math.max(0, x));
export const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
export const out3 = (t: number) => 1 - (1 - t) ** 3;
export const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
export const outBack = (t: number, k = 1.70158) => 1 + (k + 1) * (t - 1) ** 3 + k * (t - 1) ** 2;
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const pal = PALETTE;
const PAPER = rgb(pal.paper), ACCENT = rgb(pal.accent);
const KEY = new Vector3(-0.45, 0.55, 0.72).normalize();

type Spec = { span?: number; spanX?: number; spanY?: number; center?: number[]; view?: { tilt?: number; roll?: number; yaw?: number }; parts: any[] };
type Part = ReturnType<typeof buildPart> & { pivot: Vector3 };

const m1 = new Matrix4(), m2 = new Matrix4(), q1 = new Quaternion(), q2 = new Quaternion(), e1 = new Euler();
const v1 = new Vector3(), v2 = new Vector3(), s1 = new Vector3(), s2 = new Vector3(), one = new Vector3(1, 1, 1);

/** One object: its parts as meshes in one group, and the maths to seat, land and blend them. */
export class Thing {
  group = new Group();
  /** the band of the viewport (top, bottom px) it may draw in while a seam cuts across it, or null (seams.ts) */
  clip: [number, number] | null = null;
  parts: Record<string, Part> = {};
  centre: Vector3;
  view: Matrix4;
  constructor(public spec: Spec, shared: object, lines: object) {
    this.centre = new Vector3(...(spec.center || [0, 0, 0]));
    const v = { tilt: 20, roll: 0, yaw: 0, ...(spec.view || {}) };
    this.view = new Matrix4().makeRotationZ(v.roll * D2R)
      .multiply(m1.makeRotationX(v.tilt * D2R)).multiply(m1.makeRotationY(v.yaw * D2R));
    for (const p of spec.parts) {
      const b = buildPart(p, shared, lines, pal) as Part;
      b.pivot = p.pivot ? new Vector3(...p.pivot) : b.c.clone();
      b.objs.forEach((o: any) => this.group.add(o));
      this.parts[p.id] = b;
    }
    this.group.visible = false;
  }

  /** px per spec unit that fits the object in a box (spanX x spanY, or a square span). */
  fit(b: Box, fill = 0.92) {
    const s = this.spec;
    return (s.spanX ? Math.min(b.w / s.spanX, b.h / s.spanY!) : Math.min(b.w, b.h) / s.span!) * fill;
  }

  /** The object's matrix: its centre on screen point (x, y) at s px per unit, seen through the spec's view, then
   *  turned by rot (degrees, about its centre) and moved by pos (spec units). */
  frame(x: number, y: number, s: number, rot = [0, 0, 0], pos = [0, 0, 0], out = new Matrix4()) {
    const c = this.centre;
    return out.makeTranslation(x, -y, 0).multiply(m1.makeScale(s, s, s)).multiply(this.view)
      .multiply(m1.makeTranslation(pos[0], pos[1], pos[2]))
      .multiply(m1.makeRotationFromEuler(e1.set(rot[0] * D2R, rot[1] * D2R, rot[2] * D2R)))
      .multiply(m1.makeTranslation(-c.x, -c.y, -c.z));
  }

  /** A part in its seat in the object, lifted by t of its lift, turned about its pivot by rot (degrees). */
  seated(id: string, obj: Matrix4, rot = [0, 0, 0], lift = 0, out = new Matrix4()) {
    const p = this.parts[id], [lx, ly, lz] = p.lift as number[], pv = p.pivot;
    return out.copy(obj).multiply(m1.makeTranslation(lx * lift, ly * lift, lz * lift)).multiply(p.local)
      .multiply(m1.makeTranslation(pv.x, pv.y, pv.z))
      .multiply(m1.makeRotationFromEuler(e1.set(rot[0] * D2R, rot[1] * D2R, rot[2] * D2R)))
      .multiply(m1.makeTranslation(-pv.x, -pv.y, -pv.z));
  }

  /** A part landed flat and face-on, filling a screen box (but never more than max px per unit, so a small part
   *  like the spike reads as a close-up, not a monument). */
  landed(id: string, b: Box, fill = 0.86, out = new Matrix4(), max = Infinity) {
    const p = this.parts[id], s = Math.min(b.w / p.flatW, b.h / p.flatH, max / fill) * fill;
    return out.compose(v1.set(b.x, -b.y, 0), p.qLand, s1.set(s, s, s)).multiply(m1.makeTranslation(-p.c.x, -p.c.y, -p.c.z));
  }

  /** Between two placements of a part: its centre travels in a line (with a hop toward the viewer), it turns the
   *  short way round and scales evenly, so a ring never swings wide about some far-off origin. */
  blend(id: string, a: Matrix4, b: Matrix4, t: number, hop = 0, out = new Matrix4()) {
    const c = this.parts[id].c;
    a.decompose(v2, q1, s1); b.decompose(v2, q2, s2);
    const pa = v1.copy(c).applyMatrix4(a), pb = v2.copy(c).applyMatrix4(b);
    pa.lerp(pb, t); pa.z += Math.sin(Math.PI * clamp(t)) * hop;
    const s = lerp(s1.x, s2.x, t);
    return out.compose(pa, q1.slerp(q2, t), s1.set(s, s, s)).multiply(m2.makeTranslation(-c.x, -c.y, -c.z));
  }

  set(id: string, m: Matrix4) {
    for (const o of this.parts[id].objs) { o.matrix.copy(m); o.matrixWorldNeedsUpdate = true; }
  }

  /** Red for the part that is out (the one lit part on the page), paper otherwise. */
  light(id: string, on: boolean) {
    const c = on ? ACCENT : PAPER;
    this.parts[id].mat.userData.color.value.setRGB(c[0], c[1], c[2]);
  }
}

/** A choreography: called every tick; returns false when its object is off screen, 'still' when it is on screen but
 *  unchanged since the last frame, and true when it moved. */
export type Act = (dt: number) => boolean | 'still';

export function createWorld() {
  const canvas = document.createElement('canvas');
  canvas.className = 'world';
  canvas.setAttribute('aria-hidden', 'true');
  // just after the paper grid: under every line of text (no z-index anywhere else needs to change)
  const grid = document.querySelector('.paper-grid');
  grid ? grid.after(canvas) : document.body.prepend(canvas);
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.outputColorSpace = LinearSRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  const camera = new OrthographicCamera(0, 1, 0, -1, 1, 8000);
  camera.position.z = 4000;
  const key = new DirectionalLight(0xffffff, Math.PI);
  key.castShadow = true;
  key.shadow.bias = -0.0004; key.shadow.normalBias = 1.2;
  scene.add(key, key.target);

  const shared = sharedUniforms(pal);
  const lines = lineSet(shared, pal);
  const things: Thing[] = [];
  const acts: Act[] = [];
  let W = 0, H = 0, dirty = true, drawn = false, lastY = -1;

  function resize() {
    W = innerWidth; H = innerHeight;
    const small = W < 600, dpr = Math.min(small ? 1.5 : 2, devicePixelRatio || 1);
    renderer.setPixelRatio(dpr); renderer.setSize(W, H); // px, the visible viewport (not 100vh under a phone's toolbar)
    Object.assign(camera, { left: 0, right: W, top: 0, bottom: -H }); camera.updateProjectionMatrix();
    shared.uRes.value = [W * dpr, H * dpr];
    shared.uWidth.value = (small ? 1.6 : 2.2) * dpr;
    const map = small ? 1024 : 2048;
    if (key.shadow.mapSize.x !== map) { key.shadow.mapSize.set(map, map); key.shadow.map?.dispose(); key.shadow.map = null as any; }
    // one shadow camera over the whole viewport: every object and every landed part casts and takes shadow
    const half = Math.max(W, H) * 0.62, sc = key.shadow.camera;
    Object.assign(sc, { left: -half, right: half, top: half, bottom: -half, near: 100, far: 7000 }); sc.updateProjectionMatrix();
    key.target.position.set(W / 2, -H / 2, 0); key.target.updateMatrixWorld();
    key.position.copy(KEY).multiplyScalar(3000).add(key.target.position);
    dirty = true;
  }

  function tick(_t: number, dms: number) {
    if (document.hidden) return;
    const dt = Math.min(0.05, dms / 1000);
    let any = false, moved = dirty || scrollY !== lastY;
    lastY = scrollY;
    acts.forEach((act, i) => {
      const r = act(dt);
      const on = r !== false;
      if (things[i].group.visible !== on) { things[i].group.visible = on; moved = true; }
      if (on) any = true;
      if (r === true) moved = true;
    });
    if (!moved || (!any && !drawn)) return;
    if (!things.some(t => t.group.visible && t.clip)) renderer.render(scene, camera);
    else {
      // a seam cuts across the screen: each object draws only in its own band, one pass each
      const vis = things.map(t => t.group.visible);
      renderer.autoClear = false; renderer.clear(); renderer.setScissorTest(true);
      things.forEach((t, i) => {
        if (!vis[i]) return;
        things.forEach((o, k) => { o.group.visible = k === i; });
        const [a, b] = t.clip ?? [0, H];
        renderer.setScissor(0, H - b, W, Math.max(0, b - a));
        renderer.render(scene, camera);
      });
      things.forEach((o, k) => { o.group.visible = vis[k]; });
      renderer.setScissorTest(false); renderer.autoClear = true;
    }
    drawn = any; dirty = false;
  }

  const onResize = () => resize();
  addEventListener('resize', onResize);
  canvas.addEventListener('webglcontextrestored', () => { dirty = true; });
  resize();
  gsap.ticker.add(tick);

  return {
    /** Add an object and the choreography that places it each tick. */
    add(spec: Spec, make: (thing: Thing) => Act) {
      const thing = new Thing(spec, shared, lines);
      scene.add(thing.group);
      things.push(thing);
      acts.push(make(thing));
      dirty = true;
      return thing;
    },
    /** Draw on the next tick even if nothing reports a move (layout changed under the objects). */
    touch() { dirty = true; },
    destroy() {
      gsap.ticker.remove(tick); removeEventListener('resize', onResize);
      scene.traverse((o: any) => { o.geometry?.dispose(); o.material?.dispose(); });
      key.shadow.map?.dispose(); renderer.dispose(); canvas.remove();
    },
  };
}
export type World = ReturnType<typeof createWorld>;
