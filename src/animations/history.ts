// History. Wide screens: the section is as tall as the row is wide; its stage sticks to the screen while the row
// of milestones slides left 1:1 with the scroll (a sticky stage, not a pin, so Lenis never fights it). The big year
// rolls like an odometer as each milestone crosses the middle, and the tali runs along under the row as the
// timeline, drawn as far as you have read. At 2006 the line draws the UK and the seven chapters pin on.
// Narrow screens keep the plain list; there the map draws as it scrolls past.
import { gsap, ScrollTrigger } from './scroll';
import { animate, createDrawable } from 'animejs';
import { clamp, span } from '../utils/math';

const WIDE = '(min-width: 900px)';

export function initHistory() {
  const section = document.querySelector<HTMLElement>('[data-track]');
  if (!section) return;
  const stage = section.querySelector<HTMLElement>('[data-track-stage]')!;
  const row = section.querySelector<HTMLElement>('[data-track-row]')!;
  const miles = [...row.querySelectorAll<HTMLElement>('.mile')];
  const roll = stage.querySelector<HTMLElement>('[data-year-roll]')!;
  const line = stage.querySelector<SVGSVGElement>('[data-tali="history"]')!;
  const linePath = line.querySelector('path')!;
  const map = section.querySelector<HTMLElement>('#chapters');
  const ukPaths = map ? createDrawable(map.querySelectorAll('[data-uk] path')) : null;
  const pins = map ? [...map.querySelectorAll<HTMLElement>('.pin')] : [];

  let lastMap = -1;
  const drawMap = (p: number) => {
    if (!ukPaths || p === lastMap) return;
    lastMap = p;
    animate(ukPaths, { draw: `0 ${clamp(p * 1.15).toFixed(3)}`, duration: 0 });
    pins.forEach((pin, i) => {
      const on = clamp((p - 0.62 - i * 0.045) / 0.08);
      pin.style.opacity = String(on);
      pin.style.scale = String(0.6 + 0.4 * on);
    });
  };

  const mm = gsap.matchMedia();
  mm.add(WIDE, () => {
    let distance = 0, years: number[] = [], centres: number[] = [], current = '';
    const digits = [...roll.querySelectorAll<HTMLElement>('.roll__d > span')];
    // The serif has no tabular figures, so slide each slot to follow the preceding digit.
    const glyph: Record<string, number> = {};
    const cell = (d: HTMLElement) => d.parentElement!;
    const mapMile = miles.find(el => map && el.contains(map));
    let mapLeft = 0, cellWidth = 0;
    const position = (year: string, duration: number) => {
      let x = 0;
      digits.forEach((digit, i) => {
        gsap.to(cell(digit), { x: x - i * cellWidth, duration, ease: 'expo.out', overwrite: true });
        x += glyph[year[i]];
      });
    };

    const layout = () => {
      distance = Math.max(0, row.scrollWidth - innerWidth);
      section.style.height = `${distance + innerHeight}px`;
      // the timeline: one loose pen line along the foot of the stage, the ground the milestones stand on
      const w = innerWidth, y = stage.clientHeight - 22;
      let d = `M0 ${y}`;
      for (let x = 0; x < w; x += 160) d += `Q${x + 80} ${y + (x / 160) % 2 * 10 - 5} ${x + 160} ${y}`;
      linePath.setAttribute('d', d);
      years = miles.map(m => Number(m.dataset.year));
      centres = miles.map(m => m.offsetLeft + m.offsetWidth / 2);
      mapLeft = mapMile?.offsetLeft ?? 0;
      // Read all ten widths in a single layout pass. Fixed slots move into
      // proportionally spaced positions without reflowing the row each frame.
      const probes = Array.from('0123456789', ch => {
        const probe = document.createElement('span');
        probe.style.cssText = 'position:absolute;visibility:hidden';
        probe.textContent = ch;
        return probe;
      });
      roll.append(...probes);
      probes.forEach((probe, i) => { glyph[i] = probe.getBoundingClientRect().width; });
      probes.forEach(probe => probe.remove());
      cellWidth = Math.ceil(Math.max(...Object.values(glyph)));
      digits.forEach(d => { cell(d).style.width = `${cellWidth}px`; });
      position(current || String(years[0]), 0);
    };

    const setYear = (y: string) => {
      if (y === current) return;
      const prev = current;
      current = y;
      position(y, 0.42);
      y.split('').forEach((ch, i) => {
        const d = digits[i];
        if (!d || (prev && prev[i] === ch)) return;
        d.textContent = ch;
        gsap.fromTo(d, { yPercent: prev && y > prev ? 70 : -70, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.42, ease: 'expo.out' });
      });
    };

    const line$ = createDrawable(linePath);
    const st = ScrollTrigger.create({
      trigger: section,
      start: 'top top',
      end: 'bottom bottom',
      invalidateOnRefresh: true,
      onRefreshInit: layout,
      onUpdate: self => {
        const x = -distance * self.progress;
        gsap.set(row, { x });
        animate(line$, { draw: `0 ${self.progress.toFixed(4)}`, duration: 0 });
        // the year of whichever milestone is nearest a reading point that sweeps from left of centre to the right
        // as the track runs out, so the last card (which never reaches the middle) still gets its year
        const mid = innerWidth * (0.35 + 0.45 * self.progress) - x;
        let best = 0;
        centres.forEach((c, i) => { if (Math.abs(c - mid) < Math.abs(centres[best] - mid)) best = i; });
        setYear(String(years[best]));
        // the map draws while 2006 travels from the right edge to the middle
        if (map) {
          const left = mapLeft + x;
          drawMap(span(left, innerWidth * 0.9, innerWidth * 0.25));
        }
      },
    });
    layout();
    st.refresh();
    return () => { section.style.height = ''; gsap.set(row, { clearProps: 'transform' }); digits.forEach(d => { cell(d).style.width = ''; }); };
  });

  mm.add(`not all and ${WIDE}`, () => {
    if (!map) return;
    const o = { p: 0 };
    drawMap(0);
    const tw = gsap.to(o, {
      p: 1, ease: 'none', onUpdate: () => drawMap(o.p),
      scrollTrigger: { trigger: map, start: 'top 85%', end: 'bottom 70%', scrub: 1 },
    });
    return () => tw.kill();
  });
}
