// Kite preview: the spec on the site's own kit (views.js), turning and fluttering over the hero word.
// Build: node scratch/build-kite-preview.mjs  ->  scratch/kite-preview.html (self-contained).
import { createStage } from '../src/vendor/animemake/kit/views.js'
import spec, { kitePose } from '../src/vendor/animemake/specs/kite.anime.js'

// v5 palette (palette.js on the v5 branch); passed here so the preview matches whichever palette.js this branch has
const palette = { paper: '#F5F6FA', ink: '#0B1033', accent: '#B4182D' }
const stage = createStage({ palette, zIndex: 2 })
const v = stage.add(document.querySelector('[data-kite]'), spec)
v.light('bunga', true)

const $ = (id) => document.getElementById(id)
const ctl = { bank: $('bank'), pitch: $('pitch'), flutter: $('flutter'), turn: $('turn') }
const out = $('readout')
const t0 = performance.now()
function frame(now) {
  const t = (now - t0) / 1000, auto = ctl.turn.checked
  // auto: a slow full turn, banking side to side as it goes; sliders add to it
  const bank = +ctl.bank.value + (auto ? 22 * Math.sin(t * 0.7) : 0)
  const pitch = +ctl.pitch.value + (auto ? 6 * Math.sin(t * 0.45) : 0)
  const yaw = auto ? (t * 30) % 360 : 0
  const pose = kitePose(t, { bank, pitch, yaw, flutter: +ctl.flutter.value })
  v.root({ rot: pose.root }, { instant: true })
  for (const [id, rot] of Object.entries(pose.parts)) v.set(id, { rot }, { instant: true })
  out.textContent = `bank ${bank.toFixed(0)}°  pitch ${pitch.toFixed(0)}°  yaw ${yaw.toFixed(0)}°  flutter ${(+ctl.flutter.value).toFixed(2)}`
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
window.kite = { v, kitePose, ctl }
