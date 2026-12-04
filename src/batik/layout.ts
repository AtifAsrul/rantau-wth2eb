// Sarong panel geometry, word layout and the typing diff. Pure: no DOM, so it runs under plain node.

export type Rect = { x: number; y: number; w: number; h: number };
export type Panel = { tepiTop: Rect; tepiBot: Rect; kepala: Rect; badan: Rect; vertical: boolean };

/**
 * A sarong in miniature: tepi borders top and bottom, the kepala on about a third of the cloth
 * (a side band when the canvas is wide, a top band when it is tall), the badan everywhere else.
 */
export function panel(W: number, H: number): Panel {
  const t = Math.max(16, Math.min(44, Math.min(W, H) * 0.085)), h = H - 2 * t, vertical = W >= H;
  const kepala = vertical ? { x: 0, y: t, w: W * 0.3, h } : { x: 0, y: t, w: W, h: h * 0.3 };
  const badan = vertical
    ? { x: kepala.w, y: t, w: W - kepala.w, h }
    : { x: 0, y: t + kepala.h, w: W, h: h - kepala.h };
  return { tepiTop: { x: 0, y: 0, w: W, h: t }, tepiBot: { x: 0, y: H - t, w: W, h: t }, kepala, badan, vertical };
}

/**
 * Centre the letters in `box`, as large as fits; wrap at spaces only when one line would go tiny.
 * `ws` are glyph widths at font size 1. Returns the font size S and each letter's centre on its baseline.
 */
export function textLayout(chars: string[], ws: number[], box: Rect) {
  const maxW = box.w * 0.78, LH = 1.9;
  const words: number[][] = [];
  let cur: number[] | null = null;
  chars.forEach((c, i) => {
    if (c === ' ') {
      if (cur) words.push(cur);
      cur = null;
      words.push([i]);
    } else (cur ??= []).push(i);
  });
  if (cur) words.push(cur);
  const lineW = (li: number[]) => {
    let e = li.length, w = 0;
    while (e > 0 && chars[li[e - 1]] === ' ') e--;
    for (let k = 0; k < e; k++) w += ws[li[k]];
    return w;
  };
  const wrap = (S: number) => {
    const lines: number[][] = [[]];
    let lw = 0;
    for (const w of words) {
      const ww = w.reduce((s, i) => s + ws[i], 0) * S;
      if (chars[w[0]] !== ' ' && lw > 0 && lw + ww > maxW) {
        lines.push([]);
        lw = 0;
      }
      lines[lines.length - 1].push(...w);
      lw += ww;
    }
    return lines;
  };
  let lines = [chars.map((_, i) => i)];
  const unit = lineW(lines[0]), S0 = box.h * 0.34;
  let S = unit > 0 ? Math.min(S0, maxW / unit) : S0;
  if (words.filter((w) => chars[w[0]] !== ' ').length > 1 && S < box.h * 0.16) {
    let lo = box.h * 0.05, hi = box.h * 0.3;
    for (let k = 0; k < 20; k++) {
      const mid = (lo + hi) / 2, ls = wrap(mid);
      if (ls.every((li) => lineW(li) * mid <= maxW) && ls.length * LH * mid <= box.h * 0.85) lo = mid;
      else hi = mid;
    }
    S = lo;
    lines = wrap(S);
  }
  const pos: { tx: number; ty: number; tw: number }[] = new Array(chars.length);
  const n = lines.length;
  lines.forEach((li, k) => {
    let x = box.x + box.w / 2 - (lineW(li) * S) / 2;
    const y = box.y + box.h / 2 + (k - (n - 1) / 2) * LH * S + 0.33 * S;
    for (const i of li) {
      const w = ws[i] * S;
      pos[i] = { tx: x + w / 2, ty: y, tw: w };
      x += w;
    }
  });
  return { S, pos };
}

/** What changed between two strings of letters: keep the first p, wither `del`, grow `add`. */
export function textDiff(a: string[], b: string[]) {
  let p = 0;
  while (p < a.length && p < b.length && a[p] === b[p]) p++;
  return { p, del: a.length - p, add: b.slice(p) };
}
