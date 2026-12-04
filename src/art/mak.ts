// Mak calling the kids home. Placeholder ink drawing, replaced by the traced
// illustration once the art pipeline delivers it. The mouth and shout lines
// switch with html[data-shout].
export const makSvg = `
<svg class="mak" viewBox="0 0 220 260" aria-hidden="true" focusable="false">
  <g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
    <path class="mak-steps" d="M30 232h160M22 246h176M38 218h144M60 218v28M160 218v28" />
    <path d="M76 132c-10 30-18 62-22 86h112c-4-24-12-56-22-86" fill="var(--paper)" />
    <path d="M70 176c26 6 54 6 80 0M66 198c30 7 58 7 88 0" stroke-width="1.6" />
    <g stroke-width="0" fill="currentColor"><circle cx="86" cy="186" r="2"/><circle cx="110" cy="188" r="2"/><circle cx="134" cy="186" r="2"/><circle cx="98" cy="208" r="2"/><circle cx="122" cy="208" r="2"/></g>
    <path d="M110 46c-28 0-44 22-42 46 1 18 6 30 10 42 20 10 44 10 64 0 4-12 9-24 10-42 2-24-14-46-42-46z" fill="currentColor" />
    <path d="M110 66c-14 0-22 12-22 26 0 16 9 28 22 28s22-12 22-28c0-14-8-26-22-26z" fill="var(--paper)" />
    <path d="M97 86c3-2 6-2 9 0M114 86c3-2 6-2 9 0" />
    <path d="M110 92c-1 4-1 6 2 7" stroke-width="1.8" />
    <path class="mak-mouth-closed" d="M104 106c4 2 8 2 12 0" />
    <ellipse class="mak-mouth-open" cx="112" cy="108" rx="6" ry="7" fill="currentColor" />
    <path d="M146 140c10 10 10 28 2 40-4 6-10 6-14 2" fill="var(--paper)" />
    <path d="M134 182c-4-14-2-34 8-44 4-4 8-4 10-1 4 6-1 16-6 22" fill="var(--paper)" />
    <path class="mak-hand" d="M126 104c4-8 12-12 18-10 6 2 6 10 1 16-4 4-10 5-14 4" fill="var(--paper)" />
    <path d="M74 140c-10 12-14 30-8 42 3 6 10 6 13 0" fill="var(--paper)" />
    <g class="mak-shout" stroke-width="2.6">
      <path d="M156 92l26-12" /><path d="M160 106l30 0" /><path d="M156 120l26 12" />
    </g>
  </g>
</svg>`;
