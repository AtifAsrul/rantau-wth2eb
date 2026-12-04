// Mak's dropdown. Any [data-mak-open] button toggles it; Esc, outside click
// and picking a link close it. Focus moves into the menu and back to the opener.
export function initMakMenu() {
  const menu = document.getElementById('mak-menu');
  if (!menu) return;
  const root = document.documentElement;
  const openers = [...document.querySelectorAll<HTMLButtonElement>('[data-mak-open]')];
  let opener: HTMLButtonElement | null = null;

  const focusables = () => [...menu.querySelectorAll<HTMLElement>('a, button')];
  const set = (open: boolean, from?: HTMLButtonElement) => {
    menu.hidden = !open;
    openers.forEach(b => b.setAttribute('aria-expanded', String(open)));
    if (open) {
      opener = from ?? openers[0];
      root.dataset.shout = '';
      setTimeout(() => delete root.dataset.shout, 900);
      focusables()[0]?.focus({ preventScroll: true });
    } else {
      delete root.dataset.shout;
      opener?.focus({ preventScroll: true });
    }
  };

  openers.forEach(b => b.addEventListener('click', () => set(menu.hidden, b)));
  menu.querySelector('[data-mak-close]')?.addEventListener('click', () => set(false));
  menu.addEventListener('click', e => { if ((e.target as HTMLElement).closest('a')) { opener = null; set(false); } });
  document.addEventListener('keydown', e => {
    if (menu.hidden) return;
    if (e.key === 'Escape') return set(false);
    if (e.key !== 'Tab') return;
    const f = focusables(), first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  document.addEventListener('pointerdown', e => {
    const t = e.target as Node;
    if (!menu.hidden && !menu.contains(t) && !openers.some(b => b.contains(t))) set(false);
  });
}
