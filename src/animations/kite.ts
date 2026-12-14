// The kite that carries you: a huge layang-layang, the same diamond as the logo, as the in-page jump. Click any
// in-page link (the menu, the buttons, "back to the top") and the kite swoops in from the bottom left, growing as it
// comes at you until its sail fills the screen; the page jumps behind it; it sweeps on up and away and its tail
// uncovers the place you asked for.
// Reduced motion: main.ts never calls this, so links simply jump.
import { gsap, ScrollTrigger, getLenis, setJumper } from './scroll';

// drawn in a 400 × 470 box: the sail is the diamond (200,10) (390,150) (200,360) (10,150), the spars cross at COVER
const W = 400, H = 470;
const COVER = [200, 168];
const HALF = { side: 186, up: 150 }; // the diamond's reach from COVER that a screen rectangle must fit inside
const TAIL = 300;                    // how far the tail hangs below COVER

const FLOWER = 'M111.0 59.5A9 9 0 1 0 129.0 59.5A9 9 0 1 0 111.0 59.5ZM121.0 66.8A9 9 0 1 0 139.0 66.8A9 9 0 1 0 121.0 66.8ZM117.2 78.5A9 9 0 1 0 135.2 78.5A9 9 0 1 0 117.2 78.5ZM104.8 78.5A9 9 0 1 0 122.8 78.5A9 9 0 1 0 104.8 78.5ZM101.0 66.8A9 9 0 1 0 119.0 66.8A9 9 0 1 0 101.0 66.8Z';
const flower = (x: number, y: number, s: number) =>
  `<g transform="translate(${x} ${y}) scale(${s}) translate(-120 -70)"><path d="${FLOWER}" fill="var(--red)"/><circle cx="120" cy="70" r="3.8" fill="var(--paper)"/></g>`;

function drawing() {
  const ink = 'var(--ink)', paper = 'var(--paper)', red = 'var(--red)';
  // pucuk rebung teeth along the cross spar, the songket border a kite maker paints on
  const teeth = Array.from({ length: 11 }, (_, i) => { const x = 40 + i * 32; return `<path d="M${x - 8} 150L${x} 136L${x + 8} 150Z" fill="${ink}"/>`; }).join('');
  const bows = [372, 404, 436].map((y, i) => { const x = 200 + Math.sin(i * 1.7) * 18; return `<path d="M${x} ${y}l-16 -9v18zM${x} ${y}l16 -9v18z" fill="${red}"/>`; }).join('');
  return `
  <svg viewBox="0 0 ${W} ${H}" focusable="false" aria-hidden="true">
    <defs><pattern id="kite-dots" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="4" cy="4" r="1.5" fill="${ink}"/></pattern></defs>
    <g data-kite-tail><path d="M200 360C188 384 214 404 200 424S190 452 204 466" fill="none" stroke="${ink}" stroke-width="4" stroke-linecap="round"/>${bows}</g>
    <path d="M200 10L390 150L200 360L10 150Z" fill="${paper}" stroke="${ink}" stroke-width="6" stroke-linejoin="round"/>
    <path d="M200 10L10 150L200 360Z" fill="${ink}"/>
    <path d="M200 150L390 150L200 360Z" fill="url(#kite-dots)"/>
    <path d="M200 10V360M10 150C80 134 320 134 390 150" fill="none" stroke="${paper}" stroke-width="5"/>
    <path d="M200 150L390 150" stroke="${ink}" stroke-width="4"/>
    ${teeth}
    ${flower(200, 168, 1.9)}
  </svg>`;
}

const make = () => {
  const el = document.createElement('div');
  el.className = 'kitefly';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = drawing();
  document.body.append(el);
  gsap.set(el, { autoAlpha: 0, transformOrigin: `${COVER[0]}px ${COVER[1]}px` });
  return el;
};
/** place the kite so its COVER point sits at screen (x, y), scaled s, turned r degrees */
const place = (x: number, y: number, s: number, r: number) => ({ x: x - COVER[0], y: y - COVER[1], scale: s, rotation: r });
/** the scale at which the screen rectangle fits inside the diamond: w/a + h/b ≤ 1 */
const coverScale = () => 1.1 * ((innerWidth / 2) / HALF.side + (innerHeight / 2) / HALF.up);

let flying = false, kite: HTMLDivElement | undefined;
function flyTo(target: HTMLElement) {
  const lenis = getLenis();
  const go = () => {
    if (lenis) lenis.scrollTo(target, { offset: -64, immediate: true, force: true });
    else target.scrollIntoView();
    ScrollTrigger.update();
  };
  if (flying) { go(); return; }
  flying = true;
  const k = kite ??= make(), vw = innerWidth, vh = innerHeight, S = coverScale();
  // the tail has to clear the top of the screen on the way out
  const outY = -vh / 2 - (TAIL + 40) * S * 1.15 - vh * 0.1;
  gsap.timeline({ onComplete: () => { gsap.set(k, { autoAlpha: 0 }); flying = false; } }).timeScale((window as { __kiteSpeed?: number }).__kiteSpeed ?? 1) // the capture scripts slow it down to look at it
    .set(k, { autoAlpha: 1, ...place(-vw * 0.2, vh * 1.25, S * 0.06, -38) })
    // in: across from the bottom left, growing faster and faster as it comes at you, levelling out
    .to(k, { x: place(vw / 2, 0, 0, 0).x, duration: 0.55, ease: 'power2.out' }, 0)
    .to(k, { y: place(0, vh / 2, 0, 0).y, duration: 0.55, ease: 'power3.out' }, 0)
    .to(k, { scale: S, duration: 0.55, ease: 'expo.in' }, 0)
    .to(k, { rotation: -3, duration: 0.55, ease: 'power2.out' }, 0)
    .to(k.querySelector('[data-kite-tail]'), { rotation: 8, transformOrigin: '50% 0%', duration: 0.3, yoyo: true, repeat: 3, ease: 'sine.inOut' }, 0)
    // covered: the page moves behind it
    .call(() => {
      go();
      history.replaceState(null, '', `#${target.id}`);
      if (!target.matches('a, button, input, select, textarea, [tabindex]')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    }, undefined, 0.58)
    // out: on up past you, a little bigger, its tail sweeping up the screen to let the new place through
    .to(k, { y: place(0, vh / 2, 0, 0).y + outY, x: place(vw * 0.62, 0, 0, 0).x, scale: S * 1.15, rotation: 9, duration: 0.7, ease: 'power2.in' }, 0.64);
}

export function initKite() {
  setJumper(flyTo);
  // every in-page link that isn't a control of its own (dialog openers, the menu's links, which call scrollToTarget)
  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
    if (!a || a.matches('[data-dialog], [data-menu-link], [aria-controls]')) return;
    const id = a.getAttribute('href')!.slice(1);
    const target = id ? document.getElementById(id) : null;
    if (!target) return;
    e.preventDefault();
    flyTo(target);
  });
}
