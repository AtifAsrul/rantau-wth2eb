// Typing garden: mirrors a text field into a large Instrument Serif line in `stage`, after type-garden.vercel.app.
// Letters glide to stay centred, spring in, wither on delete and lean to the pointer; about every second or third
// letter grows a bunga raya sprig. The real <input> stays the accessible control; the SVG is aria-hidden decoration.
// sendAway(stage) folds the word into an airmail envelope and flies it off. Mock only: nothing is sent or stored.
//
// Stage needs a height from CSS. Colours read --paper, --navy, --red and --garden-ink when the page defines them.
// After sendAway resolves, the caller clears input.value (the garden is already empty, so they stay in step).
import { gsap } from 'gsap';
import { hash } from '../utils/hand';
import { reduceMotion, finePointer } from '../utils/motion';
import { diffText, layoutLine, mulberry32, type TextDiff } from './garden-core';

const NS = 'http://www.w3.org/2000/svg';
const FONT = '100px "Instrument Serif"'; // glyphs are drawn at 100 units and scaled, so all geometry below is per 100px
const GLIDE = 80; // ms time constant: k = 1 - exp(-dt / 80)
const WITHER = 300;
const GROW = 600;
const SPRIG_DONE = 1100;

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const backOut = (t: number) => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2;
const f2 = (n: number) => n.toFixed(2);

const CSS = `
.garden{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none}
.g-ink{fill:var(--garden-ink,var(--navy,#0B1033))}
.g-ph{fill:var(--garden-ink,var(--navy,#0B1033));opacity:.28;font-style:italic;transition:opacity .3s}
.g-stem,.g-line{fill:none;stroke:var(--navy,#0B1033);stroke-linecap:round;stroke-linejoin:round}
.g-leaf{fill:var(--paper,#F5F6FA);stroke:var(--navy,#0B1033);stroke-width:2;stroke-linejoin:round}
.g-petal{fill:var(--red,#B4182D);stroke:var(--navy,#0B1033);stroke-width:1.4;stroke-linejoin:round}
.g-eye{fill:#6E0E1C}
.g-dot{fill:var(--navy,#0B1033)}
.g-paper{fill:var(--paper,#F5F6FA)}
.g-red{fill:var(--red,#B4182D)}
.g-navy{fill:var(--navy,#0B1033)}
.g-caret{fill:var(--red,#B4182D);opacity:0}
.is-focus .g-caret{opacity:1;animation:g-blink 800ms steps(1,end) 300ms infinite}
@keyframes g-blink{50%{opacity:0}}
@media (prefers-reduced-motion:reduce){.is-focus .g-caret{animation:none}}
`;

type Sprig = { stem: SVGPathElement; leaves: { el: SVGGElement; at: number }[]; flower: SVGGElement; spin: number };
type Glyph = {
  ch: string; el: SVGGElement; w: number; // advance in em
  x: number; tx: number; s: number; v: number; lean: number;
  born: number; died: number; sprig?: Sprig;
};
type Garden = { send(): Promise<void> };

const gardens = new WeakMap<HTMLElement, Garden>();
let envelopes = 0;

function make<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}, parent?: Element) {
  const el = document.createElementNS(NS, tag);
  for (const k in attrs) el.setAttribute(k, String(attrs[k]));
  parent?.append(el);
  return el;
}

/** Bunga raya sprig in letter space: stem from inside the letter's top, two leaves, five-petal flower at the tip. */
function makeSprig(parent: SVGGElement, seed: number): Sprig {
  const r = mulberry32(seed);
  const y0 = -30, h = 50 + r() * 46, b = (r() * 2 - 1) * 20;
  const P = [[0, y0], [b * 0.2 + (r() - 0.5) * 6, y0 - h * 0.4], [b * 1.1, y0 - h * 0.75], [b, y0 - h]];
  const g = make('g', {}, parent);
  const stem = make('path', {
    class: 'g-stem', 'stroke-width': 3, pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1,
    d: `M${P[0]}C${P[1]} ${P[2]} ${P[3]}`,
  }, g);
  const at = (t: number) => { // point and tangent angle on the cubic
    const u = 1 - t, w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
    const d = [3 * u * u, 6 * u * t, 3 * t * t];
    const p = [0, 1].map(i => w.reduce((s, c, k) => s + c * P[k][i], 0));
    const tan = [0, 1].map(i => d.reduce((s, c, k) => s + c * (P[k + 1][i] - P[k][i]), 0));
    return { p, deg: (Math.atan2(tan[1], tan[0]) * 180) / Math.PI };
  };
  const side = r() < 0.5 ? -1 : 1;
  const leaves = [0.36 + r() * 0.1, 0.6 + r() * 0.1].map((t, i) => {
    const { p, deg } = at(t), len = 15 + r() * 6, s = i ? -side : side;
    const outer = make('g', { transform: `translate(${f2(p[0])} ${f2(p[1])}) rotate(${f2(deg + s * 58)})` }, g);
    const el = make('g', { transform: 'scale(0)' }, outer);
    make('path', { class: 'g-leaf', d: `M0 0C5 -6 ${len * 0.7} -6 ${len} 0C${len * 0.7} 6 5 6 0 0Z` }, el);
    make('path', { class: 'g-line', 'stroke-width': 1.1, d: `M2 0L${f2(len * 0.75)} 0` }, el);
    return { el, at: t };
  });
  const tip = make('g', { transform: `translate(${f2(P[3][0])} ${f2(P[3][1])}) rotate(${f2(r() * 72)})` }, g);
  const flower = make('g', { transform: 'scale(0)' }, tip);
  const L = 13 + r() * 5;
  for (let i = 0; i < 5; i++) { // broad petals with a notched, ruffled tip
    const a = i * 72 + (r() - 0.5) * 12, l = L * (0.9 + r() * 0.2);
    make('path', {
      class: 'g-petal', transform: `rotate(${f2(a)})`,
      d: `M0 0C${f2(-0.62 * l)} ${f2(-0.2 * l)} ${f2(-0.66 * l)} ${f2(-0.92 * l)} ${f2(-0.16 * l)} ${f2(-l)}Q0 ${f2(-0.88 * l)} ${f2(0.16 * l)} ${f2(-l)}C${f2(0.66 * l)} ${f2(-0.92 * l)} ${f2(0.62 * l)} ${f2(-0.2 * l)} 0 0Z`,
    }, flower);
  }
  make('circle', { class: 'g-eye', r: f2(L * 0.24) }, flower);
  const sa = r() * Math.PI * 2, sx = Math.cos(sa) * L * 1.2, sy = Math.sin(sa) * L * 1.2;
  make('path', { class: 'g-line', 'stroke-width': 1.6, d: `M0 0L${f2(sx)} ${f2(sy)}` }, flower);
  for (let i = 0; i < 3; i++) make('circle', { class: 'g-dot', r: 1.7, cx: f2(sx + (i - 1) * 2.6 * Math.sin(sa)), cy: f2(sy - (i - 1) * 2.6 * Math.cos(sa)) }, flower);
  return { stem, leaves, flower, spin: (r() - 0.5) * 80 };
}

function growSprig(sp: Sprig, age: number) {
  const p = easeOut(clamp01(age / GROW));
  sp.stem.setAttribute('stroke-dashoffset', f2(1 - p));
  for (const l of sp.leaves) l.el.setAttribute('transform', `scale(${f2(Math.max(0, backOut(clamp01((age - l.at * GROW * 0.7) / 260))))})`);
  const fl = clamp01((age - 420) / 420);
  sp.flower.setAttribute('transform', `rotate(${f2((1 - fl) * sp.spin)}) scale(${f2(Math.max(0, backOut(fl)))})`);
}

export function initGarden(input: HTMLInputElement, stage: HTMLElement): () => void {
  const svg = make('svg', { class: 'garden', 'aria-hidden': 'true', focusable: 'false' });
  svg.innerHTML = `<style>${CSS}</style>`;
  const word = make('g', {}, svg);
  const ph = make('text', { class: 'g-ph', 'text-anchor': 'middle', 'font-family': 'Instrument Serif' }, svg);
  const caret = make('rect', { class: 'g-caret', rx: 1 }, svg);
  ph.textContent = input.placeholder;
  if (getComputedStyle(stage).position === 'static') stage.style.position = 'relative';
  stage.append(svg);
  // the real text is transparent, so show a selection on the drawn line instead
  document.addEventListener('selectionchange', () => {
    const on = document.activeElement === input && input.selectionStart !== input.selectionEnd;
    if (on) stage.dataset.selected = ''; else delete stage.dataset.selected;
  });

  const plain = reduceMotion();
  const ctx = document.createElement('canvas').getContext('2d')!;
  let W = 0, H = 0, base = 0, baseY = 0;
  let fs = 0, targetFs = 0, caretX = 0, caretTx = 0;
  let live: Glyph[] = [], dying: Glyph[] = [];
  let prev = '';
  let px = NaN, py = NaN; // pointer in stage px, NaN when away
  let raf = 0, last = 0, visible = true, sending = false;

  const edgesOf = (text: string) => {
    ctx.font = FONT;
    const e = [0];
    for (let i = 1; i <= text.length; i++) e.push(ctx.measureText(text.slice(0, i)).width / 100);
    return e;
  };

  function relayout() {
    const text = live.map(g => g.ch).join('');
    const e = edgesOf(text);
    const L = layoutLine(e, base, W * 0.88);
    targetFs = L.size;
    live.forEach((g, i) => { g.tx = W / 2 + L.xs[i]; g.w = e[i + 1] - e[i]; if (Number.isNaN(g.x)) g.x = g.tx; });
    caretTx = W / 2 + L.width / 2 + L.size * 0.06;
    ph.style.opacity = text ? '0' : '';
    if (plain) { fs = targetFs; caretX = caretTx; live.forEach(g => (g.x = g.tx)); draw(performance.now()); }
    else wake();
  }

  function apply(d: TextDiff, now: number) {
    for (const g of live.splice(d.at, d.removed.length)) {
      if (plain) g.el.remove();
      else { g.died = now; dying.push(g); }
    }
    const born = [...d.inserted].map((ch, i): Glyph => {
      const el = make('g', {}, word);
      const g: Glyph = { ch, el, w: 0, x: NaN, tx: 0, s: plain ? 1 : 0, v: 0, lean: 0, born: now, died: 0 };
      const before = i ? null : live[d.at - 1];
      if (!plain && ch.trim() && !before?.sprig && mulberry32(hash(`${d.at + i}:${ch}`))() < 0.55) g.sprig = makeSprig(el, hash(`sprig:${d.at + i}:${ch}`));
      const t = make('text', { class: 'g-ink', 'font-family': 'Instrument Serif', 'font-size': 100 }, el);
      t.textContent = ch;
      return g;
    });
    // no two sprigs side by side: drop a newborn's sprig if its left neighbour just got one
    born.forEach((g, i) => { if (i && born[i - 1].sprig && g.sprig) { g.sprig.stem.parentElement!.remove(); g.sprig = undefined; } });
    live.splice(d.at, 0, ...born);
    relayout();
  }

  function draw(now: number) {
    for (const g of live) {
      const t = g.el.lastElementChild as SVGTextElement;
      t.setAttribute('x', f2(-g.w * 50));
      g.el.setAttribute('transform', `translate(${f2(g.x + (g.w * fs) / 2)} ${f2(baseY)}) rotate(${f2(g.lean)}) scale(${(g.s * fs) / 100})`);
      if (g.sprig && now - g.born < SPRIG_DONE + 50) growSprig(g.sprig, now - g.born);
    }
    caret.setAttribute('x', f2(caretX));
    caret.setAttribute('y', f2(baseY - fs * 0.72));
    caret.setAttribute('width', f2(Math.max(3, fs * 0.06)));
    caret.setAttribute('height', f2(fs * 0.86));
  }

  function frame(now: number) {
    raf = 0;
    const dt = Math.min(50, now - last);
    last = now;
    const k = 1 - Math.exp(-dt / GLIDE);
    const kl = 1 - Math.pow(1 - 0.07, dt / 16.667); // 0.07 per 60 fps frame
    let busy = false;

    fs += (targetFs - fs) * k;
    if (Math.abs(targetFs - fs) > 0.05) busy = true; else fs = targetFs;
    caretX += (caretTx - caretX) * k;
    if (Math.abs(caretTx - caretX) > 0.05) busy = true; else caretX = caretTx;

    const reach = Math.max(260, 3.2 * fs), sdt = dt / 1000;
    for (const g of live) {
      g.x += (g.tx - g.x) * k;
      if (Math.abs(g.tx - g.x) > 0.05) busy = true; else g.x = g.tx;
      g.v += ((1 - g.s) * 380 - g.v * 22) * sdt; // springy arrival, about 12% overshoot
      g.s += g.v * sdt;
      if (Math.abs(1 - g.s) > 0.002 || Math.abs(g.v) > 0.01) busy = true; else { g.s = 1; g.v = 0; }
      let aim = 0;
      if (!Number.isNaN(px)) {
        const dx = px - (g.x + (g.w * fs) / 2), dist = Math.hypot(dx, py - (baseY - fs * 0.35));
        const t = clamp01(1 - dist / reach);
        aim = Math.max(-1, Math.min(1, dx / (reach * 0.5))) * 14 * t * t * (3 - 2 * t);
      }
      g.lean += (aim - g.lean) * kl;
      if (Math.abs(aim - g.lean) > 0.05) busy = true; else g.lean = aim;
      if (g.sprig && now - g.born < SPRIG_DONE) busy = true;
    }
    dying = dying.filter(g => {
      const t = (now - g.died) / WITHER;
      if (t >= 1) { g.el.remove(); return false; }
      const s = 1 - easeOut(t);
      g.el.setAttribute('opacity', f2(s));
      g.el.setAttribute('transform', `translate(${f2(g.x + (g.w * fs) / 2)} ${f2(baseY)}) rotate(${f2(g.lean)}) scale(${(g.s * s * fs) / 100})`);
      busy = true;
      return true;
    });
    draw(now);
    if (busy && visible) raf = requestAnimationFrame(frame);
  }

  function wake() {
    if (raf || !visible || sending || plain) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function resize() {
    W = stage.clientWidth; H = stage.clientHeight;
    base = H * 0.46; baseY = H * 0.8;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    ph.setAttribute('x', f2(W / 2)); ph.setAttribute('y', f2(baseY));
    ph.setAttribute('font-size', f2(Math.min(base * 0.6, (W * 0.88) / Math.max(1, edgesOf(input.placeholder).at(-1)!))));
    if (!fs) fs = targetFs = base;
    relayout();
  }

  function clear() {
    for (const g of [...live, ...dying]) g.el.remove();
    live = []; dying = []; prev = '';
    relayout();
  }

  const onInput = () => {
    if (sending) return;
    const next = input.value;
    const d = diffText(prev, next);
    prev = next;
    apply(d, performance.now());
    caret.style.animation = 'none'; // solid for 300 ms after a keypress, then blink again
    void caret.getBoundingClientRect();
    caret.style.animation = '';
  };
  const onFocus = () => svg.classList.toggle('is-focus', document.activeElement === input);
  const onClick = () => input.focus();
  const onMove = (e: PointerEvent) => {
    if (!visible) return;
    const r = stage.getBoundingClientRect();
    px = e.clientX - r.left; py = e.clientY - r.top;
    wake();
  };
  const onLeave = () => { px = py = NaN; wake(); };

  input.addEventListener('input', onInput);
  input.addEventListener('focus', onFocus);
  input.addEventListener('blur', onFocus);
  stage.addEventListener('click', onClick);
  const fine = !plain && finePointer();
  if (fine) { addEventListener('pointermove', onMove, { passive: true }); document.documentElement.addEventListener('pointerleave', onLeave); }
  const ro = new ResizeObserver(resize);
  ro.observe(stage);
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake(); });
  io.observe(stage);
  document.fonts?.load(FONT).then(() => { resize(); });

  resize();
  onFocus();
  if (input.value) onInput();

  gardens.set(stage, {
    send() {
      if (plain || !live.length) { clear(); return Promise.resolve(); }
      sending = true;
      cancelAnimationFrame(raf); raf = 0;
      svg.classList.remove('is-focus');
      const box = word.getBBox();
      const cx = W / 2, cy = baseY - fs * 0.45;
      const env = envelope(svg, Math.min(W * 0.42, 240));
      const flap = env.lastElementChild!;
      gsap.set(env, { x: cx, y: cy });
      return new Promise<void>(done => {
        gsap.timeline({
          onComplete() {
            env.remove();
            gsap.set(word, { clearProps: 'all' });
            sending = false;
            clear();
            onFocus();
            done();
          },
        })
          .from(env, { scale: 0.6, opacity: 0, duration: 0.35, ease: 'back.out(1.6)', transformOrigin: '50% 50%' })
          .to(word, { scale: 0.18, opacity: 0, y: cy - (box.y + box.height / 2), duration: 0.5, ease: 'power2.in', transformOrigin: '50% 50%' }, 0.05)
          .fromTo(flap, { scaleY: -1 }, { scaleY: 1, duration: 0.32, ease: 'power2.inOut', transformOrigin: '50% 0%' }, 0.5)
          .to(env, { y: cy - 14, rotation: -5, duration: 0.28, ease: 'power2.out' }, 0.85)
          .to(env, { x: cx + W * 0.85, y: cy - H * 1.5, rotation: 16, scale: 0.5, duration: 0.8, ease: 'power2.in' }, 1.1)
          .to(env, { opacity: 0, duration: 0.25 }, 1.65);
      });
    },
  });

  return () => {
    cancelAnimationFrame(raf);
    input.removeEventListener('input', onInput);
    input.removeEventListener('focus', onFocus);
    input.removeEventListener('blur', onFocus);
    stage.removeEventListener('click', onClick);
    if (fine) { removeEventListener('pointermove', onMove); document.documentElement.removeEventListener('pointerleave', onLeave); }
    ro.disconnect(); io.disconnect();
    svg.remove();
    gardens.delete(stage);
  };
}

/** Airmail envelope centred on 0,0: diagonal red/navy stripe border, stamp, address lines; the flap is the last child. */
function envelope(svg: SVGSVGElement, w: number) {
  const h = w * 0.62, id = `garden-air-${++envelopes}`;
  const g = make('g', {}, svg);
  g.innerHTML = `
    <defs><pattern id="${id}" patternUnits="userSpaceOnUse" width="28" height="28" patternTransform="rotate(45)">
      <rect class="g-paper" width="28" height="28"/><rect class="g-red" width="9" height="28"/><rect class="g-navy" x="14" width="9" height="28"/>
    </pattern></defs>
    <rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="3" fill="url(#${id})"/>
    <rect class="g-paper" x="${-w / 2 + 9}" y="${-h / 2 + 9}" width="${w - 18}" height="${h - 18}"/>
    <rect class="g-line" x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="3" stroke-width="1.5"/>
    <path class="g-line" stroke-width="1.2" opacity=".45" d="M${-w / 2 + 9} ${h / 2 - 9}L0 ${h * 0.05}L${w / 2 - 9} ${h / 2 - 9}"/>
    <rect class="g-red" x="${w / 2 - 40}" y="${-h / 2 + 16}" width="22" height="27" rx="1"/>
    <circle class="g-paper" cx="${w / 2 - 29}" cy="${-h / 2 + 29.5}" r="5"/>
    <path class="g-line" stroke-width="1.3" opacity=".7" d="M${-w * 0.22} ${h * 0.12}h${w * 0.3}M${-w * 0.22} ${h * 0.24}h${w * 0.22}"/>
    <path class="g-paper" stroke="var(--navy,#0B1033)" stroke-width="1.4" stroke-linejoin="round" d="M${-w / 2} ${-h / 2}L0 ${h * 0.14}L${w / 2} ${-h / 2}Z"/>`;
  return g;
}

/** Fold the typed word into an airmail envelope and fly it off up-right. Resolves when it has gone. */
export function sendAway(stage: HTMLElement): Promise<void> {
  return gardens.get(stage)?.send() ?? Promise.resolve();
}
