// The 3D kite (vendor/animemake/specs/kite.anime.js, built in a side session) flies wherever animations/kite.ts puts
// the drawn kite: same spot, same turn, plus the spec's own bank, yaw and wind flutter. Its string stays the drawn
// one, which knows who is holding it, so the 3D string part is hidden.
import { Matrix4 } from 'three';
import { gsap } from '../animations/scroll';
import { kitePose } from '../vendor/animemake/specs/kite.anime.js';
import { kiteState } from '../animations/kite';
import type { Act, Thing } from './world';

const ZERO = new Matrix4().makeScale(0, 0, 0);
const grow = gsap.parseEase('back.out(1.6)');

export function kite3d(thing: Thing): Act {
  const obj = new Matrix4(), m = new Matrix4();
  const centreDrop = -(thing.spec.center?.[1] ?? 0); // the spec centres on sail + string; we place the spar cross
  let t = 0;
  thing.light('bunga', true);
  return dt => {
    const k = kiteState;
    if (!k.size) return false;
    t += dt;
    // it grows in over the drawn kite as that one fades out (Kite.astro), instead of swapping in one frame
    const s = (k.size / 240) * 1.18 * grow(Math.min(1, t / 0.7));
    const pose = kitePose(t, { bank: k.bank, pitch: 8 * (1 - k.landed), flutter: 0.55 * (1 - k.landed) });
    const root = [pose.root[0], pose.root[1], pose.root[2] - k.rot];
    thing.frame(k.x, k.y + centreDrop * s, s, root, [0, 0, 0], obj);
    for (const id of ['layar', 'rangka', 'bunga']) thing.set(id, thing.seated(id, obj, pose.parts[id as 'layar'], 0, m));
    thing.set('tali', ZERO);
    return true;
  };
}
