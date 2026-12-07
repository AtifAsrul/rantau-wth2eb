// Film doors: the scroll plays the clip frame by frame through its tall sticky stage. The clips are all-intra
// (every frame a keyframe, scripts/doodles/door.py), so a seek is instant and scrubbing backwards is as smooth as
// forwards. Without a clip, the stand-in plays the same beat: Door 1 dives into the gasing's spiral (it scales up
// past the screen), Door 2 drags a red scribble across like a curtain. The caption fades in on the way through.
import { gsap } from './scroll';
import { animate, createDrawable } from 'animejs';
import { whenNear } from '../utils/motion';
import { clamp } from '../utils/math';

export function initFilms() {
  document.querySelectorAll<HTMLElement>('[data-film]').forEach(film => {
    const video = film.querySelector<HTMLVideoElement>('[data-film-video]');
    const fallback = film.querySelector<HTMLElement>('[data-film-fallback]');
    const say = film.querySelector<HTMLElement>('.film__say')!;
    const trigger = { trigger: film, start: 'top top', end: 'bottom bottom', scrub: true };

    gsap.fromTo(say, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, ease: 'none', scrollTrigger: { trigger: film, start: 'top top', end: '35% top', scrub: true } });

    if (video) {
      whenNear(film, () => { video.preload = 'auto'; video.load(); }, '150% 0px');
      let want = 0, seeking = false;
      const seek = () => {
        if (!video.duration || seeking || Math.abs(video.currentTime - want) < 1 / 60) return;
        seeking = true;
        video.currentTime = want;
      };
      video.addEventListener('seeked', () => { seeking = false; seek(); });
      const o = { p: 0 };
      gsap.to(o, { p: 1, ease: 'none', scrollTrigger: trigger, onUpdate: () => { want = clamp(o.p) * Math.max(0, (video.duration || 0) - 0.04); seek(); } });
      return;
    }
    if (!fallback) return;
    const path = fallback.querySelector('path');
    if (!path) return;
    const drawn = createDrawable(path);
    if (fallback.querySelector('[data-spiral]')) {
      // Door 1: the spiral draws in from its centre, then the camera dives through it
      const svg = fallback.querySelector('svg')!;
      const o = { p: 0 };
      gsap.to(o, {
        p: 1, ease: 'none', scrollTrigger: trigger,
        onUpdate: () => {
          animate(drawn, { draw: `0 ${clamp(o.p / 0.45).toFixed(3)}`, duration: 0 });
          const dive = clamp((o.p - 0.45) / 0.55);
          gsap.set(svg, { scale: 1 + dive * dive * 14, rotate: dive * 160, autoAlpha: 1 - clamp((dive - 0.75) / 0.25) });
        },
      });
    } else {
      // Door 2: a red pen drags across the screen like a curtain, then lifts away
      const o = { p: 0 };
      gsap.to(o, {
        p: 1, ease: 'none', scrollTrigger: trigger,
        onUpdate: () => {
          const a = clamp(o.p / 0.6), b = clamp((o.p - 0.6) / 0.4);
          animate(drawn, { draw: `${b.toFixed(3)} ${a.toFixed(3)}`, duration: 0 });
        },
      });
    }
  });
}
