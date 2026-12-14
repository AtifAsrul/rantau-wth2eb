// Doodle loops play only while they are on screen and load only when they are close: a page of 30 small videos
// would otherwise decode the whole time. Under reduced motion they stay on their poster frame.
import { onScreen, whenNear, reduceMotion } from '../utils/motion';

export function initDoodles() {
  document.querySelectorAll<HTMLVideoElement>('video[data-doodle]').forEach(v => {
    whenNear(v, () => { v.poster = v.dataset.poster!; });
    if (reduceMotion()) return;
    whenNear(v, () => { v.preload = 'auto'; }, '160px 0px');
    onScreen(v, on => { if (on) v.play().catch(() => {}); else v.pause(); });
  });
}
