// animemake views: many small, interactive animemake objects on one page, drawn by ONE WebGL canvas fixed over the
// viewport (pointer-events: none). Each object is drawn into the box of a page element (its "slot"), so it scrolls
// with the page and the page keeps all pointer and keyboard handling. Parts move on springs (snappy, a touch of
// overshoot: drawn-animation timing) and the canvas only draws while something moves or the page scrolls.
//
//   const stage = createStage({ reduce, zIndex })
//   const v = stage.add(slotElement, spec)          spec: { span | spanX + spanY, center, view, parts, fill?, light? }
//   v.set('lid', { rot: [-100, 0, 0] })              spring a part to a pose (pos in spec units, rot in degrees)
//   v.kick('weight', { rot: [0, 0, 40] })            add velocity (an impulse), the spring brings it home
//   v.root({ rot: [0, 30, 0], scale: 1.1 })          the whole object
//   v.light('lid', true)                             accent on / off
//   v.hit(x, y)                                      part id under a client point, or null
// A part pivots about its own centre, or about spec part `pivot: [x, y, z]` (part-local units) if given.
// Reduced motion: every spring lands at once, nothing idles. `reduce` is a boolean, or a function read on every
// change (so a page's Motion off can change while it is open).
import { DirectionalLight, Euler, LinearSRGBColorSpace, Matrix4, OrthographicCamera, PCFShadowMap, Quaternion, Raycaster, Scene, Vector2, Vector3, WebGLRenderer } from 'three'
import { D2R } from './shapes.js'
import { PALETTE, buildPart, disposeScene, lineSet, rgb, sharedUniforms } from './look.js'
import { Spring } from './spring.js'

const pose = () => ({ pos: new Spring(3), rot: new Spring(3), scale: new Spring(1, 1) })

export function createStage({ reduce = false, zIndex = 4, palette } = {}) {
  const still = typeof reduce === 'function' ? reduce : () => reduce
  const pal = { ...PALETTE, ...(palette || {}) }
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  Object.assign(canvas.style, { position: 'fixed', inset: '0', width: '100vw', height: '100vh', pointerEvents: 'none', zIndex: String(zIndex) })
  document.body.appendChild(canvas)
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' })
  // three rebuilds its programs and buffers when a lost context comes back; it only needs a frame to draw
  canvas.addEventListener('webglcontextrestored', () => wake())
  renderer.outputColorSpace = LinearSRGBColorSpace
  renderer.setClearColor(0x000000, 0)
  renderer.autoClear = false
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  const small = () => innerWidth < 600
  const shared = sharedUniforms(pal)
  const lines = lineSet(shared, pal)
  const PAPER = rgb(pal.paper), ACCENT = rgb(pal.accent)
  const views = []
  let raf = 0, last = 0, W = 1, H = 1

  function resize() {
    W = innerWidth; H = innerHeight
    const dpr = Math.min(small() ? 1.5 : 2, devicePixelRatio || 1)
    renderer.setPixelRatio(dpr); renderer.setSize(W, H, false)
    canvas.style.height = H + 'px' // the visible viewport, not 100vh (phones' toolbars)
    shared.uRes.value = [W * dpr, H * dpr]
    shared.uPitch.value = (small() ? 4 : 5) * dpr
    shared.uWidth.value = (small() ? 1.6 : 2.2) * dpr
    wake()
  }

  const m = new Matrix4(), mT = new Matrix4(), q = new Quaternion(), e = new Euler(), v3 = new Vector3(), one = new Vector3()
  function compose(out, p, pivot) {
    // T(pivot) * T(pos) * R(rot) * S(scale) * T(-pivot)
    const [x, y, z] = p.pos.x, [rx, ry, rz] = p.rot.x, s = p.scale.x[0]
    q.setFromEuler(e.set(rx * D2R, ry * D2R, rz * D2R))
    out.compose(v3.set(pivot.x + x, pivot.y + y, pivot.z + z), q, one.set(s, s, s)).multiply(mT.makeTranslation(-pivot.x, -pivot.y, -pivot.z))
    return out
  }

  function add(slot, spec) {
    const scene = new Scene()
    const camera = new OrthographicCamera(-1, 1, 1, -1, 1, 8000)
    camera.position.set(0, 0, 4000)
    const key = new DirectionalLight(0xffffff, Math.PI)
    key.castShadow = true
    key.shadow.mapSize.set(1024, 1024)
    key.shadow.bias = -0.0004; key.shadow.normalBias = 1.2
    scene.add(key, key.target)
    const KEY = new Vector3(...(spec.light || [-0.45, 0.55, 0.72])).normalize()
    const view = { tilt: 20, roll: 0, yaw: -30, ...(spec.view || {}) }
    const parts = spec.parts.map((p) => {
      const b = buildPart(p, shared, lines, pal)
      b.objs.forEach((o) => scene.add(o))
      b.pose = pose()
      b.pivot = p.pivot ? new Vector3(...p.pivot) : b.c.clone()
      b.lit = false
      return b
    })
    const root = pose()
    const byId = Object.fromEntries(parts.map((p) => [p.id, p]))
    // every spring in the object, and every part's body (for the raycast), gathered once
    const springs = [...parts.map((x) => x.pose), root].flatMap((p) => [p.pos, p.rot, p.scale])
    const hitTargets = parts.map((p) => p.objs[0])
    const mObj = new Matrix4(), mPart = new Matrix4(), mPose = new Matrix4()
    let rect = slot.getBoundingClientRect()
    const centre = new Vector3(...(spec.center || [0, 0, 0]))
    const o = (ro) => ({ instant: still() || ro?.instant, stiffness: ro?.stiffness, damping: ro?.damping })
    const api = {
      el: slot, parts: byId,
      set(id, t, ro) { const p = byId[id].pose; if (t.pos) p.pos.to(t.pos, o(ro)); if (t.rot) p.rot.to(t.rot, o(ro)); if (t.scale != null) p.scale.to([t.scale], o(ro)); wake() },
      kick(id, t) { if (still()) return; const p = byId[id].pose; if (t.pos) p.pos.kick(t.pos); if (t.rot) p.rot.kick(t.rot); if (t.scale) p.scale.kick([t.scale]); wake() },
      root(t, ro) { if (t.pos) root.pos.to(t.pos, o(ro)); if (t.rot) root.rot.to(t.rot, o(ro)); if (t.scale != null) root.scale.to([t.scale], o(ro)); wake() },
      rootKick(t) { if (still()) return; if (t.pos) root.pos.kick(t.pos); if (t.rot) root.rot.kick(t.rot); if (t.scale) root.scale.kick([t.scale]); wake() },
      light(id, on) { for (const p of parts) if (p.id === id || (Array.isArray(id) && id.includes(p.id))) p.lit = on; wake() },
      hit(cx, cy) {
        const r = slot.getBoundingClientRect()
        ray.setFromCamera(ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), camera)
        const h = ray.intersectObjects(hitTargets, false)[0]
        return h ? parts[hitTargets.indexOf(h.object)].id : null
      },
      step(dt) {
        let moving = false
        for (const s of springs) if (s.step(dt)) moving = true
        return moving
      },
      dispose() { disposeScene(scene, key) },
      draw() {
        rect = slot.getBoundingClientRect()
        if (rect.bottom < 0 || rect.top > H || rect.right < 0 || rect.left > W || rect.width < 2) return
        const w = rect.width, h = rect.height
        // spanX x spanY (units the object needs across and up, as seen) fills a wide or tall slot; span is a square
        const s = (spec.spanX ? Math.min(w / spec.spanX, h / spec.spanY) : Math.min(w, h) / spec.span) * (spec.fill || 0.92)
        Object.assign(camera, { left: -w / 2, right: w / 2, top: h / 2, bottom: -h / 2 })
        camera.updateProjectionMatrix()
        mObj.makeScale(s, s, s)
          .multiply(mT.makeRotationZ(view.roll * D2R)).multiply(mT.makeRotationX(view.tilt * D2R)).multiply(mT.makeRotationY(view.yaw * D2R))
          .multiply(compose(m, root, centre))
          .multiply(mT.makeTranslation(-centre.x, -centre.y, -centre.z))
        key.position.copy(KEY).multiplyScalar(1500); key.target.position.set(0, 0, 0); key.target.updateMatrixWorld()
        const sc = key.shadow.camera, half = Math.max(w, h) * 0.75
        Object.assign(sc, { left: -half, right: half, top: half, bottom: -half, near: 400, far: 2600 }); sc.updateProjectionMatrix()
        for (const p of parts) {
          mPart.multiplyMatrices(mObj, p.local).multiply(compose(mPose, p.pose, p.pivot))
          const c = p.lit ? ACCENT : PAPER
          p.mat.userData.color.value.setRGB(c[0], c[1], c[2])
          for (const ob of p.objs) { ob.matrix.copy(mPart); ob.matrixWorldNeedsUpdate = true }
        }
        const x = rect.left, y = H - rect.bottom
        renderer.setViewport(x, y, w, h); renderer.setScissor(x, y, w, h); renderer.setScissorTest(true)
        renderer.render(scene, camera)
      },
    }
    views.push(api)
    wake()
    return api
  }
  const ray = new Raycaster(), ndc = new Vector2()

  function frame(now) {
    raf = 0
    if (document.hidden) return
    const dt = Math.min(0.033, last ? (now - last) / 1000 : 1 / 60)
    last = now
    let moving = false
    for (const v of views) if (v.step(dt)) moving = true
    renderer.setScissorTest(false); renderer.clear()
    for (const v of views) v.draw()
    if (moving) raf = requestAnimationFrame(frame); else last = 0
  }
  function wake() { if (!raf) raf = requestAnimationFrame(frame) }
  const onScroll = () => wake()
  addEventListener('scroll', onScroll, { passive: true })
  addEventListener('resize', resize)
  document.addEventListener('visibilitychange', wake)
  resize()
  return {
    canvas, add, wake, renderer,
    destroy() {
      cancelAnimationFrame(raf); removeEventListener('scroll', onScroll); removeEventListener('resize', resize)
      document.removeEventListener('visibilitychange', wake)
      for (const v of views) v.dispose()
      renderer.dispose(); renderer.forceContextLoss(); canvas.remove()
    },
  }
}
