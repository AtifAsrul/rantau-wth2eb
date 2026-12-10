// Pointer touches, fine pointers only: the hero buttons and the main calls lean toward the cursor (magnetic).
// The cursor itself stays the system one (Shane's note 8).
import { gsap } from './scroll';
import { finePointer } from '../utils/motion';

export function initPointer() {
  if (!finePointer()) return;

  document.querySelectorAll<HTMLElement>('[data-magnetic]').forEach(el => {
    const x = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3.out' });
    const y = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3.out' });
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      x((e.clientX - r.left - r.width / 2) * 0.28);
      y((e.clientY - r.top - r.height / 2) * 0.38);
    });
    el.addEventListener('pointerleave', () => { x(0); y(0); });
  });
}
