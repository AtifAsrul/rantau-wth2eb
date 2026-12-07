// Screenshots at 390/768/1440 (+ reduced motion), horizontal-overflow check and axe-core.
// Usage: node scripts/verify.mjs [url]   (needs `npm run preview` running)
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

const browser = await pw.chromium.launch();
let failed = false;
for (const [w, h, reduce] of [[390, 844, false], [768, 1024, false], [1440, 900, false], [390, 844, true]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, reducedMotion: reduce ? 'reduce' : 'no-preference' });
  await page.addInitScript(() => sessionStorage.setItem('rantau-intro', '1')); // intro is checked separately below
  const errors = [];
  page.on('console', m => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(url, { waitUntil: 'networkidle' });
  const tag = `${w}${reduce ? '-reduced' : ''}`;
  await page.screenshot({ path: `${out}${tag}-top.png` });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  for (const id of ['history', 'vision', 'festival']) {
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
// the intro itself: axe while it plays, frames, and it must hand the page back
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(url);
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${out}intro-1.png` });
  await page.addScriptTag({ content: axeSrc });
  const axe = await page.evaluate(async () => (await window.axe.run(document, { resultTypes: ['violations'] })).violations.map(v => `${v.impact} ${v.id}: ${v.nodes.length} node(s) e.g. ${v.nodes[0].target}`));
  await page.waitForTimeout(1100); await page.screenshot({ path: `${out}intro-2.png` });
  await page.waitForTimeout(800); await page.screenshot({ path: `${out}intro-3.png` });
  await page.waitForFunction(() => !document.documentElement.classList.contains('intro-on'), null, { timeout: 7000 }).catch(() => errors.push('intro never finished'));
  await page.screenshot({ path: `${out}intro-4.png` });
  console.log(`intro: axe ${axe.length} violation(s) · errors ${errors.length}`);
  [...axe, ...errors].forEach(l => console.log('   ', l));
  if (axe.length || errors.length) failed = true;
  await page.close();
}
await browser.close();
console.log(`screenshots in ${out}`);
process.exitCode = failed ? 1 : 0;
