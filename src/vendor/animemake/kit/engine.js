// animemake engine: draws a figure spec as a cel-shaded, ink-lined object and runs its scroll story.
// Fixed: a spec never touches this file. It is the Off the clock snare's engine with the object taken out.
//
//   orthographic camera, world units = CSS px; the object is posed (x, y, size) by the page's layout()
//   toon shading, three colours only: lit = paper, half-lit = ink screentone on paper (45 degrees), unlit = ink;
//     the key light's shadow map goes through the same bands (hard cast shadows); a paper rim light on the side
//     away from the key draws the silhouette where the ink band meets the ink page
//   ink line = an inverted hull pushed out in screen space, brush weight 0.7x to 1.3x along the part, drawn on a
//     wider paper hull (the manga "white gap") so every part keeps an edge against the page and the parts behind
//   one anime.js timeline, never played, seeked from scroll: 0..1000 the object rises from under the title into
//     the story; then 1000 per step: the step's part lifts off its seat, flies and turns to land flat and face-on
//     beside its text (a small overshoot), lies still from T.land to T.leave, flies home and settles. A page maps
//     each step's text hold onto T.land..T.leave with its anchors, so the part is still for exactly as long as the
//     text is.
//
// mount(canvas, { spec, reduce, layout, onReady, onLand, impactGap }) -> { refresh, pick, hit, hitTest, pose, destroy }
//   reduce: a boolean, or a function read on every frame (so a page's Motion off can change while it is open)
//   layout() -> { anchors: [[scrollY, t], ...], intro: {x, y, size}, story: {x, y, size}, land: [{x, y, w, h, rz?, follow?}] }
//   (rz: an extra turn, in degrees, in the screen plane for that landing; follow: an element whose top the box's
//   y is measured from. Under reduced motion nothing flies: the picked part lies on its box and rides with that
//   element, so a text that scrolls keeps its face under it)
//   A step with `face: { shape: 'rect' | 'disc' | 'hole', w, h, pad }` (w, h in part units as landed; a disc or
//   hole uses w as its diameter; optional `at`: the face's centre in part units, if not the part's; optional `fill`: a
//   diameter, in part units, inked flat while the face is landed, so a hole shows the ink page through it even
//   where it lies over the rest of the object) lands UNDER its land box instead of inside it: scaled so that face covers the box
//   (plus pad px), and as it settles its cel bands ease to one flat paper colour, its ink details go and the accent
//   cools to paper, so text set over it reads cleanly. onLand(id, k) reports how readable each step's text is (0..1):
//   above 0 only while its part lies still, flat and paper on its box (from T.land to T.leave, by both the drawn
//   time and the scroll), so text shown by it never sits on a part in flight or on the accent.
// Events: 'animemake:pick' (detail: part id or null) paints that part in the accent; 'animemake:wake' redraws.
import { CircleGeometry, DirectionalLight, LinearSRGBColorSpace, Matrix4, Mesh, OrthographicCamera, PCFShadowMap, Quaternion, Raycaster, Scene, Vector2, Vector3, WebGLRenderer } from 'three'
import { createTimeline } from 'animejs/timeline'
import { D2R } from './shapes.js'
import { PALETTE, buildPart, disposeScene, lineSet, rgb, sharedUniforms } from './look.js'
import { Spring } from './spring.js'

export const T = { intro: 1000, beat: 1000, land: 330, leave: 680 }
const FADE = 40 // the text's fade at each end of the hold, in timeline units

export function mount(canvas, { spec, reduce = false, layout, onReady, onLand, impactGap = 500, events = {} }) {
  const still = typeof reduce === 'function' ? reduce : () => reduce
  const EV = { pick: 'animemake:pick', wake: 'animemake:wake', ...events }
  const pal = { ...PALETTE, ...(spec.palette || {}) }
  const PAPER = rgb(pal.paper), ACCENT = rgb(pal.accent), INK = rgb(pal.ink)
  const view = { tilt: 27, roll: -7, yaw: -30, spin: 12, turn: 24, ...(spec.view || {}) }
  const ORDER = spec.steps.map((s) => s.part)
  const FACE = spec.steps.map((s) => s.face || null)
  const landed = {}
  const TOTAL = T.intro + ORDER.length * T.beat
  const span = spec.span, centre = spec.center || [0, 0, 0], maxZoom = spec.maxZoom || 2.4

  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' })
  // three rebuilds its programs and buffers when a lost context comes back; it only needs a frame to draw
  const onRestored = () => wake()
  canvas.addEventListener('webglcontextrestored', onRestored)
  renderer.outputColorSpace = LinearSRGBColorSpace // the palette is written as it is, no sRGB conversion
  renderer.setClearColor(0x000000, 0)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  const small = () => innerWidth < 600
  const scene = new Scene()
  const camera = new OrthographicCamera(-1, 1, 1, -1, 1, 8000)
  camera.position.set(0, 0, 4000)
  const key = new DirectionalLight(0xffffff, Math.PI)
  key.castShadow = true
  key.shadow.mapSize.set(small() ? 1024 : 2048, small() ? 1024 : 2048)
  key.shadow.bias = -0.0004
  key.shadow.normalBias = 1.2
  scene.add(key, key.target)
  const KEY_DIR = new Vector3(...(spec.light || [-0.45, 0.55, 0.72])).normalize()

  const shared = sharedUniforms(pal, spec.grain || 1)
  const lines = lineSet(shared, pal)
  const parts = []
  const hitTargets = [] // each part's body, for the raycast
  const setup = (p) => {
    const part = buildPart(p, shared, lines, pal)
    part.liftLen = Math.hypot(...part.lift)
    part.idx = ORDER.indexOf(part.id)
    part.objs.forEach((o) => scene.add(o)); parts.push(part); hitTargets.push(part.objs[0])
    const face = FACE[part.idx]
    if (face?.fill) part.fillMesh = fillOf(face, part, lines.flat)
  }
  // an ink disc in the face's plane (the one the landing turns to the camera), drawn with the part
  const fillOf = (face, part, mat) => {
    const centre = face.at ? new Vector3(...face.at) : part.c
    const geo = new CircleGeometry(face.fill / 2, 72).applyQuaternion(part.qLand.clone().invert()).translate(centre.x, centre.y, centre.z)
    const m = new Mesh(geo, mat)
    m.matrixAutoUpdate = false; m.frustumCulled = false; m.visible = false
    scene.add(m)
    return m
  }
  const pause = () => new Promise((r) => setTimeout(r, 0))
  let ready = false

  const st = { intro: 0 }
  ORDER.forEach((id) => Object.assign(st, { [id + 'L']: 0, [id + 'F']: 0, [id + 'f']: 0, [id + 'l']: 0 }))
  const tl = createTimeline({ autoplay: false })
  tl.add(st, { intro: 1, duration: T.intro, ease: 'inOutCubic' }, 0)
  ORDER.forEach((id, i) => {
    const s = T.intro + i * T.beat
    tl.add(st, { [id + 'L']: 1, duration: 110, ease: 'outQuad' }, s)
      .add(st, { [id + 'F']: 1, duration: 260, ease: 'outBack(1.15)' }, s + 70)
      .add(st, { [id + 'f']: 1, duration: 230, ease: 'inOutCubic' }, s + 680)
      .add(st, { [id + 'l']: 1, duration: 110, ease: 'inQuad' }, s + 890)
  })

  // hit(): the whole object squashes on a spring (x, y, z scale) and, once in a while, one impact frame (paper and
  // ink swap for ~60 ms, at most once per impactGap ms, twice a second by default: never a strobe). Reduced
  // motion: neither.
  const squash = new Spring(3, 1)
  let impactUntil = 0, lastImpact = -1e9
  const ray = new Raycaster(), ndc = new Vector2()
  let L = null, W = 1, Hh = 1, picked = null, raf = 0, visible = true, dirty = true
  let tTarget = 0, tNow = 0, spin = 0, lastT = 0, lastDraw = 0
  const coarse = matchMedia('(pointer: coarse)').matches

  function resize() {
    W = canvas.clientWidth || innerWidth; Hh = canvas.clientHeight || innerHeight
    const dpr = Math.min(small() ? 1.5 : 2, devicePixelRatio || 1)
    renderer.setPixelRatio(dpr)
    renderer.setSize(W, Hh, false)
    Object.assign(camera, { left: -W / 2, right: W / 2, top: Hh / 2, bottom: -Hh / 2 })
    camera.updateProjectionMatrix()
    shared.uRes.value = [W * dpr, Hh * dpr]
    shared.uPitch.value = (small() ? 4 : 5) * dpr
    shared.uWidth.value = (small() ? 1.6 : 2.2) * dpr
    L = layout()
    onScroll()
    dirty = true
  }
  const toWorld = (x, y) => [x - W / 2, Hh / 2 - y]
  const mapScroll = (y) => {
    const a = L.anchors
    if (y <= a[0][0]) return a[0][1]
    for (let i = 1; i < a.length; i++) if (y <= a[i][0]) { const [y0, t0] = a[i - 1], [y1, t1] = a[i]; return t0 + (t1 - t0) * (y - y0) / Math.max(1, y1 - y0) }
    return a[a.length - 1][1]
  }
  function onScroll() { if (!L) return; tTarget = mapScroll(scrollY); wake() }

  const mObj = new Matrix4(), mTmp = new Matrix4(), qTmp = new Quaternion(), qA = new Quaternion(), vA = new Vector3(), sTmp = new Vector3()
  const qRz = new Quaternion(), Z_AXIS = new Vector3(0, 0, 1)
  const vLift = new Vector3(), vB = new Vector3(), mPart = new Matrix4(), mBack = new Matrix4()
  const lerp = (a, b, k) => a + (b - a) * k
  const ramp = (x, a, b) => Math.max(0, Math.min(1, (x - a) / (b - a)))
  // how readable step idx's text is at time t: none outside its hold, a short fade at each end of it
  const hold = (t, idx) => { const loc = t - (T.intro + idx * T.beat); return Math.min(ramp(loc, T.land, T.land + FADE), 1 - ramp(loc, T.leave - FADE, T.leave)) }
  const pose = { x: 0, y: 0, size: 1 }, col = [0, 0, 0]
  function draw(render = true) {
    const reduce = still()
    const k = reduce ? (tTarget >= T.intro ? 1 : 0) : st.intro
    pose.x = lerp(L.intro.x, L.story.x, k); pose.y = lerp(L.intro.y, L.story.y, k); pose.size = lerp(L.intro.size, L.story.size, k)
    const s = pose.size / span
    const [wx, wy] = toWorld(pose.x, pose.y)
    const yaw = view.yaw + (1 - k) * spin + (reduce ? 0 : (tNow / TOTAL) * view.turn)
    mObj.makeTranslation(wx, wy, 0).multiply(mTmp.makeScale(s * squash.x[0], s * squash.x[1], s * squash.x[2]))
      .multiply(mTmp.makeRotationZ(view.roll * D2R)).multiply(mTmp.makeRotationX(view.tilt * D2R)).multiply(mTmp.makeRotationY(yaw * D2R))
      .multiply(mTmp.makeTranslation(-centre[0], -centre[1], -centre[2]))
    key.position.set(wx, wy, 0).addScaledVector(KEY_DIR, 1500)
    key.target.position.set(wx, wy, 0)
    key.target.updateMatrixWorld()
    const sc = key.shadow.camera, half = pose.size * 0.72
    Object.assign(sc, { left: -half, right: half, top: half, bottom: -half, near: 400, far: 2600 })
    sc.updateProjectionMatrix()
    for (const p of parts) {
      const idx = p.idx
      const lies = reduce && picked === p.id && k === 1 ? 1 : 0 // reduced motion: the part simply lies flat
      const lift = idx < 0 || reduce ? 0 : st[p.id + 'L'] * (1 - st[p.id + 'l'])
      const fly = idx < 0 ? 0 : reduce ? lies : st[p.id + 'F'] * (1 - st[p.id + 'f'])
      mPart.multiplyMatrices(mObj, p.local)
      if (lift || fly) {
        const c = FACE[idx]?.at ? vB.set(...FACE[idx].at) : p.c // a face lands its own centre on the box
        vA.copy(c).applyMatrix4(mPart)
        const cx = c.x, cy = c.y, cz = c.z
        const ll = p.liftLen
        if (ll) vA.add(vLift.set(...p.lift).transformDirection(mObj).multiplyScalar(ll * s * lift))
        mPart.decompose(sTmp, qA, sTmp)
        const land = L.land[idx], face = FACE[idx]
        const pad = face ? face.pad ?? 28 : 0
        const side = Math.abs(land.rz || 0) === 90 // the layout may turn a landed part a quarter in the screen plane
        const fw = face && side ? face.h : face?.w, fh = face && side ? face.w : face?.h
        const fit = !face ? Math.min(land.w / p.flatW, land.h / p.flatH, s * maxZoom)
          : face.shape === 'rect' ? Math.max((land.w + 2 * pad) / fw, (land.h + 2 * pad) / fh)
            : (Math.hypot(land.w, land.h) + 2 * pad) / face.w
        const [bx, by] = toWorld(land.x, land.y + (reduce && land.follow ? land.follow.getBoundingClientRect().top : 0))
        vB.set(bx, by, 900)
        const f = Math.max(0, fly), fr = Math.min(1, f)
        const pos = vA.lerp(vB, f)
        pos.z += Math.sin(Math.PI * fr) * 500
        qTmp.slerpQuaternions(qA, land.rz ? qRz.setFromAxisAngle(Z_AXIS, land.rz * D2R).multiply(p.qLand) : p.qLand, fr)
        const sc2 = lerp(s, fit, f)
        mPart.compose(pos, qTmp, sTmp.set(sc2, sc2, sc2)).multiply(mBack.makeTranslation(-cx, -cy, -cz))
      }
      // a face step settles into a clean paper surface over the last 15% of its flight, and lifts back out of it
      const face = idx < 0 ? null : FACE[idx]
      const kl = face ? Math.max(0, Math.min(1, (Math.min(1, fly) - 0.85) / 0.15)) : 0
      p.mat.userData.flat.value = kl
      if (p.objs[3]) p.objs[3].visible = kl < 0.5
      if (p.fillMesh) { p.fillMesh.visible = kl >= 0.5; p.fillMesh.matrix.copy(mPart); p.fillMesh.matrixWorldNeedsUpdate = true }
      const accent = picked === p.id ? 1 - kl : 0
      for (let i = 0; i < 3; i++) col[i] = PAPER[i] + (ACCENT[i] - PAPER[i]) * accent
      p.mat.userData.color.value.setRGB(col[0], col[1], col[2])
      // the text reads only on a part that lies still and flat: under motion, by the drawn time and by the scroll
      // (the drawing trails the scroll a little, the text doesn't); under reduced motion, whenever the part lies
      const read = idx < 0 ? 0 : reduce ? lies : kl * Math.min(hold(tNow, idx), hold(tTarget, idx))
      if (idx >= 0 && landed[p.id] !== read) { landed[p.id] = read; onLand?.(p.id, read) }
      for (const o of p.objs) { o.matrix.copy(mPart); o.matrixWorldNeedsUpdate = true }
    }
    const flip = performance.now() < impactUntil, ink = flip ? PAPER : INK, paper = flip ? INK : PAPER
    shared.uInk.value.setRGB(ink[0], ink[1], ink[2]); shared.uPaper.value.setRGB(paper[0], paper[1], paper[2])
    if (render) renderer.render(scene, camera)
  }

  function frame(now) {
    raf = 0
    if (!ready || !visible || document.hidden || !L) return
    const dt = Math.min(64, lastT ? now - lastT : 16)
    lastT = now
    const reduce = still()
    const squashing = squash.step(dt / 1000) || now < impactUntil + 20
    const settling = Math.abs(tTarget - tNow) > 0.5 || squashing
    const spinning = !reduce && view.spin > 0 && tNow < T.intro * 0.98
    if (coarse && !settling && !dirty && spinning && now - lastDraw < 32) { raf = requestAnimationFrame(frame); return } // phones: idle turn at 30fps
    lastDraw = now
    tNow = reduce || !settling ? tTarget : tNow + (tTarget - tNow) * (1 - Math.exp(-dt / 110))
    if (spinning) spin = (spin + dt * view.spin / 1000) % 360
    if (!reduce) tl.seek(tNow)
    draw()
    dirty = false
    if (settling || spinning) raf = requestAnimationFrame(frame)
  }
  function wake() { dirty = true; if (!raf) { lastT = 0; raf = requestAnimationFrame(frame) } }

  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) wake() })
  io.observe(canvas.parentElement || canvas)
  const onPick = (e) => { picked = e.detail || null; wake() }
  const onVis = () => { if (!document.hidden) wake() }
  addEventListener('scroll', onScroll, { passive: true })
  addEventListener('resize', resize)
  addEventListener(EV.pick, onPick)
  addEventListener(EV.wake, wake)
  document.addEventListener('visibilitychange', onVis)
  ;(async () => {
    // one part per task, then shaders compile off the main thread where the browser can: no long task
    for (const p of spec.parts) { setup(p); await pause() }
    resize()
    draw(false)
    await pause()
    if (renderer.compileAsync) await renderer.compileAsync(scene, camera).catch(() => {})
    ready = true
    onReady?.()
    wake()
  })()
  function hit(strength = 1) {
    if (still() || !ready) return false
    squash.kick([2.2 * strength, -3.4 * strength, 2.2 * strength])
    const now = performance.now()
    let impact = false
    if (now - lastImpact > impactGap) { lastImpact = now; impactUntil = now + 60; impact = true }
    wake()
    return impact // true when this hit drew an impact frame: the page can flash its own background with it
  }
  /** the part id under a client point (the canvas's own coordinates), or null */
  function hitTest(cx, cy) {
    if (!ready) return null
    const r = canvas.getBoundingClientRect()
    ray.setFromCamera(ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), camera)
    const h = ray.intersectObjects(hitTargets, false)[0]
    return h ? parts[hitTargets.indexOf(h.object)].id : null
  }
  return {
    refresh: resize, hit, hitTest,
    pick: (id) => onPick({ detail: id }),
    /** where the whole object is drawn now, in the canvas's px: { x, y, size } (a copy) */
    pose: () => ({ ...pose }),
    destroy() {
      io.disconnect(); cancelAnimationFrame(raf)
      removeEventListener('scroll', onScroll); removeEventListener('resize', resize)
      removeEventListener(EV.pick, onPick); removeEventListener(EV.wake, wake)
      document.removeEventListener('visibilitychange', onVis)
      canvas.removeEventListener('webglcontextrestored', onRestored)
      disposeScene(scene, key)
      renderer.dispose(); renderer.forceContextLoss()
    },
  }
}
