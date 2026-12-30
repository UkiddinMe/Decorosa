// Vestiti (stories/VestitiStory.astro): the clothes line.
//  * Whatever hangs on the twine [data-swing] swings when the page moves: a change in the
//    scroll's speed jolts the line, the hung things lag behind it and swing back, each at
//    its own pace (a damped pendulum, written as `--swing`, deg). On portrait the line runs
//    across the page's motion, so the jolt is a bounce: each swings the other way from the last.
//  * The running stitch along the page's foot [data-sew] (on portrait, one across the page
//    under the words and one at the end) is sewn as it comes into view (`--sew`, 0..1, never
//    unpicked), the needle shown while it moves (`--sewing`).
//  * On touch screens a photo with a second one [data-turn] turns over at a tap (with a
//    pointer, hover does it in CSS).
// Under reduced motion nothing swings and the stitches are already sewn.
import { prefersReduced } from './motion';
import type { Axis } from './hscroll';

/** swing gained per px/ms of change in the scroll's speed (deg/ms) */
const KICK = 0.012;
/** the pendulums' pace (rad/ms) — about 1.3s a swing — and how fast they settle */
const PACE = 0.0048;
const DAMPING = 0.16;
const MAX_DEG = 10;
/** how much of the speed's change reaches the line each frame (wheel steps are jumpy) */
const SMOOTH = 0.25;
/** the stitch reaches the screen's far edge this far in (fraction of the screen) */
const SEW_EDGE = 0.85;
/** on portrait, the screen height a seam is sewn over */
const SEW_SPAN = 0.35;

export function clothesLine(viewport: HTMLElement, axis: Axis): () => void {
  const hung = Array.from(viewport.querySelectorAll<HTMLElement>('[data-swing]'));
  if (!hung.length) return () => {};
  const offs: Array<() => void> = [];

  if (!matchMedia('(hover: hover)').matches) {
    for (const photo of viewport.querySelectorAll<HTMLElement>('[data-turn]')) {
      const turn = (): void => {
        photo.classList.toggle('is-turned');
      };
      photo.addEventListener('click', turn);
      offs.push(() => photo.removeEventListener('click', turn));
    }
  }
  if (prefersReduced()) return () => offs.forEach((off) => off());

  const seams = Array.from(viewport.querySelectorAll<HTMLElement>('[data-sew]'));
  const sewn = seams.map(() => 0);
  const sew = (): void => {
    const screen = axis === 'x' ? window.innerWidth : window.innerHeight;
    const boxes = seams.map((seam) => seam.getBoundingClientRect());
    boxes.forEach((box, i) => {
      const k =
        axis === 'x'
          ? (screen * SEW_EDGE - box.left) / box.width
          : (screen * SEW_EDGE - box.top) / (screen * SEW_SPAN);
      const to = Math.max(sewn[i], Math.min(1, Math.max(0, k)));
      seams[i].style.setProperty('--sewing', to > sewn[i] && to < 1 ? '1' : '0');
      if (to === sewn[i]) return;
      sewn[i] = to;
      seams[i].style.setProperty('--sew', to.toFixed(4));
    });
  };

  // each its own pace; on portrait every other one swings the other way
  const pendulums = hung.map((el, i) => ({
    el,
    pace: PACE * (0.85 + ((i * 0.37) % 0.3)),
    sign: axis === 'y' && i % 2 ? -1 : 1,
    angle: 0,
    spin: 0,
  }));
  const scroll = (): number => (axis === 'x' ? viewport.scrollLeft : viewport.scrollTop);
  let last = scroll();
  let speed = 0;
  let then = 0;
  let frame = 0;
  const step = (now: number): void => {
    const dt = then ? Math.min(32, now - then) : 16;
    then = now;
    const at = scroll();
    const was = speed;
    speed += ((at - last) / dt - speed) * SMOOTH;
    last = at;
    const jolt = (speed - was) * KICK;
    let moving = Math.abs(speed) > 0.01;
    for (const p of pendulums) {
      // the line jolts forward, so what hangs from it is left behind
      p.spin -= jolt * p.sign;
      p.spin += (-p.pace * p.pace * p.angle - 2 * DAMPING * p.pace * p.spin) * dt;
      p.angle = Math.max(-MAX_DEG, Math.min(MAX_DEG, p.angle + p.spin * dt));
      if (Math.abs(p.angle) > 0.02 || Math.abs(p.spin) > 0.0005) moving = true;
      p.el.style.setProperty('--swing', p.angle.toFixed(3));
    }
    sew();
    frame = moving ? requestAnimationFrame(step) : (then = 0);
  };
  const wake = (): void => {
    frame ||= requestAnimationFrame(step);
  };
  for (const seam of seams) seam.style.setProperty('--sew', '0');
  sew();
  viewport.addEventListener('scroll', wake, { passive: true });
  window.addEventListener('resize', wake);
  offs.push(() => {
    viewport.removeEventListener('scroll', wake);
    window.removeEventListener('resize', wake);
    cancelAnimationFrame(frame);
  });
  return () => offs.forEach((off) => off());
}
