// The gasing, drawn twice: side view (preloader) and from above (menu, menu button).
// Ink line + solid ink band, paper fill; everything uses currentColor so it flips on dark panels.

/** Side view. viewBox centred on the top's widest point. `wound` adds the string wraps. */
export function gasingSide(wound = false) {
  return `<svg viewBox="-100 -80 200 170" class="gasing-side" aria-hidden="true" focusable="false">
  <g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
    <path class="g-body" fill="var(--g-fill, var(--paper))" d="M-80 -16C-80 -38-44 -48 0-48S80-38 80-16C80-6 70 4 52 18 34 32 14 44 0 54-14 44-34 32-52 18-70 4-80-6-80-16Z"/>
    <path class="g-band" fill="currentColor" d="M-79.5 -12C-40 0 40 0 79.5-12 79 -6 77 -1 74 3 40 14-40 14-74 3-77-1-79-6-79.5-12Z"/>
    <g class="g-spin" stroke="var(--g-fill, var(--paper))" stroke-width="2.4"><path d="M-50 -1v6M-22 2v8M8 3v8M36 0v7M62 -5v6"/></g>
    <path d="M-44 -40C-30 -44-14 -46 0 -46" stroke-width="2"/>
    <path d="M-10 -48-8 -62H8L10 -48" fill="var(--g-fill, var(--paper))"/>
    <path d="M-8 -62C-4 -66 4 -66 8 -62"/>
    <path d="M0 54V74" stroke-width="3.6"/>
    <path d="M-36 24C-20 30 20 30 36 24M-22 36C-10 40 10 40 22 36" stroke-width="1.6" opacity=".55"/>
    ${wound ? `<g class="g-wraps" stroke-width="2.6">
      <path pathLength="1" d="M-58 16C-30 30 30 30 58 16"/>
      <path pathLength="1" d="M-46 26C-22 38 22 38 46 26"/>
      <path pathLength="1" d="M-32 36C-14 46 14 46 32 36"/>
    </g>` : ''}
  </g>
</svg>`;
}

/** From above: rings, a solid ink band with paper ticks (so the spin reads), the knob. */
export function gasingTop(cls = '') {
  return `<svg viewBox="-100 -100 200 200" class="gasing-top ${cls}" aria-hidden="true" focusable="false">
  <g fill="none" stroke="currentColor" stroke-linecap="round">
    <circle r="92" stroke-width="1.2" stroke-dasharray="2 9" opacity=".6" class="g-blur"/>
    <circle r="80" stroke-width="3.2" fill="var(--g-fill, var(--paper))"/>
    <circle r="67" stroke-width="13" class="g-ring"/>
    <g stroke="var(--g-fill, var(--paper))" stroke-width="2.6">
      ${Array.from({ length: 12 }, (_, i) => { const a = (i * 30 * Math.PI) / 180; const r1 = 61, r2 = 73; return `<path d="M${(Math.cos(a) * r1).toFixed(1)} ${(Math.sin(a) * r1).toFixed(1)}L${(Math.cos(a) * r2).toFixed(1)} ${(Math.sin(a) * r2).toFixed(1)}"/>`; }).join('')}
    </g>
    <path d="M0 -44A44 44 0 0 1 44 0M0 44A44 44 0 0 1 -44 0" stroke-width="2.2"/>
    <path d="M-30 -10A32 32 0 0 1 10 -30M30 10A32 32 0 0 1 -10 30" stroke-width="1.6" opacity=".6"/>
    <circle r="14" stroke-width="3" fill="var(--g-fill, var(--paper))"/>
    <circle r="5" fill="currentColor" stroke="none"/>
  </g>
</svg>`;
}
