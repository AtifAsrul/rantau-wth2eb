// Standalone demo of the batik engine: the three values, then a hometown panel you type into.
import { createBatik } from './render.ts';
import content from '../../content.json';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const host = document.getElementById('values')!;

content.vision_mission.values.forEach((v, i) => {
  const fig = document.createElement('figure'), cv = document.createElement('canvas');
  const cap = document.createElement('figcaption'), name = document.createElement('strong');
  name.textContent = v.name;
  cap.append(name, ` — ${v.meaning}`);
  fig.append(cv, cap);
  host.append(fig);
  createBatik(cv, { seed: i + 1, text: v.name, reduce });
});

const mine = createBatik(document.getElementById('mine') as HTMLCanvasElement, { seed: 42, reduce });
const input = document.getElementById('hometown') as HTMLInputElement;
input.addEventListener('input', () => mine.setText(input.value));
document.getElementById('save')!.addEventListener('click', async () => {
  const blob = await mine.exportPNG();
  if (!blob) return;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'batik-rantau.png';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
});
