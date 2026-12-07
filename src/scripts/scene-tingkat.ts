// The tingkat in 3D (from our whiteboard): press "Open the tingkat" and the carrier and lid lift off while the five
// tiers come apart, one highlight in each. Pointing at a highlight lights its tier; the stack turns a little as it
// scrolls past. Festival.astro owns the open state (the real button) and tells us with a 'tingkat' event.
import { getStage } from './stage';
import { syncGsap } from './scroll';

const GAP = 22; // spec units between tiers when open

export async function initTingkat(tk: HTMLElement) {
  const slot = tk.querySelector<HTMLElement>('[data-tk-slot]')!;
  const [stage, { default: spec, TIERS }, { ScrollTrigger }] = await Promise.all([
    getStage(),
    import('../vendor/animemake/specs/tingkat.anime.js'),
    syncGsap(),
  ]);
  tk.classList.add('tk-3d');
  const v = stage.add(slot, spec);
  const soft = { stiffness: 140, damping: 14 };

  const pose = (open: boolean, ro: object = soft) => {
    for (let i = 0; i < TIERS; i++) v.set(`t${i}`, { pos: [0, open ? (i - 2) * GAP : 0, 0], rot: [0, 0, open ? (i % 2 ? 2.5 : -2.5) : 0] }, ro);
    v.set('lid', { pos: [0, open ? 2 * GAP + 30 : 0, 0], rot: [open ? -12 : 0, 0, 0] }, ro);
    v.set('frame', { pos: [0, open ? 2 * GAP + 70 : 0, 0] }, ro);
    v.root({ scale: open ? 0.72 : 1, pos: [0, open ? -20 : 0, 0] }, ro); // open, it all still fits the slot
  };
  pose(!tk.classList.contains('closed'), { instant: true });
  tk.addEventListener('tingkat', e => { pose((e as CustomEvent<boolean>).detail); v.rootKick({ rot: [0, 160, 0] }); });

  // the drawing is a second way in to the same button
  slot.addEventListener('click', () => tk.querySelector<HTMLButtonElement>('[data-tk-btn]')!.click());

  // pointing at a highlight lights its tier (the top highlight is the top tier)
  tk.querySelectorAll<HTMLElement>('.tk-tiers > li').forEach((li, k) => {
    const id = `t${TIERS - 1 - k}`;
    li.addEventListener('pointerenter', () => { v.light(id, true); v.kick(id, { rot: [0, 0, 30] }); });
    li.addEventListener('pointerleave', () => v.light(id, false));
  });

  ScrollTrigger.create({ trigger: slot, start: 'top bottom', end: 'bottom top', onUpdate: s => v.root({ rot: [0, -35 + 70 * s.progress, 0] }) });
  ScrollTrigger.refresh();
}
