// How an in-page jump is shown (the menu, the buttons, "back to the top"): one page transition for every jump, the
// stack from kopp's reel. The browser's View Transitions API photographs the screen as it is, the page jumps
// underneath, and the new place slides up over the photograph like a fresh sheet while the old one shrinks back and
// darkens (global.css, html[data-vt]). The scroll seams between sections (seams.ts) do the other three. Without the
// API the page simply scrolls there. Reduced motion: main.ts never calls this, so links simply jump.
import { ScrollTrigger, getLenis, setJumper, landY } from './scroll';

let busy = false;
function jump(target: HTMLElement, before?: () => void) {
  const lenis = getLenis();
  const focusTarget = () => {
    history.replaceState(null, '', `#${target.id}`);
    if (!target.matches('a, button, input, select, textarea, [tabindex]')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  };
  const land = () => {
    before?.();
    const y = landY(target);
    if (lenis) { lenis.start(); lenis.scrollTo(y, { immediate: true, force: true }); }
    else scrollTo(0, y);
    ScrollTrigger.update();
    focusTarget();
  };
  if (!document.startViewTransition || busy) {
    before?.();
    focusTarget();
    if (lenis) { lenis.start(); lenis.scrollTo(landY(target), { duration: 1.2 }); } else scrollTo({ top: landY(target), behavior: 'smooth' });
    return;
  }
  busy = true;
  const html = document.documentElement;
  html.dataset.vt = 'stack';
  const vt = document.startViewTransition(land);
  vt.finished.finally(() => { delete html.dataset.vt; busy = false; ScrollTrigger.update(); });
}

export function initJump() {
  setJumper(jump);
  // every in-page link that isn't a control of its own (dialog openers, the menu's links, which call scrollToTarget)
  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
    if (!a || a.matches('[data-dialog], [data-menu-link], [aria-controls]')) return;
    const id = a.getAttribute('href')!.slice(1);
    const target = id ? document.getElementById(id) : null;
    if (!target) return;
    e.preventDefault();
    jump(target);
  });
}
