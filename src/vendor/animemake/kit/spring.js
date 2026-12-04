// A small damped spring over n numbers: snappy, with a touch of overshoot (drawn-animation timing).
export const SPRING = { stiffness: 260, damping: 18 } // settles in ~0.35 s

export class Spring {
  constructor(n, v = 0) { this.x = Array(n).fill(v); this.t = Array(n).fill(v); this.v = Array(n).fill(0); this.k = SPRING.stiffness; this.c = SPRING.damping }
  to(t, o = {}) { this.t = t.slice(); if (o.stiffness) this.k = o.stiffness; if (o.damping) this.c = o.damping; if (o.instant) { this.x = t.slice(); this.v.fill(0) } }
  kick(dv) { dv.forEach((d, i) => (this.v[i] += d)) }
  /** advance dt seconds; returns true while still moving */
  step(dt) {
    let moving = false
    for (let i = 0; i < this.x.length; i++) {
      const a = -this.k * (this.x[i] - this.t[i]) - this.c * this.v[i]
      this.v[i] += a * dt; this.x[i] += this.v[i] * dt
      if (Math.abs(this.v[i]) > 1e-3 || Math.abs(this.x[i] - this.t[i]) > 1e-3) moving = true
      else { this.x[i] = this.t[i]; this.v[i] = 0 }
    }
    return moving
  }
}
