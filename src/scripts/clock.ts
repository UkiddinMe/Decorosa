// Si sta come d'inverno (stories/InvernoStory.astro): the collage's wall clock tells the time
// in Italy, ticking once a second (under reduced motion too: a step, nothing glides).
// The artist drew the dial on a wall seen at a slant, so a hand at a true clock angle would
// miss her numerals: DIAL lays a flat dial over them, and each hand points from the hub at
// where its angle falls on it, shorter where the dial is nearer the hub.
// Starts as soon as the page is there rather than on astro:page-load, which waits for every
// picture on a first visit.

/** flat dial (unit circle, y down) → collage px, a homography fitted to the twelve numerals' centres */
const DIAL = [
  [251.92, -19.158, 433.72],
  [23.913, 218.73, 462.93],
  [0.11697, -0.035673, 1],
];
/** where the hands turn (collage px): the painted hub, not quite the fitted dial's centre */
const HUB = [414, 472];
/** the hub-to-numeral distance the hands are drawn for (px) */
const REACH = 220;

const rome = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Rome',
  hourCycle: 'h23',
  hour: 'numeric',
  minute: 'numeric',
  second: 'numeric',
});

/** a hand's transform at `turn` of the dial (0..1) */
function aim(turn: number): string {
  const angle = turn * 2 * Math.PI;
  const [x, y, w] = DIAL.map(([a, b, c]) => a * Math.sin(angle) - b * Math.cos(angle) + c);
  const dx = x / w - HUB[0];
  const dy = y / w - HUB[1];
  const deg = (Math.atan2(dx, -dy) * 180) / Math.PI;
  return `rotate(${deg.toFixed(2)}) scale(1 ${(Math.hypot(dx, dy) / REACH).toFixed(3)})`;
}

let timer = 0;

function tick(): void {
  clearTimeout(timer);
  const clock = document.querySelector<SVGElement>('[data-clock]');
  if (!clock || document.hidden) return;
  const now = new Date();
  const part = Object.fromEntries(rome.formatToParts(now).map(({ type, value }) => [type, +value]));
  const minutes = part.minute + part.second / 60;
  const turns = {
    hour: ((part.hour % 12) + minutes / 60) / 12,
    minute: minutes / 60,
    second: part.second / 60,
  };
  for (const [hand, turn] of Object.entries(turns)) {
    clock.querySelector(`[data-hand="${hand}"]`)?.setAttribute('transform', aim(turn));
  }
  clock.classList.add('is-set');
  timer = window.setTimeout(tick, 1000 - now.getMilliseconds());
}

function stop(): void {
  clearTimeout(timer);
}

tick();
document.addEventListener('astro:after-swap', tick);
document.addEventListener('astro:before-swap', stop);
document.addEventListener('visibilitychange', tick);

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    stop();
    document.removeEventListener('astro:after-swap', tick);
    document.removeEventListener('astro:before-swap', stop);
    document.removeEventListener('visibilitychange', tick);
  });
}
