// Self-check for the typing garden's layout and diff logic. Run: node scripts/check-garden.ts (Node 23.6+ strips types).
import assert from 'node:assert/strict';
import { diffText, layoutLine, mulberry32 } from '../src/animations/garden-core.ts';

// diff: typing, backspace, paste in the middle, select-and-replace, autocorrect, clearing
assert.deepEqual(diffText('', 'a'), { at: 0, removed: '', inserted: 'a' });
assert.deepEqual(diffText('ab', 'abc'), { at: 2, removed: '', inserted: 'c' });
assert.deepEqual(diffText('abc', 'ab'), { at: 2, removed: 'c', inserted: '' });
assert.deepEqual(diffText('a@b.uk', 'a@xyzb.uk'), { at: 2, removed: '', inserted: 'xyz' });
assert.deepEqual(diffText('teh tarik', 'the tarik'), { at: 1, removed: 'eh', inserted: 'he' });
assert.deepEqual(diffText('hello', ''), { at: 0, removed: 'hello', inserted: '' });
// repeated letters: deleting one of "ll" must not claim more than changed
assert.deepEqual(diffText('hello', 'helo'), { at: 3, removed: 'l', inserted: '' });
assert.deepEqual(diffText('aaa', 'aaaa'), { at: 3, removed: '', inserted: 'a' });
// round trip on random edits: applying the diff always rebuilds the new value
const r = mulberry32(7);
const alphabet = 'ab@. ';
for (let n = 0; n < 2000; n++) {
  const rand = (len: number) => Array.from({ length: len }, () => alphabet[Math.floor(r() * alphabet.length)]).join('');
  const prev = rand(Math.floor(r() * 8)), next = rand(Math.floor(r() * 8));
  const d = diffText(prev, next);
  assert.equal(prev.slice(0, d.at) + d.inserted + prev.slice(d.at + d.removed.length), next, `${prev} -> ${next}`);
}

// layout: centred on 0, base size kept while it fits, shrinks to fit when it would overflow
const fit = layoutLine([0, 0.5, 1, 1.5], 100, 1000);
assert.equal(fit.size, 100);
assert.equal(fit.width, 150);
assert.deepEqual(fit.xs, [-75, -25, 25]);
const tight = layoutLine([0, 1, 2, 3, 4], 100, 200);
assert.equal(tight.size, 50);
assert.equal(tight.width, 200);
assert.equal(tight.xs[0], -100);
const empty = layoutLine([0], 80, 300);
assert.deepEqual(empty, { size: 80, width: 0, xs: [] });

// seeded random: stable and in range
assert.equal(mulberry32(42)(), mulberry32(42)());
for (let i = 0, g = mulberry32(1); i < 1000; i++) { const v = g(); assert.ok(v >= 0 && v < 1); }

console.log('garden: diff and layout checks passed');
