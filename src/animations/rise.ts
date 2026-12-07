// Line-mask rise for section titles, from the motion library's line-mask-rise: SplitText lines in overflow masks,
// yPercent 100 → 0, 1s, its cubic-bezier(.645,.045,.355,1), 0.09s between lines, re-split on resize (autoSplit).
// Here each title plays once as it comes on screen instead of on load.
import { gsap, ScrollTrigger } from './scroll';
import { SplitText } from 'gsap/SplitText';
import { CustomEase } from 'gsap/CustomEase';

gsap.registerPlugin(SplitText, CustomEase);

export function initRise() {
  const ease = CustomEase.create('lmrInOut', 'M0,0 C0.645,0.045 0.355,1 1,1');
  document.querySelectorAll<HTMLElement>('[data-rise]').forEach(el => {
    let played = false;
    SplitText.create(el, {
      type: 'lines',
      mask: 'lines',
      autoSplit: true,
      onSplit(self) {
        // once the lines are up the masks open, so a ring drawn round a word is not clipped to a pair of brackets
        const open = () => self.masks.forEach((m: HTMLElement) => { m.style.overflow = 'visible'; });
        // after the first play a re-split (resize) shows the lines in place
        if (played) { open(); return; }
        return gsap.from(self.lines, {
          yPercent: 100, duration: 1, ease, stagger: 0.09, onComplete: open,
          scrollTrigger: { trigger: el, start: 'top 86%', once: true, onEnter: () => { played = true; } },
        });
      },
    });
  });
  ScrollTrigger.refresh();
}
