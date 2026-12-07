// Screenshots at 390/768/1440 (+ reduced motion), horizontal-overflow check and axe-core, plus the open drawer menu
// and a committee takeover dialog.
// Usage: node scripts/verify.mjs [url]   (needs `npm run preview` running; BROWSER=webkit for the Safari engine)
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require(`${homedir()}/.claude/skills/animemake/node_modules/playwright`); }
const axeSrc = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const url = process.argv[2] ?? 'http://127.0.0.1:4329/';
const out = fileURLToPath(new URL('../verify-out/', import.meta.url));
mkdirSync(out, { recursive: true });

const engine = process.env.BROWSER || 'chromium';
const browser = await pw[engine].launch();
console.log(`engine: ${engine}`);
let failed = false;
for (const [w, h, reduce] of [[390, 844, false], [768, 1024, false], [1440, 900, false], [390, 844, true]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, reducedMotion: reduce ? 'reduce' : 'no-preference' });
  const errors = [];
  page.on('console', m => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(url, { waitUntil: 'networkidle' });
  const tag = `${w}${reduce ? '-reduced' : ''}`;
  await page.screenshot({ path: `${out}${tag}-top.png` });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  for (const id of ['about', 'history', 'vision', 'committee', 'festival', 'join']) {
    await page.evaluate(i => document.getElementById(i).scrollIntoView(), id);
    await page.waitForTimeout(900);
    await page.screenshot({ path: `${out}${tag}-${id}.png` });
  }
  // scroll the whole page so every reveal fires, then one full-page capture
  await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(2600);
  const H = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < H; y += 500) { await page.mouse.wheel(0, 500); await page.waitForTimeout(110); }
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${out}${tag}-full.jpg`, fullPage: true, type: 'jpeg', quality: 60 });
  await page.addScriptTag({ content: axeSrc });
  const axe = await page.evaluate(async () => (await window.axe.run(document, { resultTypes: ['violations'] })).violations.map(v => `${v.impact} ${v.id}: ${v.nodes.length} node(s) e.g. ${v.nodes[0].target}`));
  console.log(`${tag}: overflow ${overflow}px · axe ${axe.length} violation(s) · console errors ${errors.length}`);
  [...axe, ...errors].forEach(l => console.log('   ', l));
  if (overflow > 0 || axe.length || errors.length) failed = true;
  await page.close();
}
// an overlay open: axe while it is open, then Esc closes it and focus goes back to what opened it
async function overlay(name, w, h, open, opener, isClosed) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  await open(page);
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${out}${name}.png` });
  await page.addScriptTag({ content: axeSrc });
  const axe = await page.evaluate(async () => (await window.axe.run(document, { resultTypes: ['violations'] })).violations.map(v => `${v.impact} ${v.id}: ${v.nodes.length} node(s) e.g. ${v.nodes[0].target}`));
  await page.keyboard.press('Escape');
  await page.waitForTimeout(1000);
  const back = await page.evaluate(([sel, closed]) => new Function(`return ${closed}`)() && document.activeElement?.matches(sel), [opener, isClosed]);
  if (!back) errors.push('Esc did not close it and return focus');
  console.log(`${name}: axe ${axe.length} violation(s) · errors ${errors.length}`);
  [...axe, ...errors].forEach(l => console.log('   ', l));
  if (axe.length || errors.length) failed = true;
  await page.close();
}
// the drawer menu at desktop and phone width (the phone one drills down)
for (const [w, h] of [[1440, 900], [390, 844]]) {
  await overlay(`menu-${w}`, w, h, p => p.click('[data-anm-mldm-toggle]'), '[data-anm-mldm-toggle]',
    "document.getElementById('mldm_overlay').getAttribute('aria-hidden') === 'true'");
}
// the first committee member's takeover
await overlay('committee-take', 1440, 900, async p => { await p.locator('[data-member]').first().scrollIntoViewIfNeeded(); await p.waitForTimeout(600); await p.locator('[data-member]').first().click(); },
  '[data-member]', "![...document.querySelectorAll('dialog[data-take]')].some(d => d.open)");
await browser.close();
console.log(`screenshots in ${out}`);
process.exitCode = failed ? 1 : 0;
