// Self-check for the pure parts of the batik engine. Run: node src/batik/batik.test.ts
import assert from 'node:assert/strict';
import { rng } from './rng.ts';
import { weave } from './geom.ts';
import { panel, textLayout, textDiff } from './layout.ts';

// the same seed grows the same panel
const a = rng(7), b = rng(7);
for (let i = 0; i < 5; i++) assert.equal(a(), b());

// typing diff: keep the shared start, wither the rest, grow the new tail
assert.deepEqual(textDiff([...'kampung'], [...'kampong']), { p: 4, del: 3, add: ['o', 'n', 'g'] });
assert.deepEqual(textDiff([...'Ipoh'], [...'Ipoh']), { p: 4, del: 0, add: [] });
assert.deepEqual(textDiff([], [...'KL']), { p: 0, del: 0, add: ['K', 'L'] });

// kepala takes about a third of the cloth, in both orientations
for (const [W, H] of [[960, 420], [360, 480]]) {
  const P = panel(W, H), inner = H - 2 * P.tepiTop.h;
  assert.ok(Math.abs((P.vertical ? P.kepala.w / W : P.kepala.h / inner) - 0.3) < 1e-9);
  assert.equal(P.badan.x + P.badan.w, W);
  assert.ok(Math.abs(P.badan.y + P.badan.h - P.tepiBot.y) < 1e-9);
}

// a word stays inside the badan
const box = { x: 288, y: 40, w: 672, h: 340 }, w1 = [...'Gotong-royong'];
for (const p of textLayout(w1, w1.map(() => 0.55), box).pos)
  assert.ok(p.tx - p.tw / 2 >= box.x - 1e-6 && p.tx + p.tw / 2 <= box.x + box.w + 1e-6);

// a long multi-word hometown wraps rather than shrinking to nothing
const w2 = [...'Kampung Baru Kuala Lumpur Wilayah Persekutuan'];
const L2 = textLayout(w2, w2.map((c) => (c === ' ' ? 0.3 : 0.55)), { x: 0, y: 0, w: 360, h: 300 });
assert.ok(L2.S >= 300 * 0.05 && new Set(L2.pos.map((p) => p.ty)).size > 1);

// weave covers the whole stem
const s = weave(rng(3), 0);
assert.equal(s[0].u0, 0);
assert.equal(s.at(-1)!.u1, 1);

console.log('batik: all checks passed');
