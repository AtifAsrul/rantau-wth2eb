// Set by hand: a small seeded tilt and nudge for headings, figures and notes, so the page looks placed by a person
// rather than snapped to a grid. Seeded from the element's own text, so it is identical on every build and reload,
// and it is a transform only (see [data-hand] in global.css), so layout and reading order never move.

/** FNV-1a: a stable 32-bit hash of a string. */
export function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** A deterministic 0..1 value for (text, salt). */
export function seeded(text: string, salt = 0): number {
  return (hash(`${salt}:${text}`) % 10000) / 10000;
}

/**
 * Props for an element that should look set by hand, or none for about three in four elements.
 * `force` always tilts (for elements that are meant to be crooked, like a postmark).
 */
export function hand(text: string, { force = false, max = 1.4, nudge = 0.4 } = {}): Record<string, string> {
  if (!force && seeded(text, 1) > 0.27) return {};
  const tilt = (seeded(text, 2) * 2 - 1) * max;
  const shift = (seeded(text, 3) * 2 - 1) * nudge;
  return { 'data-hand': '', style: `--tilt:${tilt.toFixed(2)}deg;--nudge:${shift.toFixed(2)}rem` };
}
