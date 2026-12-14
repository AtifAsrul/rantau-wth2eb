// The committee as a kite line: eight layang-layang flown from one spool, each with a member's face on its sail.
// The kites fan out round the hand on their own rays (long and short strings in turn), so no string ever crosses
// another kite. Everything moves on the 10 fps clock (tempo.ts): the kites launch one by one off the spool when the
// section comes on screen, then sway in the wind, each on its own phase, strings sagging, tails flicking.
// Point at a kite (or at a name in the row under it, or tab to it): it tugs up, its string goes taut and red, and the
// readout says who it is. Click it to open that person's page (the same dialog as the row).
// Wide screens with motion only; phones and reduced motion keep the portrait cards.
import { onTen } from './tempo';
import { onScreen } from '../utils/motion';

type Person = { id: string; name: string; role: string; from: string; art: string };
const NS = 'http://www.w3.org/2000/svg';
const W = 1200, H = 720, HAND = [600, 690];
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const outBack = (t: number, k = 1.5) => 1 + (k + 1) * (t - 1) ** 3 + k * (t - 1) ** 2;

export function initKiteLine() {
  const root = document.querySelector<HTMLElement>('[data-kiteline]');
  const section = document.getElementById('committee');
  if (!root || !section || !matchMedia('(min-width: 900px)').matches) return;
  const people: Person[] = JSON.parse(root.querySelector('[data-kl-people]')!.textContent!);
  const stage = root.querySelector<HTMLElement>('[data-kl-stage]')!;
  const read = root.querySelector<HTMLElement>('[data-kl-read]')!;
  const idleText = read.innerHTML;
  const rows = [...section.querySelectorAll<HTMLButtonElement>('[data-member]')];
  root.hidden = false;
  section.classList.add('kl-on');

  // each kite on its own ray from the hand: a fan of 140°, long and short strings in turn. The President flies the
  // highest kite in the middle, the rest fan out from them in order
  const N = people.length;
  const ray = (j: number) => {
    const a = (-70 + (140 * j) / (N - 1)) * Math.PI / 180, r = j % 2 ? 560 : 380;
    return { a, x: HAND[0] + Math.sin(a) * r, y: HAND[1] - Math.cos(a) * r };
  };
  const order = [3, 4, 2, 5, 1, 6, 0, 7]; // person i flies on ray order[i]
  const slots = people.map((_, i) => ({ ...ray(order[i] ?? i), ph: i * 1.7 }));

  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const strings = people.map(() => `<path class="kl-str"/>`).join('');
  const kites = people.map((p, i) => `
    <g class="kl-kite" data-k="${i}"><g data-pose>
      <path class="kl-tail" data-tail/>
      <path class="kl-sail" d="M0 -84L64 -12L0 98L-64 -12Z"/>
      <path class="kl-half" d="M0 -84L64 -12H-64Z"/>
      <path class="kl-spar" d="M0 -84V98M-64 -12C-30 -20 30 -20 64 -12"/>
      <circle class="kl-disc" cx="0" cy="12" r="38"/>
      <g class="kl-face" transform="translate(-34 -22)">${p.art.replace('<svg', '<svg width="68" height="68"')}</g>
    </g></g>`).join('');
  // the spool in the hand: a gelendong of string, the line wound round it
  const spool = `<g transform="translate(${HAND[0]} ${HAND[1]})">
    <rect class="kl-hand" x="-34" y="-12" width="68" height="26" rx="6"/>
    <path class="kl-spar" d="M-24 -12V14M-12 -12V14M0 -12V14M12 -12V14M24 -12V14"/>
    <path class="kl-hand" d="M-46 -18H-34V20H-46ZM34 -18H46V20H34Z"/>
  </g>`;
  svg.innerHTML = `<g>${strings}</g>${kites}${spool}`;
  stage.append(svg);

  const strEls = [...svg.querySelectorAll<SVGPathElement>('.kl-str')];
  const kiteEls = [...svg.querySelectorAll<SVGGElement>('.kl-kite')];
  const poses = kiteEls.map(k => k.querySelector<SVGGElement>('[data-pose]')!);
  const tails = kiteEls.map(k => k.querySelector<SVGPathElement>('[data-tail]')!);

  let hot: number | null = null, f = 0, launched = -1;
  const draw = () => {
    slots.forEach((s, i) => {
      // launch: each kite climbs off the spool along its ray, two frames after the one before
      const t = launched < 0 ? 0 : clamp((f - launched - i * 2) / 9), e = outBack(t);
      const lift = hot === i ? 26 : 0, grow = hot === i ? 1.12 : 1;
      const sx = Math.sin(f * 0.31 + s.ph) * 7, sy = Math.cos(f * 0.23 + s.ph) * 5;
      const x = HAND[0] + (s.x + Math.sin(s.a) * lift + sx - HAND[0]) * e, y = HAND[1] + (s.y - Math.cos(s.a) * lift + sy - HAND[1]) * e;
      const rot = s.a * 57.3 * 0.35 + Math.sin(f * 0.37 + s.ph) * 5;
      const sc = (0.3 + 0.7 * clamp(t * 1.4)) * grow;
      poses[i].setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${sc.toFixed(3)})`);
      kiteEls[i].style.visibility = t > 0 ? '' : 'hidden';
      // the tail: two bows on a line that flicks side to side each frame
      const w = Math.sin(f * 0.9 + s.ph) * 10;
      tails[i].setAttribute('d', `M0 98C${-w} 118 ${w} 134 ${(w * 0.4).toFixed(1)} 152S${-w} 178 ${w.toFixed(1)} 192`);
      // the string: from the spool to the kite's bridle (just under the face), sagging off the line unless pulled taut
      const r = (rot * Math.PI) / 180, bx = x - Math.sin(r) * 40 * sc, by = y + Math.cos(r) * 40 * sc;
      const sag = hot === i ? 6 : 34 + Math.sin(f * 0.2 + s.ph) * 8;
      const mx = (HAND[0] + bx) / 2, my = (HAND[1] - 14 + by) / 2;
      const len = Math.hypot(bx - HAND[0], by - HAND[1]) || 1, nx = (by - HAND[1]) / len, ny = -(bx - HAND[0]) / len;
      const side = s.a < 0 ? -1 : 1;
      strEls[i].setAttribute('d', `M${HAND[0]} ${HAND[1] - 14}Q${(mx + nx * sag * side).toFixed(1)} ${(my + ny * sag * side + sag * 0.6).toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}`);
      strEls[i].style.visibility = t > 0 ? '' : 'hidden';
    });
  };

  const light = (i: number | null) => {
    hot = i;
    kiteEls.forEach((k, j) => k.classList.toggle('is-hot', j === i));
    strEls.forEach((s, j) => s.classList.toggle('is-hot', j === i));
    rows.forEach((r, j) => r.classList.toggle('is-lit', j === i));
    const p = i === null ? null : people[i];
    read.innerHTML = p ? `<span class="kl-n">${p.name}</span> <span class="kl-r">${p.role}</span> <span class="kl-f">${p.from}</span>` : idleText;
    if (!stop) draw();
  };
  kiteEls.forEach((k, i) => {
    k.addEventListener('pointerenter', () => light(i));
    k.addEventListener('pointerleave', () => light(null));
    k.addEventListener('click', () => rows[i]?.click()); // opens their page; focus returns to their row
  });
  rows.forEach((r, i) => {
    r.addEventListener('pointerenter', () => light(i)); r.addEventListener('focus', () => light(i));
    r.addEventListener('pointerleave', () => light(null)); r.addEventListener('blur', () => light(null));
  });

  let stop: (() => void) | null = null;
  const step = () => { f++; draw(); };
  draw();
  onScreen(stage, on => {
    if (on && !stop) { if (launched < 0) launched = f; stop = onTen(step); }
    if (!on && stop) { stop(); stop = null; }
  }, '0px 0px -15% 0px');
}
