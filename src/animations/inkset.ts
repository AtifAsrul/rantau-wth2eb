// Ink-set reveal (our smoother take on moneyincheck's "solidify"): as a paragraph scrolls through the screen its
// letters go from pencil to set ink. Each letter rides its own ramp, overlapping the next ~6, so the ink runs along
// the line like a wet edge instead of stepping word by word. Instrument Serif has no weight axis, so "weight" is a
// hairline text-stroke that grows from 0 to .018em. The `outline` variant starts as a pencil outline with no fill
// (the vision claim) and fills with ink.
// Screen readers get the sentence once, from an untouched copy; the split letters are aria-hidden.
import { gsap } from './scroll';
import { clamp, rgb, mix } from '../utils/math';

// the unset ink starts lighter than the --pencil token: a passing state on the way to full ink, never a resting one
const PENCIL = rgb('#9A9EB5'), INK = rgb('#0B1033'), PAPER = rgb('#F5F6FA');
const WINDOW = 6; // letters a single ramp overlaps
const STROKE = 0.008; // em, the faux weight at full ink

/** Wrap every letter of the text nodes under `root` in a span; words stay unbreakable. Returns the letters. */
function splitLetters(root: HTMLElement): HTMLElement[] {
  const letters: HTMLElement[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);
  for (const node of nodes) {
    const frag = document.createDocumentFragment();
    for (const part of node.data.split(/(\s+)/)) {
      if (!part) continue;
      if (/^\s+$/.test(part)) { frag.append(' '); continue; }
      const word = document.createElement('span');
      word.className = 'ink-w';
      for (const ch of part) {
        const s = document.createElement('span');
        s.className = 'ink-c';
        s.textContent = ch;
        word.append(s);
        letters.push(s);
      }
      frag.append(word);
    }
    node.replaceWith(frag);
  }
  return letters;
}

export function initInkset() {
  document.querySelectorAll<HTMLElement>('[data-inkset]').forEach(el => {
    const outline = el.dataset.inkset === 'outline';
    const copy = document.createElement('span');
    copy.className = 'sr-only';
    copy.textContent = el.textContent!.replace(/\s+/g, ' ').trim();
    const visual = document.createElement('span');
    visual.setAttribute('aria-hidden', 'true');
    visual.append(...el.childNodes);
    el.append(copy, visual);
    const letters = splitLetters(visual);
    const n = letters.length;
    // Compare integer steps exactly. Fractional Float32 values never matched
    // the corresponding JS doubles, repainting stationary letters on each tick.
    const last = new Int8Array(n).fill(-1);

    const paint = (p: number) => {
      const head = p * (n + WINDOW);
      for (let i = 0; i < n; i++) {
        const step = Math.round(clamp((head - i) / WINDOW) * 40);
        if (step === last[i]) continue;
        last[i] = step;
        const k = step / 40;
        const s = letters[i].style;
        if (outline) {
          s.color = mix(PAPER, INK, k);
          s.webkitTextStroke = `${(0.012 + (STROKE - 0.012) * k).toFixed(4)}em ${mix(PENCIL, INK, k)}`;
        } else {
          s.color = mix(PENCIL, INK, k);
          s.webkitTextStroke = k > 0 ? `${(STROKE * k).toFixed(4)}em ${mix(PENCIL, INK, k)}` : '';
        }
      }
    };
    // a proxy tween so `scrub: 1` smooths the progress (a trigger's own onUpdate would get the raw scroll)
    const ink = { p: 0 };
    paint(0);
    gsap.to(ink, {
      p: 1, ease: 'none', onUpdate: () => paint(ink.p),
      scrollTrigger: { trigger: el, start: outline ? 'top 80%' : 'top 88%', end: outline ? 'bottom 35%' : 'bottom 55%', scrub: 1 },
    });
  });
}
