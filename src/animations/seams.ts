// How one section hands over to the next (Shane: "the scroll from one section to the other either connects really
// well or renders in nicely"). Each section declares its entrance in markup with data-seam:
//   slide   — it slides up over the one before like a fresh sheet of paper; the old sheet sinks back behind it
//   songket — the songket band wipes across, then the section rises in behind it
//   open    — the section opens out of a rounded window in the middle of the screen, like lifting a lid
//   fade    — masked rise of its first lines (Money in Check's line reveal)
import { gsap, ScrollTrigger } from './scroll';

export function initSeams() {
  document.querySelectorAll<HTMLElement>('[data-seam]').forEach(sec => {
    const kind = sec.dataset.seam;
    const prev = sec.previousElementSibling as HTMLElement | null;

    if (kind === 'slide' && prev) {
      sec.classList.add('seam-sheet');
      gsap.to(prev, {
        // the sheet below sinks back and dims a little as the new one covers it (opacity, not a filter)
        scale: 0.95, yPercent: 4, opacity: 0.55, transformOrigin: '50% 100%', ease: 'none',
        scrollTrigger: { trigger: sec, start: 'top bottom', end: 'top 15%', scrub: true },
      });
    }

    if (kind === 'songket') {
      const band = sec.querySelector<HTMLElement>('[data-songket]');
      // woven in tile by tile (40px tiles), like a shuttle passing; played once, not scrubbed, so it always finishes
      if (band) gsap.fromTo(band, { clipPath: 'inset(0 100% 0 0)' }, {
        clipPath: 'inset(0 0% 0 0)', duration: 1.1, ease: `steps(${Math.max(8, Math.ceil(band.offsetWidth / 40))})`,
        scrollTrigger: { trigger: band, start: 'top 92%', once: true },
      });
    }

    if (kind === 'open') {
      // the window opens and what is inside comes up to full size with it, so the lift reads on one paper colour
      const st = { trigger: sec, start: 'top bottom', end: 'top 20%', scrub: 0.6 };
      gsap.fromTo(sec, { clipPath: 'inset(8% 7% 0% 7% round 2rem)' }, { clipPath: 'inset(0% 0% 0% 0% round 0rem)', ease: 'none', scrollTrigger: st });
      gsap.fromTo(sec.children, { scale: 0.92, y: 60, transformOrigin: '50% 0%' }, { scale: 1, y: 0, ease: 'none', scrollTrigger: { ...st } });
    }

    // every seam ends the same way: the section's first block rises out of a mask
    const first = sec.querySelector<HTMLElement>('[data-seam-in]');
    if (first) gsap.from(first.children, {
      yPercent: 40, autoAlpha: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08,
      scrollTrigger: { trigger: first, start: 'top 85%', once: true },
    });
  });
}
