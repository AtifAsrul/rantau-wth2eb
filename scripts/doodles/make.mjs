// Makes the looping ink characters with Higgsfield, then cuts them into small loops for the page.
//   node scripts/doodles/make.mjs --dry-run            print every prompt and command, spend nothing
//   node scripts/doodles/make.mjs pelajar kerja        make just these (default: the whole cast)
//   python3 scripts/doodles/process.py                  re-cut existing raw videos (no Higgsfield)
// Per character: Nano Banana 2 still (style + subject) -> Seedance 2.5 clip that starts AND ends on that still
// -> process.py (seamless loop, logo scrub, page ink, no audio) -> public/doodles/<name>.{mp4,jpg}. Needs
// `higgsfield` (logged in), ffmpeg and Pillow. Raw downloads stay in scripts/doodles/raw/ (git-ignored).
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const { style, motion, cast } = JSON.parse(readFileSync(new URL('./cast.json', import.meta.url), 'utf8'));
const raw = `${root}scripts/doodles/raw/`, pub = `${root}public/doodles/`;
mkdirSync(raw, { recursive: true }); mkdirSync(pub, { recursive: true });

const args = process.argv.slice(2);
const dry = args.includes('--dry-run'), processOnly = args.includes('--process-only');
const names = args.filter(a => !a.startsWith('--'));
const todo = names.length ? cast.filter(c => names.includes(c.name)) : cast;
if (names.length && todo.length !== names.length) throw new Error(`unknown name in: ${names.join(', ')}`);

const run = (cmd, a) => execFileSync(cmd, a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], maxBuffer: 1 << 26 });
const urlIn = (out, ext) => {
  const m = out.match(new RegExp(`https?://[^\\s"']+\\.(?:${ext})(?:\\?[^\\s"']*)?`, 'i'));
  if (!m) throw new Error(`no .${ext} URL in Higgsfield output:\n${out.slice(0, 600)}`);
  return m[0];
};
const download = async (url, file) => {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`download ${r.status} ${url}`);
  writeFileSync(file, Buffer.from(await r.arrayBuffer()));
};

for (const c of todo) {
  const png = `${raw}${c.name}.png`, clip = `${raw}${c.name}.mp4`;
  const still = ['generate', 'create', 'nano_banana_flash', '--prompt', `${style} ${c.subject}`, '--aspect_ratio', '1:1', '--resolution', '2k', '--wait', '--json'];
  const loop = ['generate', 'create', 'seedance_2_5', '--mode', 'omni_reference', '--start-image', png, '--end-image', png,
    '--prompt', `${motion} ${c.action}`, '--duration', '4', '--resolution', '720p', '--aspect_ratio', '1:1', '--generate_audio', 'false', '--wait', '--wait-timeout', '20m', '--json'];
  if (dry) { console.log(`\n# ${c.name} (${c.where})\nhiggsfield ${still.map(a => JSON.stringify(a)).join(' ')}\nhiggsfield ${loop.map(a => JSON.stringify(a)).join(' ')}`); continue; }

  if (!processOnly) {
    if (!existsSync(png)) { console.log(`${c.name}: drawing the still`); await download(urlIn(run('higgsfield', still), 'png|jpe?g|webp'), png); }
    if (!existsSync(clip)) { console.log(`${c.name}: animating the loop`); await download(urlIn(run('higgsfield', loop), 'mp4|mov|webm'), clip); }
  }
  if (!existsSync(clip)) { console.log(`${c.name}: no raw clip yet, skipped`); continue; }

  console.log(run('python3', [`${root}scripts/doodles/process.py`, c.name]).trim());
}
