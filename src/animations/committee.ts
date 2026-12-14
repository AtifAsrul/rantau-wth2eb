// The committee takeover grows out of the row you opened: the dialog's paper is clipped to the row's box and
// opens to the full screen (expo.out), the portrait and text follow up a beat later. Arriving from the menu on a
// name opens that person.
import { gsap } from './scroll';

export function initCommittee() {
  document.addEventListener('take:open', e => {
    const d = e.target as HTMLDialogElement;
    const row = (e as CustomEvent).detail.row as HTMLElement | null;
    const r = row?.getBoundingClientRect();
    const inset = r ? `inset(${r.top}px ${innerWidth - r.right}px ${innerHeight - r.bottom}px ${r.left}px)` : 'inset(50% 0 50% 0)';
    gsap.fromTo(d, { clipPath: inset }, { clipPath: 'inset(0px 0px 0px 0px)', duration: 0.8, ease: 'expo.out', clearProps: 'clipPath' });
    gsap.from(d.querySelector('[data-take-face]'), { yPercent: 12, rotate: -4, autoAlpha: 0, duration: 0.7, delay: 0.18, ease: 'power3.out' });
    // opacity, not autoAlpha: visibility:hidden would blur the autofocused name and drop focus to <body>
    gsap.from(d.querySelectorAll('.take__text > *'), { y: 24, opacity: 0, duration: 0.6, delay: 0.22, stagger: 0.05, ease: 'power3.out' });
  });
  document.querySelectorAll<HTMLElement>('[data-committee] li[id^="m-"]').forEach(li => {
    li.addEventListener('menu:arrive', () => setTimeout(() => li.querySelector<HTMLButtonElement>('[data-member]')?.click(), 700));
  });
}
