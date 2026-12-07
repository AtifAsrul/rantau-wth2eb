// Pointer touches, fine pointers only. Magnetic: the hero buttons and the main calls lean toward the cursor.
// Cursor: a small ink dot that opens into a scribbled ring with a word over things you can play with ("Spin" on
// the gasing, "Open" on a committee row, "Drag" nowhere yet). Committee: pointing at a row floats that person's
// portrait beside the cursor.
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

  const cursor = document.createElement('div');
  cursor.className = 'cursor';
  cursor.setAttribute('aria-hidden', 'true');
  cursor.innerHTML = '<svg viewBox="0 0 100 100"><path pathLength="1" d="M78 18C60 4 24 8 12 34-2 64 22 92 54 90c30-2 44-26 38-50-4-18-22-28-44-26"/></svg><span class="cursor__w"></span>';
  document.body.append(cursor);
  const word = cursor.querySelector<HTMLElement>('.cursor__w')!;
  const cx = gsap.quickTo(cursor, 'x', { duration: 0.22, ease: 'power3.out' });
  const cy = gsap.quickTo(cursor, 'y', { duration: 0.22, ease: 'power3.out' });
  addEventListener('pointermove', e => { cx(e.clientX); cy(e.clientY); cursor.classList.add('is-on'); }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => cursor.classList.remove('is-on'));
  document.addEventListener('pointerover', e => {
    const t = (e.target as HTMLElement).closest<HTMLElement>('[data-cursor]');
    cursor.classList.toggle('is-big', !!t);
    word.textContent = t?.dataset.cursor ?? '';
  });

  // committee: the portrait follows the cursor down the index
  const rows = document.querySelector<HTMLElement>('[data-committee]');
  if (rows) {
    const float = document.createElement('div');
    float.className = 'portrait';
    float.setAttribute('aria-hidden', 'true');
    document.body.append(float);
    const px = gsap.quickTo(float, 'x', { duration: 0.6, ease: 'power3.out' });
    const py = gsap.quickTo(float, 'y', { duration: 0.6, ease: 'power3.out' });
    let who = '';
    rows.addEventListener('pointermove', e => {
      const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-member]');
      if (btn && btn.dataset.member !== who) {
        who = btn.dataset.member!;
        float.innerHTML = btn.querySelector('[data-portrait]')!.innerHTML;
        gsap.fromTo(float, { rotate: -6, scale: 0.92 }, { rotate: 2, scale: 1, duration: 0.5, ease: 'back.out(2)' });
      }
      px(e.clientX + 28);
      py(e.clientY - 90);
      float.classList.toggle('is-on', !!btn);
    });
    rows.addEventListener('pointerleave', () => { float.classList.remove('is-on'); who = ''; });
  }
}
