// The intro, as beats (Web Animations API, no library, so it costs nothing before first paint):
//  1. hang   0.0–1.2s  the wound top sways on its string while the counter runs to 100
//  2. yank   1.2–1.7s  the wraps unwind, the string whips up and away, the top drops
//  3. spin   1.7–2.5s  it lands, wobbles and spins; speed lines
//  4. tip    2.5–2.8s  side view flattens into the view from above
//  5. home   2.8–3.4s  the top flies into the menu button while the paper wipes up
// The page underneath is fully painted the whole time; the intro only covers it.
const E = 'cubic-bezier(0.22, 1, 0.36, 1)';
const IN = 'cubic-bezier(0.55, 0, 0.9, 0.3)';

export function runIntro() {
  const root = document.documentElement;
  const intro = document.getElementById('intro');
  if (!intro || !root.classList.contains('intro-on')) { intro?.remove(); return; }
  const $ = <T extends Element = HTMLElement>(s: string) => intro.querySelector(s) as unknown as T;
  const hang = $('[data-hang]'), str = $('[data-string]'), side = $('[data-side]'), lines = $('[data-lines]'),
    shadow = $('[data-shadow]'), fly = $('[data-fly]'), pct = $('[data-pct]'), bg = $('.intro-bg');
  const wraps = [...intro.querySelectorAll<SVGPathElement>('.g-wraps path')];
  const ticks = intro.querySelector('.intro-side .g-spin') as SVGGElement | null;
  const anims: Animation[] = [];
  const play = (el: Element | null, k: Keyframe[], o: KeyframeAnimationOptions) => { if (!el) return Promise.resolve(); const a = el.animate(k, { fill: 'forwards', ...o }); anims.push(a); return a.finished.catch(() => {}); };
  const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
  let done = false;

  const finish = () => {
    if (done) return; done = true;
    anims.forEach(a => a.cancel());
    try { sessionStorage.setItem('rantau-intro', '1'); } catch {}
    root.classList.remove('intro-on');
    intro.remove();
    document.dispatchEvent(new CustomEvent('intro:done'));
  };
  $('[data-skip]').addEventListener('click', finish);
  addEventListener('keydown', e => { if (e.key === 'Escape') finish(); }, { once: true });

  // 1. hang + count
  play(hang, [{ rotate: '-4deg' }, { rotate: '4deg' }], { duration: 900, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });
  const t0 = performance.now();
  const count = () => new Promise<void>(res => {
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / 1100);
      pct.textContent = String(Math.round(100 * (1 - Math.pow(1 - p, 3))));
      p < 1 && !done ? requestAnimationFrame(tick) : res();
    };
    requestAnimationFrame(tick);
  });

  (async () => {
    await Promise.all([count(), document.fonts?.ready]);
    if (done) return;
    // 2. yank
    anims[0]?.cancel();
    wraps.forEach((w, i) => play(w, [{ strokeDasharray: '1 1', strokeDashoffset: 0 }, { strokeDasharray: '1 1', strokeDashoffset: -1 }], { duration: 260, delay: i * 70, easing: IN }));
    play(str, [{ transform: 'translateY(0)' }, { transform: 'translateY(-110vh) scaleX(.6)' }], { duration: 520, delay: 120, easing: IN });
    play(pct.parentElement, [{ opacity: 1 }, { opacity: 0, transform: 'translateY(30%)' }], { duration: 400, easing: IN });
    await play(hang, [{ transform: 'translateY(0)' }, { transform: 'translateY(34vh)' }], { duration: 480, delay: 160, easing: IN });
    if (done) return;
    // 3. land + spin
    play(side, [{ transform: 'scale(1.06, .9)' }, { transform: 'scale(1)' }], { duration: 260, easing: E });
    play(shadow, [{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
    play(lines, [{ opacity: 0 }, { opacity: 1 }, { opacity: .4 }, { opacity: 1 }], { duration: 700 });
    play(ticks, [{ transform: 'translateX(0)' }, { transform: 'translateX(-28px)' }], { duration: 90, iterations: Infinity, easing: 'linear' });
    await play(side, [
      { rotate: '0deg', translate: '0 0' }, { rotate: '-5deg', translate: '-6px 0' }, { rotate: '4deg', translate: '5px 0' },
      { rotate: '-3deg', translate: '-3px 0' }, { rotate: '2deg', translate: '2px 0' }, { rotate: '0deg', translate: '0 0' },
    ], { duration: 760, easing: 'ease-in-out', composite: 'add' } as KeyframeAnimationOptions);
    if (done) return;
    // 4. tip over to the view from above
    play(lines, [{ opacity: 1 }, { opacity: 0 }], { duration: 200 });
    play(shadow, [{ opacity: 1 }, { opacity: 0 }], { duration: 200 });
    play(hang, [{ transform: 'translateY(34vh) scaleY(1)', opacity: 1 }, { transform: 'translateY(34vh) scaleY(.25)', opacity: 0 }], { duration: 300, easing: IN });
    await play(fly, [{ opacity: 0, transform: 'scaleY(.25)' }, { opacity: 1, transform: 'scaleY(1)' }], { duration: 320, delay: 120, easing: E });
    if (done) return;
    // 5. home: fly into the menu button, wipe the paper away
    const target = document.querySelector('[data-menu-icon]')?.getBoundingClientRect();
    const from = fly.getBoundingClientRect();
    if (target && target.width) {
      const dx = target.left + target.width / 2 - (from.left + from.width / 2);
      const dy = target.top + target.height / 2 - (from.top + from.height / 2);
      play(fly, [{ transform: 'translate(0,0) scale(1)' }, { transform: `translate(${dx}px, ${dy}px) scale(${target.width / from.width})` }], { duration: 620, easing: 'cubic-bezier(0.65, 0, 0.35, 1)' });
    }
    intro.querySelectorAll('.intro-l, .intro-r, .intro-skip').forEach(el => play(el, [{ opacity: 1 }, { opacity: 0 }], { duration: 200 }));
    await play(bg, [{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 0 100% 0)' }], { duration: 700, delay: 120, easing: 'cubic-bezier(0.76, 0, 0.24, 1)' });
    finish();
  })();
  // never trap anyone behind the intro
  wait(6000).then(finish);
}
