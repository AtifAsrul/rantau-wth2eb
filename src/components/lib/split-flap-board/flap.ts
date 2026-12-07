// Split-flap drum, from the motion library's split-flap-board (Annnimate starter pack, no attribution required).
// Kept as shipped: the flap physics (fall power2.in, land power1.in, rebound), FALL/LAND/BOUNCE fractions, riffle
// speed-up, per-tile drums (digits, upper, lower), 0.015 column stagger and 0.12 row stagger, 0.36s landing period.
// Adapted: an ES module on our gsap; no arrow pill, keyboard or live region, because here the board is decoration
// (the same facts are written out as text next to it); colours and sizing live in flap.css.
import { gsap } from 'gsap';

const FALL_FRAC = 0.4;
const LAND_FRAC = 0.18;
const BOUNCE_UP_FRAC = 0.16;
const BOUNCE_DOWN_FRAC = 0.2;
const FALL_EASE = 'power2.in';
const LAND_EASE = 'power1.in';
const GLINT_PEAK = 0.07;
const GAP_SHADE = 0.45;
const RIFFLE_SPEEDUP = 0.35;
const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const LOWER = 'abcdefghijklmnopqrstuvwxyz';
const DIGITS = '0123456789';
const ROW_STAGGER = 0.12;
const SHADE_PEAK = 0.55;
const PERSPECTIVE = 320;

interface Tile {
  el: HTMLElement; halfTopChar: HTMLElement; halfBottomChar: HTMLElement;
  flapTop: HTMLElement; flapTopChar: HTMLElement; flapBottom: HTMLElement; flapBottomChar: HTMLElement;
  shade: HTMLElement; glint: HTMLElement; current: string;
}
export interface BoardOptions { duration?: number; stagger?: number; bounce?: number; cycles?: number; columns?: number }

const el = (tag: string, className: string) => { const n = document.createElement(tag); n.className = className; return n; };
const charSpan = (where: string) => { const s = el('span', `sfb_char sfb_char_${where}`); s.textContent = ' '; return s; };

function drumFor(fromChar: string, toChar: string) {
  const ref = toChar !== ' ' ? toChar : fromChar;
  if (/[0-9]/.test(ref)) return ' ' + DIGITS;
  if (/[A-Z]/.test(ref)) return ' ' + UPPER;
  if (/[a-z]/.test(ref)) return ' ' + LOWER;
  return ' ' + ref;
}

function buildTile(): Tile {
  const tile = el('div', 'sfb_tile');
  tile.setAttribute('aria-hidden', 'true');
  const halfTop = el('div', 'sfb_half sfb_half_top');
  const halfBottom = el('div', 'sfb_half sfb_half_bottom');
  const t: Tile = {
    el: tile, halfTopChar: charSpan('top'), halfBottomChar: charSpan('bottom'),
    flapTop: el('div', 'sfb_flap sfb_flap_top'), flapTopChar: charSpan('top'),
    flapBottom: el('div', 'sfb_flap sfb_flap_bottom'), flapBottomChar: charSpan('bottom'),
    shade: el('div', 'sfb_shade'), glint: el('div', 'sfb_glint'), current: ' ',
  };
  halfTop.append(t.halfTopChar);
  halfBottom.append(t.halfBottomChar, t.shade);
  t.flapTop.append(t.flapTopChar);
  t.flapBottom.append(t.flapBottomChar, t.glint);
  tile.append(halfTop, halfBottom, t.flapTop, t.flapBottom);
  return t;
}

function setTileChar(t: Tile, ch: string) {
  t.halfTopChar.textContent = t.halfBottomChar.textContent = t.flapTopChar.textContent = t.flapBottomChar.textContent = ch;
  t.current = ch;
}

/** Builds a board of tiles inside `stage` showing `first`, and returns flapTo(lines) to riffle to new lines. */
export function createBoard(stage: HTMLElement, first: string[], opts: BoardOptions = {}) {
  const duration = opts.duration ?? 0.36;
  const stagger = opts.stagger ?? 0.015;
  const bounce = Math.max(0, opts.bounce ?? 32);
  const cycles = Math.max(0, opts.cycles ?? 2);
  const columns = opts.columns ?? Math.max(1, ...first.map(l => l.length));
  const pad = (line: string) => line.slice(0, columns).padEnd(columns, ' ');

  stage.textContent = '';
  const board = el('div', 'sfb_board');
  const rows: Tile[][] = first.map(line => {
    const row = el('div', 'sfb_row');
    const tiles = pad(line).split('').map(ch => {
      const t = buildTile();
      setTileChar(t, ch);
      gsap.set([t.flapTop, t.flapBottom], { rotateX: 0, transformPerspective: PERSPECTIVE, force3D: true });
      gsap.set([t.shade, t.glint], { opacity: 0 });
      row.append(t.el);
      return t;
    });
    board.append(row);
    return tiles;
  });
  stage.append(board);

  function riffleSequence(fromChar: string, toChar: string) {
    const drum = drumFor(fromChar, toChar);
    const n = drum.length;
    let i = Math.max(0, drum.indexOf(fromChar));
    const end = Math.max(0, drum.indexOf(toChar));
    if (fromChar === toChar) return [];
    if (i === end) return [toChar];
    const seq: string[] = [];
    while (i !== end) { i = (i + 1) % n; seq.push(drum[i]); }
    const steps = cycles + 1;
    if (seq.length <= steps) return seq;
    const last = seq.length - 1;
    const thinned: string[] = [];
    for (let s = 0; s < steps - 1; s += 1) thinned.push(seq[Math.floor((s * last) / (steps - 1))]);
    thinned.push(seq[last]);
    return thinned;
  }

  function addFlap(tl: gsap.core.Timeline, t: Tile, outChar: string, inChar: string, at: number, period: number) {
    const fall = period * FALL_FRAC, land = period * LAND_FRAC, up = period * BOUNCE_UP_FRAC, down = period * BOUNCE_DOWN_FRAC;
    tl.call(() => {
      t.flapTopChar.textContent = outChar;
      t.halfTopChar.textContent = inChar;
      t.flapBottomChar.textContent = inChar;
      gsap.set(t.flapTop, { rotateX: 0 });
      gsap.set(t.flapBottom, { rotateX: 90 });
    }, undefined, at);
    tl.to(t.flapTop, { rotateX: -90, duration: fall, ease: FALL_EASE, force3D: true }, at);
    tl.to(t.shade, { opacity: SHADE_PEAK, duration: fall, ease: 'power2.in' }, at);
    tl.call(() => {
      t.halfBottomChar.textContent = inChar;
      t.flapTopChar.textContent = inChar;
      gsap.set(t.flapTop, { rotateX: 0 });
      t.current = inChar;
    }, undefined, at + fall);
    tl.to(t.flapBottom, { rotateX: 0, duration: land, ease: LAND_EASE, force3D: true }, at + fall);
    if (bounce > 0) {
      tl.to(t.flapBottom, { rotateX: bounce, duration: up, ease: 'power1.out', force3D: true }, at + fall + land);
      tl.to(t.flapBottom, { rotateX: 0, duration: down, ease: 'power1.in', force3D: true }, at + fall + land + up);
      tl.to(t.glint, { opacity: GLINT_PEAK * Math.min(1, bounce / 32), duration: up, ease: 'power1.out' }, at + fall + land);
      tl.to(t.glint, { opacity: 0, duration: down, ease: 'power1.in' }, at + fall + land + up);
      tl.to(t.shade, { opacity: 0, duration: land, ease: 'power2.out' }, at + fall);
      tl.to(t.shade, { opacity: GAP_SHADE * Math.min(1, bounce / 32), duration: up, ease: 'power1.out' }, at + fall + land);
      tl.to(t.shade, { opacity: 0, duration: down, ease: 'power1.in' }, at + fall + land + up);
    } else {
      tl.to(t.shade, { opacity: 0, duration: land, ease: 'power2.out' }, at + fall);
    }
  }

  function flapPeriod(i: number, count: number) {
    const fast = duration / (1 + cycles * RIFFLE_SPEEDUP);
    if (count <= 1) return duration;
    return fast + (duration - fast) * (i / (count - 1));
  }

  function tileTimeline(t: Tile, toChar: string) {
    const seq = riffleSequence(t.current, toChar);
    const tl = gsap.timeline();
    let prev = t.current, cursor = 0;
    seq.forEach((ch, i) => {
      const period = flapPeriod(i, seq.length);
      addFlap(tl, t, prev, ch, cursor, period);
      cursor += period;
      prev = ch;
    });
    return tl;
  }

  let master: gsap.core.Timeline | null = null;
  function flapTo(lines: string[]) {
    master?.progress(1).kill();
    master = gsap.timeline({ onComplete: () => { master = null; } });
    rows.forEach((tiles, r) => {
      const target = pad(lines[r] ?? '');
      const rowTl = gsap.timeline();
      let any = false;
      tiles.forEach((t, c) => {
        if (t.current === target[c]) return;
        any = true;
        rowTl.add(tileTimeline(t, target[c]), c * stagger);
      });
      if (any) master!.add(rowTl, r * ROW_STAGGER);
    });
    return master;
  }

  return { flapTo, board };
}
