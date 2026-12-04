// Five animemake ink props on one WebGL canvas (src/vendor/animemake). Loaded on idle once a
// prop slot is near; each view is built when its slot comes within ~1.5 screens.
import { createStage } from '../vendor/animemake/kit/views.js'
import { PALETTE } from '../vendor/animemake/specs/palette.js'
import gasing from '../vendor/animemake/specs/gasing.anime.js'
import wau from '../vendor/animemake/specs/wau-bulan.anime.js'
import kompang from '../vendor/animemake/specs/kompang.anime.js'
import tingkat from '../vendor/animemake/specs/tingkat.anime.js'
import teh, { LIP, FOOT } from '../vendor/animemake/specs/teh-tarik.anime.js'

const mq = matchMedia('(prefers-reduced-motion: reduce)')
const reduce = () => mq.matches
const stage = createStage({ reduce, zIndex: 4, palette: PALETTE })
const say = (name, text) => { const el = document.querySelector(`[data-status="${name}"]`); if (el) el.textContent = text }

// what each prop does once its view exists
const WIRE = {
  gasing: { spec: gasing, setup(v) {
    let spin = 0
    const ids = Object.keys(v.parts)
    const flick = (power = 1) => {
      spin += 720 * power
      for (const id of ids) { v.set(id, { rot: [0, spin, 0] }, { stiffness: 6, damping: 4 }); v.kick(id, { rot: [30 * power, 0, -22 * power] }) }
      say('gasing', power > 1.4 ? 'A hard flick: it hums.' : 'Spinning on its steel tip.')
    }
    return { press: () => flick(1), flick }
  } },
  'wau-bulan': { spec: wau, setup(v) {
    let side = 1
    return { press() {
      side = -side
      v.root({ rot: [0, 9 * side, 14 * side] }, { stiffness: 40, damping: 5 })
      v.kick('tail', { rot: [0, 0, -90 * side] })
      v.kick('bow', { rot: [40, 0, 0] })
      setTimeout(() => v.root({ rot: [0, 0, 0] }, { stiffness: 30, damping: 4 }), 650)
      say('wau-bulan', side > 0 ? 'Banking left on the wind.' : 'Banking right on the wind.')
    } }
  } },
  kompang: { spec: kompang, setup(v, slot) {
    let n = 0
    return { press() {
      for (const id of ['frame', 'head', 'tacks']) v.kick(id, { rot: [0, 0, -160] })
      v.kick('head', { pos: [0, -40, 0] })
      v.light('head', true); setTimeout(() => v.light('head', false), 140)
      if (!reduce()) { slot.classList.remove('flash'); void slot.offsetWidth; slot.classList.add('flash') }
      const members = [...document.querySelectorAll('.member')]
      members.forEach(m => m.classList.remove('is-lit'))
      const next = members[n % members.length]
      if (next) { next.classList.add('is-lit'); next.scrollIntoView({ block: 'nearest', behavior: reduce() ? 'auto' : 'smooth' }) }
      say('kompang', `${['Pak!', 'Bung!', 'Pak-pak!'][n % 3]} Meet ${next?.querySelector('h3')?.textContent ?? 'the team'}.`)
      n++
    } }
  } },
  tingkat: { spec: tingkat, setup(v, slot, btn) {
    let open = false
    const LIFT = { tier1: 0, tier2: 8, tier3: 16, lid: 22, frame: 26, handle: 26 }
    const TILT = { tier1: 0, tier2: 3, tier3: -3, lid: 4 }
    return { press() {
      open = !open
      Object.entries(LIFT).forEach(([id, y], i) => setTimeout(() => v.set(id, {
        pos: [0, open ? y : 0, 0],
        rot: id === 'handle' ? [open ? 0 : -80, 0, 0] : [0, 0, open ? (TILT[id] || 0) : 0],
      }, { stiffness: 170, damping: 13 }), reduce() ? 0 : (open ? 5 - i : i) * 45))
      btn.setAttribute('aria-pressed', String(open)); btn.textContent = open ? 'Stack the tiers' : 'Open the tiers'
      say('tingkat', open ? 'Tiers apart: nasi, sayur, lauk.' : 'Stacked and clamped.')
    }, init() { v.set('handle', { rot: [-80, 0, 0] }, { instant: true }) } }
  } },
  'teh-tarik': { spec: teh, setup(v, slot) {
    const D = [LIP[0] - FOOT[0], LIP[1] - FOOT[1]]
    v.light(['stream', 'tea'], true)
    const pull = (s, ro) => {
      v.set('stream', { scale: s }, ro)
      v.set('jug', { pos: [(s - 1) * D[0], (s - 1) * D[1], 0], rot: [0, 0, -(s - 1) * 14] }, ro)
    }
    const TRACK = { stiffness: 420, damping: 32 }, BACK = { stiffness: 90, damping: 9 }
    let drag = null
    slot.addEventListener('pointerdown', (e) => { drag = e.clientY; slot.setPointerCapture(e.pointerId) })
    slot.addEventListener('pointermove', (e) => { if (drag != null) pull(Math.min(1.6, Math.max(1, 1 + (drag - e.clientY) / 160)), TRACK) })
    const end = () => { if (drag == null) return; drag = null; pull(1, BACK); v.kick('tea', { scale: 0.6 }); say('teh-tarik', 'Poured. Frothy on top.') }
    slot.addEventListener('pointerup', end); slot.addEventListener('pointercancel', end)
    return { press() {
      pull(1.6, { stiffness: 60, damping: 11 }); say('teh-tarik', 'Pulling the tea long…')
      setTimeout(() => { pull(1, BACK); v.kick('tea', { scale: 0.6 }); say('teh-tarik', 'Poured. Frothy on top.') }, reduce() ? 0 : 900)
    } }
  } },
}


export function initProps() {
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue
      io.unobserve(e.target)
      const name = e.target.dataset.prop, w = WIRE[name], btn = document.querySelector(`[data-press="${name}"]`)
      if (!w || !btn) continue
      const v = stage.add(e.target, w.spec)
      const ctl = w.setup(v, e.target, btn)
      ctl.init?.()
      btn.disabled = false
      btn.onclick = ctl.press
      if (name === 'gasing') {
        // a horizontal flick across the slot spins it; harder flick, more turns
        let x0 = 0, t0 = 0
        e.target.addEventListener('pointerdown', (ev) => { x0 = ev.clientX; t0 = ev.timeStamp })
        e.target.addEventListener('pointerup', (ev) => { const vx = Math.abs(ev.clientX - x0) / Math.max(16, ev.timeStamp - t0); if (vx > 0.3) ctl.flick(Math.min(2, vx)) })
      }
    }
  }, { rootMargin: '150% 0px' })
  document.querySelectorAll('[data-prop]').forEach((el) => io.observe(el))
}
