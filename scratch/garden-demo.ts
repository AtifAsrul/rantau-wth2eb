import '@fontsource/instrument-serif/latin-400.css';
import '@fontsource/instrument-serif/latin-400-italic.css';
import '@fontsource-variable/instrument-sans/wght.css';
import { initGarden, sendAway } from '../src/animations/garden';

const form = document.querySelector<HTMLFormElement>('#form')!;
const input = document.querySelector<HTMLInputElement>('#email')!;
const stage = document.querySelector<HTMLElement>('#stage')!;
const send = document.querySelector<HTMLButtonElement>('#send')!;
const thanks = document.querySelector<HTMLElement>('#thanks')!;

initGarden(input, stage);

// Mock: never sends or stores the address.
form.addEventListener('submit', async e => {
  e.preventDefault();
  if (!input.value.trim()) { input.focus(); return; }
  send.disabled = true;
  thanks.textContent = '';
  await sendAway(stage);
  input.value = '';
  thanks.textContent = 'Terima kasih.';
  send.disabled = false;
});
input.addEventListener('input', () => { thanks.textContent = ''; });
