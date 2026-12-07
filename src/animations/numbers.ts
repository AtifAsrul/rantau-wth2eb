// The festival's departure board riffles from blank to KUL > LDN the first time it comes on screen (the drum is
// the library's split-flap engine), and last year's numbers count up like an odometer, keeping their own format
// (commas, a trailing +). Both end exactly on the text that is already in the page.
import { gsap } from './scroll';
import { createBoard } from '../components/lib/split-flap-board/flap';
import { whenNear } from '../utils/motion';

export function initBoard() {
  const host = document.querySelector<HTMLElement>('[data-board]');
  if (!host) return;
  const narrow = host.dataset.boardNarrow && matchMedia('(max-width: 479px)').matches;
  const lines = (narrow ? host.dataset.boardNarrow! : host.dataset.board!).split('|');
  const board = createBoard(host, lines.map(l => ' '.repeat(l.length)), { columns: Math.max(...lines.map(l => l.length)) });
  whenNear(host, () => board.flapTo(lines), '0px 0px -20% 0px');
}

export function initOdometers() {
  document.querySelectorAll<HTMLElement>('[data-odometer]').forEach(el => {
    const text = el.textContent!.trim();
    const m = text.match(/^([^\d]*)([\d,]+)(.*)$/);
    if (!m) return;
    const [, pre, num, post] = m;
    const target = Number(num.replace(/,/g, ''));
    const fmt = (n: number) => pre + (num.includes(',') ? Math.round(n).toLocaleString('en-GB') : String(Math.round(n))) + post;
    el.style.minWidth = `${el.getBoundingClientRect().width}px`; // the width of the final number, so nothing shifts
    el.textContent = fmt(0);
    const o = { n: 0 };
    whenNear(el, () => gsap.to(o, { n: target, duration: 1.6, ease: 'power3.out', onUpdate: () => { el.textContent = fmt(o.n); } }), '0px 0px -15% 0px');
  });
}
