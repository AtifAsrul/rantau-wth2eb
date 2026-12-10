// The committee takeover grows out of the row you opened: the dialog's paper is clipped to the row's box and
// opens to the full screen (expo.out), the portrait and text follow up a beat later. Arriving from the menu on a
// name opens that person.
import { gsap } from './scroll';

/** The deck: the cards wait in one pile, then are dealt into a fan across the stage as the track scrolls past. */
function dealDeck() {
  const deck = document.querySelector<HTMLElement>('[data-deck]');
  const cards = [...(deck?.querySelectorAll<HTMLElement>('[data-deck-card]') ?? [])];
  if (!deck || !cards.length || matchMedia('(max-width: 899px)').matches) return;
  const n = cards.length, spread = 26; // degrees either side
  const fan = (i: number) => {
    const a = (i / (n - 1) - 0.5) * 2 * spread * Math.PI / 180, R = Math.min(innerWidth * 0.62, 900);
    return { x: Math.sin(a) * R, y: (1 - Math.cos(a)) * R * 0.9 - 30, rotate: a * 180 / Math.PI * 0.9 };
  };
  const tl = gsap.timeline({ scrollTrigger: { trigger: deck, start: 'top top', end: 'bottom bottom', scrub: 0.6, invalidateOnRefresh: true } });
  cards.forEach((c, i) => {
    gsap.set(c, { x: 0, y: -i * 2, rotate: (i % 2 ? 1 : -1) * (2 + i), zIndex: n - i });
    tl.to(c, { x: () => fan(i).x, y: () => fan(i).y, rotate: () => fan(i).rotate, zIndex: i + 1, duration: 1, ease: 'power2.inOut' }, i * 0.18);
  });
}

export function initCommittee() {
  dealDeck();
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
