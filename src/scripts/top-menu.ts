// The orbit menu: a modal of six real links circling the top. Esc, close button and picking a link
// close it; focus is trapped inside while open and goes back to the button after.
const E = 'cubic-bezier(0.22, 1, 0.36, 1)';

export function initTopMenu() {
  const menu = document.getElementById('orbit-menu');
  const openBtn = document.querySelector<HTMLButtonElement>('[data-menu-open]');
  if (!menu || !openBtn) return;
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const focusables = () => [...menu.querySelectorAll<HTMLElement>('a, button')];
  const lenis = () => (window as any).__lenis;

  const open = () => {
    menu.hidden = false;
    openBtn.setAttribute('aria-expanded', 'true');
    lenis()?.stop();
    document.documentElement.style.overflow = 'hidden';
    if (!reduce()) {
      // the top grows out of the menu button, the sections fly out to their ring
      const top = menu.querySelector('[data-orbit-top]')!;
      const b = openBtn.querySelector('[data-menu-icon]')!.getBoundingClientRect();
      const t = top.getBoundingClientRect();
      top.animate([{ transform: `translate(${b.left + b.width / 2 - (t.left + t.width / 2)}px, ${b.top + b.height / 2 - (t.top + t.height / 2)}px) scale(${b.width / t.width})` }, { transform: 'none' }], { duration: 640, easing: E });
      menu.animate([{ clipPath: 'circle(0% at calc(100% - 3rem) 2rem)' }, { clipPath: 'circle(150% at calc(100% - 3rem) 2rem)' }], { duration: 640, easing: 'cubic-bezier(0.76, 0, 0.24, 1)' });
      menu.querySelectorAll('.orbit-ring > li > a').forEach((a, i) => a.animate([{ opacity: 0, scale: .2 }, { opacity: 1, scale: 1 }], { duration: 560, delay: 220 + i * 60, easing: E, fill: 'backwards' }));
    }
    focusables()[1]?.focus({ preventScroll: true });
  };
  const close = (refocus = true) => {
    menu.hidden = true;
    openBtn.setAttribute('aria-expanded', 'false');
    document.documentElement.style.overflow = '';
    lenis()?.start();
    if (refocus) openBtn.focus({ preventScroll: true });
  };

  openBtn.addEventListener('click', () => (menu.hidden ? open() : close()));
  menu.querySelector('[data-menu-close]')!.addEventListener('click', () => close());
  menu.addEventListener('click', e => {
    const a = (e.target as HTMLElement).closest('a');
    if (!a) return;
    e.preventDefault();
    close(false);
    const id = a.getAttribute('href')!;
    const l = lenis();
    l ? l.scrollTo(id, { offset: -60 }) : document.querySelector(id)?.scrollIntoView({ behavior: reduce() ? 'auto' : 'smooth' });
    (document.querySelector(id) as HTMLElement | null)?.focus?.({ preventScroll: true });
  });
  document.addEventListener('keydown', e => {
    if (menu.hidden) return;
    if (e.key === 'Escape') return close();
    if (e.key !== 'Tab') return;
    const f = focusables(), first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
}
