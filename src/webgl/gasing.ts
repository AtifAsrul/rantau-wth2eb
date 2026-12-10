// The gasing beside the key facts: thrown in from the right, it lands spinning and precesses a little round its tip
// (scrolling faster spins it harder). Near the end of the facts it slows, wobbles wider, and lies down on its
// side on its point and widest ring, the way a peg top comes to rest. One piece; it never comes apart.
import { ScrollTrigger, scrollVelocity } from '../animations/scroll';
import { D2R } from '../vendor/animemake/kit/shapes.js';
import { Matrix4 } from 'three';
import { boxOf, near, onScreen, out3, span, type Act, type Thing } from './world';

const IDS = ['paku', 'badan', 'jalur', 'kepala'];
const SPIN = 560;  // degrees per second: fast enough to read as spinning, slow enough that the dots don't strobe
const TIP = -64;   // degrees it leans lying down: nail point and widest ring both on the ground (35 mm out, 72 mm up)
const C = 50;      // the spec's centre height above the tip (mm); tilting about the centre, this shift keeps the tip down

/** the shift that keeps the tip on the ground while the top leans `tilt` degrees */
const tipShift = (tilt: number) => { const a = tilt * D2R; return [-C * Math.sin(a), C * Math.cos(a) - C, 0]; };

export function gasing(thing: Thing): Act {
  const track = document.getElementById('facts')!;
  const slot = track.querySelector<HTMLElement>('[data-gasing-facts]')!;
  const seen = near(track);
  const enter = ScrollTrigger.create({ trigger: track, start: 'top bottom', end: 'top 30%' });
  const main = ScrollTrigger.create({ trigger: track, start: 'top top', end: 'bottom bottom' });
  thing.light('jalur', true); // the painted rings in red, like the wooden reference; the body stays paper
  // the taper faces away from the light and goes solid ink; the paint stays red on it (flat), so all five rings read
  thing.parts.jalur.mat.userData.flat.value = 1;

  let angle = 0, boost = 0;
  const obj = new Matrix4(), m = new Matrix4();

  return dt => {
    if (!seen()) return false;
    const sb = boxOf(slot);
    if (!onScreen(sb)) return false;
    const p = main.progress, e = out3(span(enter.progress, 0, 1));
    boost = Math.max(boost * Math.exp(-dt * 1.5), Math.min(900, Math.abs(scrollVelocity()) * 12));
    // it slows from 70% of the track, stalls, then lies down
    const slow = span(p, 0.7, 0.9), fall = out3(span(p, 0.88, 0.98));
    angle = (angle + (SPIN + boost) * (1 - slow * 0.85) * (1 - fall) * dt) % 360;
    // thrown in from off the right edge on a low arc
    const x = sb.x + (1 - e) * innerWidth * 0.6, y = sb.y - Math.sin(e * Math.PI) * innerHeight * 0.12;
    // precession: a small lean that circles round the tip, growing into the stall's wide wobble
    const ph = angle * D2R * 0.18, lean = (2 + boost / 400 + slow * 12) * (1 - fall);
    const tilt = Math.cos(ph) * lean + fall * TIP - (1 - e) * 30;
    // lying down, the long body would reach out past its slot from the nail point: slide it back so it rests centred
    const sh = tipShift(tilt); sh[0] *= 1 - fall;
    thing.frame(x, y, thing.fit(sb), [Math.sin(ph) * lean, 0, tilt], sh, obj);
    for (const id of IDS) thing.set(id, thing.seated(id, obj, [0, angle, 0], 0, m));
    return p < 0.98 || e < 1 ? true : 'still';
  };
}
