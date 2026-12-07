// Fullscreen menu: a paper sheet that drops over the page. Esc, the close button and picking a link close it;
// focus stays inside while it is open and goes back to the menu button after. The section in view is circled.
const E = 'cubic-bezier(0.22, 1, 0.36, 1)';

export function initMenu() {
  const menu = document.getElementById('menu');
  const openBtn = document.querySelector<HTMLButtonElement>('[data-menu-open]');
  if (!menu || !openBtn) return;
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const links = [...menu.querySelectorAll<HTMLAnchorElement>('.menu-list a')];
  const focusables = () => [...menu.querySelectorAll<HTMLElement>('a, button')];
  const lenis = () => (window as any).__lenis;

  const markCurrent = () => {
    const mid = innerHeight / 2;
    let current = '';
    for (const a of links) {
      const r = document.querySelector(a.getAttribute('href')!)?.getBoundingClientRect();
      if (r && r.top <= mid) current = a.getAttribute('href')!;
    }
    links.forEach(a => a.setAttribute('aria-current', String(a.getAttribute('href') === current)));
  };

  const open = () => {
    markCurrent();
    menu.hidden = false;
    openBtn.setAttribute('aria-expanded', 'true');
    lenis()?.stop();
    document.documentElement.style.overflow = 'hidden';
    if (!reduce()) {
      menu.animate([{ transform: 'translateY(-100%) rotate(-1.5deg)' }, { transform: 'none' }], { duration: 560, easing: E });
      links.forEach((a, i) => a.animate([{ opacity: 0, transform: 'translateY(-30px) rotate(-3deg)' }, { opacity: 1, transform: 'none' }], { duration: 480, delay: 160 + i * 55, easing: E, fill: 'backwards' }));
    }
    links[0].focus({ preventScroll: true });
  };
  const close = (refocus = true) => {
    menu.hidden = true;
    openBtn.setAttribute('aria-expanded', 'false');
    document.documentElement.style.overflow = '';
    lenis()?.start();
    if (refocus) openBtn.focus({ preventScroll: true });
  };

  openBtn.addEventListener('click', open);
  menu.querySelector('[data-menu-close]')!.addEventListener('click', () => close());
  menu.addEventListener('click', e => {
    const a = (e.target as HTMLElement).closest('a');
    if (!a) return;
    e.preventDefault();
    close(false);
    const id = a.getAttribute('href')!;
    const target = document.querySelector<HTMLElement>(id);
    const l = lenis();
    l ? l.scrollTo(id, { offset: -60 }) : target?.scrollIntoView({ behavior: reduce() ? 'auto' : 'smooth' });
    target?.focus({ preventScroll: true });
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
