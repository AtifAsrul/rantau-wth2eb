// Drawings boil (3 jittered frames at 8 fps) only while they are on screen, so off-screen ones cost nothing.
export function initBoil() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('boil', e.isIntersecting)));
  document.querySelectorAll('.ink').forEach(el => io.observe(el));
}
