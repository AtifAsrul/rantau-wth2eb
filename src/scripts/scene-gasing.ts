// The gasing scene (from our whiteboard): About holds still (a sticky stage in a taller track, not a GSAP pin, so
// nothing shifts) while you scroll. The gasing hangs ready on its string at the right, is thrown in with the string trailing, lands and spins; the key facts fly out of it to their places; the chapters are written
// in; then it slows, wobbles and tips onto its side. Scroll back and it all runs backwards.
import { syncGsap } from './scroll';
import { getStage } from './stage';

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const out3 = (t: number) => 1 - (1 - t) ** 3;
const TIP = -38;       // degrees it leans when it lies on its band
const C = 33;          // the spec's centre height (mm); the tilt pivots there, so the tip is held still

export async function initGasing(root: HTMLElement) {
  const slot = root.querySelector<HTMLElement>('[data-gasing]')!;
  const string = root.querySelector<SVGPathElement>('[data-string]')!;
  const facts = [...root.querySelectorAll<HTMLElement>('[data-fact]')];
  const chapters = root.querySelector<HTMLElement>('[data-chapters]')!;
  const track = root.parentElement!;
  const [{ ScrollTrigger }, stage, { default: spec }] = await Promise.all([
    syncGsap(),
    getStage(),
    import('../vendor/animemake/specs/gasing.anime.js'),
  ]);
  const v = stage.add(slot, spec);
  slot.querySelector<HTMLElement>('.g2d')!.style.visibility = 'hidden';
  const parts = Object.keys(v.parts);
  const now = { instant: true };

  // where each fact starts: on the gasing's centre
  let from: [number, number][] = [];
  const measure = () => {
    const s = slot.getBoundingClientRect(), cx = s.left + s.width / 2, cy = s.top + s.height / 2;
    from = facts.map(f => { f.style.transform = ''; const r = f.getBoundingClientRect(); return [cx - (r.left + r.width / 2), cy - (r.top + r.height / 2)]; });
  };

  let p = 0, angle = 0, last = 0, raf = 0, alive = false;
  const omega = () => (p < 0.12 ? 0.6 : 1 - span(p, 0.5, 0.86)) * 2600; // degrees per second, dying away to a stall

  function draw() {
    // the throw: from hanging ready at the right, high, an arc down into the slot; the string trails back to the edge
    const t = out3(span(p, 0, 0.16));
    const w = root.clientWidth, h = root.clientHeight;
    const dx = (1 - t) * w * 0.3, dy = -(1 - t) * (1 - t) * h * 0.28;
    slot.style.transform = `translate(${dx}px, ${dy}px) rotate(${(1 - t) * 40}deg)`;
    const s = slot.getBoundingClientRect(), r = root.getBoundingClientRect();
    const gx = s.left - r.left + s.width / 2, gy = s.top - r.top + s.height * 0.42;
    const slack = span(p, 0.12, 0.24); // after it lands the string drops away
    if (slack < 1) {
      const ex = w + 20, ey = h * 0.12 + slack * h * 0.6;
      string.setAttribute('d', `M${gx} ${gy}Q${(gx + ex) / 2} ${Math.min(gy, ey) - 60 * (1 - t) + slack * 140} ${ex} ${ey}`);
      string.style.opacity = String(1 - slack);
    } else string.setAttribute('d', '');

    // facts fly out of the gasing one after another, then the chapters are written in
    facts.forEach((f, i) => {
      const k = out3(span(p, 0.2 + i * 0.07, 0.3 + i * 0.07)), [fx, fy] = from[i] ?? [0, 0];
      f.style.transform = `translate(${fx * (1 - k)}px, ${fy * (1 - k)}px) scale(${0.2 + 0.8 * k}) rotate(${(1 - k) * -20}deg)`;
      f.style.opacity = String(k);
    });
    const ch = span(p, 0.6, 0.72);
    chapters.style.clipPath = `inset(0 ${100 - ch * 100}% 0 0)`;

    // the stall: a growing wobble, then it tips over onto its band (the tilt is held about the tip)
    const stall = span(p, 0.78, 0.86), fall = out3(span(p, 0.86, 0.97));
    const wob = stall * 9 * Math.sin(angle * Math.PI / 180 * 0.35) * (1 - fall);
    const tilt = wob + fall * TIP, a = tilt * Math.PI / 180;
    v.root({ rot: [0, 0, tilt], pos: [-C * Math.sin(a), C * Math.cos(a) - C, 0] }, now);
    for (const id of parts) v.set(id, { rot: [0, angle, 0] }, now);
  }

  function frame(ts: number) {
    const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0;
    last = ts;
    angle = (angle + omega() * dt) % 3600;
    draw();
    raf = alive ? requestAnimationFrame(frame) : 0;
  }
  const run = (on: boolean) => { alive = on; if (on && !raf) { last = 0; raf = requestAnimationFrame(frame); } };

  measure();
  track.classList.add('run'); // the track grows by the scene's scroll length only now the scene runs
  ScrollTrigger.create({
    trigger: track, start: 'top top', end: 'bottom bottom', scrub: true,
    onUpdate: self => { p = self.progress; if (!alive) draw(); },
    onToggle: self => run(self.isActive),
    onRefreshInit: () => { facts.forEach(f => (f.style.transform = '')); slot.style.transform = ''; },
    onRefresh: self => { measure(); p = self.progress; draw(); },
  });
  ScrollTrigger.refresh();
  draw();
}
