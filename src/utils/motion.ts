// Who gets motion. Read at call time, so a change of system setting is honoured on the next init.
export const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const finePointer = () => matchMedia('(hover: hover) and (pointer: fine)').matches;
export const isPhone = () => matchMedia('(max-width: 767px)').matches;

/** Run once when the element first comes within `margin` of the viewport. */
export function whenNear(el: Element, fn: () => void, margin = '100% 0px') {
  const io = new IntersectionObserver(es => {
    if (es.some(e => e.isIntersecting)) { io.disconnect(); fn(); }
  }, { rootMargin: margin });
  io.observe(el);
  return () => io.disconnect();
}

/** Track whether an element is on screen; `fn(true|false)` on change. */
export function onScreen(el: Element, fn: (visible: boolean) => void, margin = '0px') {
  const io = new IntersectionObserver(es => es.forEach(e => fn(e.isIntersecting)), { rootMargin: margin });
  io.observe(el);
  return () => io.disconnect();
}
