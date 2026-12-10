// How one section hands over to the next (Shane: "the scroll from one section to the other either connects really
// well or renders in nicely"). Each section declares its entrance in markup with data-seam:
//   slide   — it slides up over the one before like a fresh sheet of paper; the old sheet sinks back behind it
//   songket — the songket band wipes across, then the section rises in behind it
//   kite    — the kite sweeps across the screen as the cut
//   fade    — masked rise of its first lines (Money in Check's line reveal)
import { gsap, ScrollTrigger } from './scroll';
import { kiteFly } from './kite';

export function initSeams() {
  document.querySelectorAll<HTMLElement>('[data-seam]').forEach(sec => {
    const kind = sec.dataset.seam;
    const prev = sec.previousElementSibling as HTMLElement | null;

    if (kind === 'slide' && prev) {
      sec.classList.add('seam-sheet');
      gsap.to(prev, {
        scale: 0.94, yPercent: 6, transformOrigin: '50% 100%', ease: 'none', // no filter: it would isolate the doodles' multiply
        scrollTrigger: { trigger: sec, start: 'top bottom', end: 'top 15%', scrub: true },
      });
    }

    if (kind === 'songket') {
      const band = sec.querySelector<HTMLElement>('[data-songket]');
      if (band) gsap.fromTo(band, { clipPath: 'inset(0 100% 0 0)' }, {
        clipPath: 'inset(0 0% 0 0)', ease: 'none',
        scrollTrigger: { trigger: band, start: 'top 95%', end: 'top 55%', scrub: true },
      });
    }

    if (kind === 'kite') {
      ScrollTrigger.create({ trigger: sec, start: 'top 70%', onEnter: () => kiteFly(1), onEnterBack: () => kiteFly(-1) });
    }

    // every seam ends the same way: the section's first block rises out of a mask
    const first = sec.querySelector<HTMLElement>('[data-seam-in]');
    if (first) gsap.from(first.children, {
      yPercent: 40, autoAlpha: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08,
      scrollTrigger: { trigger: first, start: 'top 85%', once: true },
    });
  });
}
