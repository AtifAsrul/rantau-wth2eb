// The teh tarik pull (from our whiteboard): as you read down Join, the jug rises and the stream of tea pulls
// longer; each item appears as the pour reaches it. Scroll back and the jug comes down again.
import { syncGsap } from './scroll';

const LIP_X = 150, LOW = 300, HIGH = 26, MOUTH = [72, 352];

export async function initTeh(root: HTMLElement) {
  const jug = root.querySelector<SVGGElement>('[data-jug]')!;
  const stream = root.querySelector<SVGPathElement>('[data-stream]')!;
  const items = [...root.querySelectorAll<HTMLElement>('.pour')];
  document.documentElement.classList.add('js-teh');

  const pull = (p: number) => {
    const y = LOW - (LOW - HIGH) * p, x = LIP_X + 12 * p;
    jug.setAttribute('transform', `translate(${x} ${y}) rotate(${-35 - 8 * p})`);
    stream.setAttribute('d', `M${x} ${y}Q${MOUTH[0]} ${y} ${MOUTH[0]} ${MOUTH[1]}`);
  };
  pull(0);

  const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && e.target.classList.add('in')), { rootMargin: '0px 0px -25% 0px' });
  items.forEach(li => io.observe(li));

  const { ScrollTrigger } = await syncGsap();
  ScrollTrigger.create({ trigger: root, start: 'top 70%', end: 'bottom 70%', scrub: 0.4, onUpdate: s => pull(s.progress) });
}
