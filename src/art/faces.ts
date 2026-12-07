// Cartoon heads in one pen (line-bible.md): big round head, big nose, dot eyes, a wide grin, solid black hair.
// Every face is our own fictional cast. viewBox 0 0 120 120, head centred at (60, 54).
export type Hair = 'spiky' | 'side' | 'bob' | 'long' | 'tudung' | 'wavy' | 'crop';
export interface Face { hair: Hair; glasses?: boolean; tache?: boolean; beard?: boolean; earrings?: boolean; tie?: boolean; age?: 'young' | 'mid' }

const CX = 60, CY = 54, RX = 25, RY = 29;
const f = (n: number) => +n.toFixed(1);
const pt = (deg: number, r = 1) => { const a = (deg * Math.PI) / 180; return [f(CX + RX * r * Math.cos(a)), f(CY + RY * r * Math.sin(a))]; };
const line = 'fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"';
const solid = 'fill="currentColor"';
const paper = 'fill="var(--paper)" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"';

// hair shapes drawn over the top of the head (solid ink); "back" pieces sit behind the head
function hairFront(h: Hair): string {
  const L = pt(196), R = pt(344);
  const forehead = (dip: number) => `Q${CX} ${f(CY - RY * dip)} ${L[0]} ${L[1]}`;
  if (h === 'spiky') {
    const p = Array.from({ length: 15 }, (_, i) => pt(192 + i * 11.2, i % 2 ? 1.32 : 1.06));
    return `<path ${solid} d="M${L[0]} ${L[1]}L${p.map(q => q.join(' ')).join('L')}L${R[0]} ${R[1]}${forehead(0.3)}Z"/>`;
  }
  if (h === 'crop') {
    const top = pt(270, 1.1);
    return `<path ${solid} d="M${L[0]} ${L[1]}Q${pt(220, 1.18).join(' ')} ${top[0]} ${top[1]}Q${pt(320, 1.18).join(' ')} ${R[0]} ${R[1]}${forehead(0.42)}Z"/>`;
  }
  if (h === 'side') {
    const top = pt(265, 1.12), part = [f(CX - 6), f(CY - RY * 0.62)];
    return `<path ${solid} d="M${L[0]} ${L[1]}Q${pt(215, 1.2).join(' ')} ${top[0]} ${top[1]}Q${pt(325, 1.22).join(' ')} ${R[0]} ${R[1]}Q${f(CX + 14)} ${f(CY - RY * 0.55)} ${part[0]} ${part[1]}Q${f(CX - 18)} ${f(CY - RY * 0.35)} ${L[0]} ${L[1]}Z"/>`;
  }
  if (h === 'wavy') {
    const p = Array.from({ length: 9 }, (_, i) => pt(190 + i * 20, 1.16));
    const scallop = p.slice(1).map((q, i) => `Q${pt(200 + i * 20, 1.34).join(' ')} ${q.join(' ')}`).join('');
    return `<path ${solid} d="M${p[0].join(' ')}${scallop}L${R[0]} ${R[1]}${forehead(0.4)}Z"/>`;
  }
  if (h === 'bob' || h === 'long') {
    // a cap with a straight-ish fringe
    const top = pt(270, 1.14);
    return `<path ${solid} d="M${pt(170, 1.12).join(' ')}Q${pt(215, 1.25).join(' ')} ${top[0]} ${top[1]}Q${pt(325, 1.25).join(' ')} ${pt(10, 1.12).join(' ')}L${pt(350, 0.98).join(' ')}Q${f(CX + 6)} ${f(CY - RY * 0.36)} ${f(CX - 4)} ${f(CY - RY * 0.42)}Q${f(CX - 16)} ${f(CY - RY * 0.3)} ${pt(190, 0.98).join(' ')}Z"/>`;
  }
  return '';
}
function hairBack(h: Hair): string {
  if (h === 'bob') return `<path ${solid} d="M${f(CX - RX * 1.18)} ${f(CY - 8)}Q${f(CX - RX * 1.3)} ${f(CY + RY * 0.75)} ${f(CX - RX * 0.8)} ${f(CY + RY * 0.72)}L${f(CX + RX * 0.8)} ${f(CY + RY * 0.72)}Q${f(CX + RX * 1.3)} ${f(CY + RY * 0.75)} ${f(CX + RX * 1.18)} ${f(CY - 8)}Z"/>`;
  if (h === 'long') return `<path ${solid} d="M${f(CX - RX * 1.16)} ${f(CY - 10)}Q${f(CX - RX * 1.4)} ${f(CY + RY * 1.2)} ${f(CX - RX * 1.1)} ${f(CY + RY * 1.45)}L${f(CX + RX * 1.1)} ${f(CY + RY * 1.45)}Q${f(CX + RX * 1.4)} ${f(CY + RY * 1.2)} ${f(CX + RX * 1.16)} ${f(CY - 10)}Z"/>`;
  return '';
}
// a tudung: a hood framing the face and falling over the shoulders, with two folds
const tudung = () => `<path ${paper} d="M${f(CX - RX * 1.3)} 120C${f(CX - RX * 1.5)} 96 ${f(CX - RX * 1.42)} ${f(CY - RY * 0.6)} ${CX} ${f(CY - RY * 1.28)}C${f(CX + RX * 1.42)} ${f(CY - RY * 0.6)} ${f(CX + RX * 1.5)} 96 ${f(CX + RX * 1.3)} 120Z"/><path ${line} d="M${f(CX + RX * 0.55)} 96q8 10 4 22"/>`;

export function face(o: Face): string {
  const ex = RX * 0.36, ey = CY - 2, mouthY = CY + RY * 0.5;
  const isTudung = o.hair === 'tudung';
  const out: string[] = [];
  out.push(hairBack(o.hair));
  // shoulders and collar
  out.push(`<path ${paper} d="M14 120C18 98 38 88 60 88S102 98 106 120"/>`);
  if (isTudung) out.push(tudung());
  else out.push(`<path ${line} d="M50 89l10 12 10-12"/>${o.tie ? `<path ${solid} d="M57 101h6l3 19h-12z"/>` : ''}`);
  // ears, then the head
  if (!isTudung) out.push(`<path ${paper} d="M${f(CX - RX + 2)} ${CY}c-9-3-10 12-1 13M${f(CX + RX - 2)} ${CY}c9-3 10 12 1 13"/>`);
  out.push(`<ellipse ${paper} cx="${CX}" cy="${CY}" rx="${RX}" ry="${RY}"/>`);
  if (isTudung) out.push(`<path ${line} d="M${f(CX - RX * 0.98)} ${f(CY - 4)}Q${CX} ${f(CY - RY * 1.08)} ${f(CX + RX * 0.98)} ${f(CY - 4)}"/>`);
  out.push(hairFront(o.hair));
  // brows, eyes, the big nose, the grin
  out.push(`<path ${line} d="M${f(CX - ex - 5)} ${ey - 8}q5-3 10 0M${f(CX + ex - 5)} ${ey - 8}q5-3 10 0"/>`);
  out.push(`<circle ${solid} cx="${f(CX - ex)}" cy="${ey}" r="2.4"/><circle ${solid} cx="${f(CX + ex)}" cy="${ey}" r="2.4"/>`);
  out.push(`<path ${paper} d="M${CX - 2} ${ey - 1}q-1 10-8 14c-5 4-1 10 7 9 7 0 10-6 5-10q-3-5-4-13"/>`);
  out.push(`<path ${line} d="M${CX - 13} ${f(mouthY)}q13 11 26 0"/><path ${solid} d="M${CX - 10} ${f(mouthY + 1.5)}q10 7 20 0q-10 3-20 0z"/>`);
  if (o.age === 'mid') out.push(`<path ${line} stroke-width="1.6" d="M${f(CX - ex - 8)} ${ey + 3}l-4 2M${f(CX + ex + 8)} ${ey + 3}l4 2"/>`);
  if (o.tache) out.push(`<path ${solid} d="M${CX - 12} ${f(mouthY - 4)}q6-5 12-1q6-4 12 1q-6 2-12 0q-6 2-12 0z"/>`);
  if (o.beard) out.push(`<path ${solid} d="M${f(CX - RX * 0.92)} ${f(CY + 8)}Q${f(CX - RX * 0.8)} ${f(CY + RY * 1.08)} ${CX} ${f(CY + RY * 1.05)}Q${f(CX + RX * 0.8)} ${f(CY + RY * 1.08)} ${f(CX + RX * 0.92)} ${f(CY + 8)}Q${f(CX + RX * 0.6)} ${f(CY + RY * 0.9)} ${CX} ${f(CY + RY * 0.86)}Q${f(CX - RX * 0.6)} ${f(CY + RY * 0.9)} ${f(CX - RX * 0.92)} ${f(CY + 8)}Z"/>`);
  if (o.glasses) out.push(`<path ${line} d="M${f(CX - ex - 7)} ${ey}a7 7 0 1 0 14 0a7 7 0 1 0-14 0M${f(CX + ex - 7)} ${ey}a7 7 0 1 0 14 0a7 7 0 1 0-14 0M${f(CX - ex + 7)} ${ey - 1}q${f(ex - 7)}-4 ${f(2 * ex - 14)} 0"/>`);
  if (o.earrings) out.push(`<circle ${solid} cx="${f(CX - RX - 1)}" cy="${CY + 16}" r="2.6"/><circle ${solid} cx="${f(CX + RX + 1)}" cy="${CY + 16}" r="2.6"/>`);
  return out.join('');
}

export const svg = (inner: string, cls = 'ink', box = '0 0 120 120') => `<svg class="${cls}" viewBox="${box}" aria-hidden="true" focusable="false">${inner}</svg>`;
