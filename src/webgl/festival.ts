// Festival Rantau's field in the 3D world, in the same toon look as the gasing and the tingkat. Scrolling the
// festival's track: the field turns in; its roofs (stall canopies, the stage roof, the tent roof, the kids' shade)
// lift on their axes; then five stops, one per zone, where the camera leans in and that zone lights red while its
// caption slams in beside it (animations/festival.ts); then everything settles and the field steps left for the
// zone list, where pointing at a zone lights it again. All of it is scroll position, so scrolling back rewinds it.
import { ScrollTrigger } from '../animations/scroll';
import { seamClip } from '../animations/seams';
import { Euler, Matrix4, Vector3 } from 'three';
import { boxOf, inOut, near, onScreen, span, type Act, type Thing } from './world';
import { FT, stopAt } from '../utils/festtime';
import { ROOFS, ZONES } from '../vendor/animemake/specs/festival.anime.js';

const D2R = Math.PI / 180;

export function festival(thing: Thing): Act {
  const track = document.querySelector<HTMLElement>('[data-f3]')!;
  const slot = track.querySelector<HTMLElement>('[data-fest-stage]')!;
  const seen = near(track);
  const main = ScrollTrigger.create({ trigger: track, start: 'top top', end: 'bottom bottom' });
  const ids = Object.keys(thing.parts);
  let hover = -1, dirty = true;
  // the zone list points at a zone (index, or -1 to let go)
  document.addEventListener('fest:zone', e => { hover = (e as CustomEvent<number>).detail; dirty = true; });

  const obj = new Matrix4(), m = new Matrix4(), v = new Vector3(), e = new Euler();
  const centre = thing.centre;

  return () => {
    if (!seen()) return false;
    const sb = boxOf(slot);
    if (!onScreen(sb)) return false;
    thing.clip = seamClip('festival');
    const p = main.progress;
    const { zone, k } = stopAt(p);
    const lift = inOut(span(p, FT.lift[0], FT.lift[1])) * (1 - inOut(span(p, FT.settle[0], FT.settle[1])));
    // in a stop the camera leans in on the zone for its middle and lets go at its ends
    const zoom = zone >= 0 ? inOut(span(k, 0, 0.3)) * (1 - inOut(span(k, 0.75, 1))) : 0;
    const focus = zone >= 0 ? zone : p >= FT.settle[0] ? hover : -1;
    const yaw = -30 + 60 * p;
    // lean in: move the field so the zone comes toward the middle of the stage, a little larger
    e.set(0, yaw * D2R, 0);
    const z = ZONES[Math.max(0, zone)].at;
    v.set(z[0] - centre.x, z[1] - centre.y, z[2] - centre.z).applyEuler(e).multiplyScalar(-zoom * 0.4);
    const s = thing.fit(sb, 0.9) * (1 + 0.28 * zoom);
    thing.frame(sb.x, sb.y, s, [0, yaw, 0], [v.x, v.y, v.z], obj);
    const lit = focus >= 0 ? ZONES[focus].parts : [];
    for (const id of ids) {
      const on = lit.includes(id);
      // the zone's own roof hops a little higher while it is the one being shown
      const l = ROOFS.includes(id) ? lift + (on ? 0.35 * Math.max(zoom, focus === hover ? 1 : 0) : 0) : 0;
      thing.set(id, thing.seated(id, obj, [0, 0, 0], l, m));
      thing.light(id, on);
    }
    if (dirty) { dirty = false; return true; }
    return 'still';
  };
}
