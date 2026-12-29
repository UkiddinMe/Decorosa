// Artifact detail page: the page develops to the right — vertical wheel becomes
// horizontal scroll — or, on portrait screens (`PORTRAIT`) and for a collection
// (`data-down`) on every screen, plainly downwards (never for a `data-across` page, whose
// up-and-down swipes `dragToScroll` turns sideways); every
// measure below follows that axis, and turning the device re-inits on the other one. Worlds drift their [data-depth] layers; stories (stories/*) read
// `--pan` ([data-pan], -1..1 as the slice crosses the screen), play their [data-play]
// videos while on screen, and carry their [data-lamp] after the pointer; the Drago's street runs in drago.ts, the Inverno's leaves in leaves.ts, the Ricami's stitch in ricami.ts, the Vestiti's clothes line in vestiti.ts, the Jeu's dice in jeu.ts. Every page ends on NextWork: scrolling (or dragging) on
// past the end fills its bar and goes there. Lifecycle-safe for View-Transition navigation.
import { navigate } from 'astro:transitions/client';
import { prefersReduced } from './motion';
import { dragoStreet } from './drago';
import { leafWind } from './leaves';
import { ricamiStitch } from './ricami';
import { clothesLine } from './vestiti';
import { dice } from './jeu';
import {
  PORTRAIT,
  type Axis,
  wheelToScroll,
  dragToScroll,
  onScrollFrame,
  applyDepthParallax,
} from './hscroll';

const HERO = 'artifact-hero';
/** wheel delta (px) it takes past the end to fill NextWork's bar */
const PULL_PX = 1400;
/** finger travel (px) past the end that fills it on touch screens */
const PULL_TOUCH_PX = 180;
/** ignore the wheel for this long after reaching the end, so the momentum that got
    there doesn't count as a pull */
const PULL_ARM_MS = 450;

let cleanup: Array<() => void> = [];

function listen(el: EventTarget, type: string, fn: EventListener, opts?: AddEventListenerOptions): void {
  el.addEventListener(type, fn, opts);
  cleanup.push(() => el.removeEventListener(type, fn, opts));
}

/** `--pan`: where each slice sits across the screen — 1 entering (right / bottom), 0 dead
    centre, -1 leaving (left / top). Measure all, then write all. */
function writePan(items: HTMLElement[], axis: Axis): void {
  const half = (axis === 'x' ? window.innerWidth : window.innerHeight) / 2;
  const values = items.map((item) => {
    const box = item.getBoundingClientRect();
    const [start, size] = axis === 'x' ? [box.left, box.width] : [box.top, box.height];
    const p = (start + size / 2 - half) / (half + size / 2);
    return Math.max(-1, Math.min(1, p)).toFixed(3);
  });
  items.forEach((item, i) => item.style.setProperty('--pan', values[i]));
}

/** Videos play only while on screen; under reduced motion they wait for the visitor. */
function playWhenSeen(viewport: HTMLElement): void {
  const videos = Array.from(viewport.querySelectorAll<HTMLVideoElement>('video[data-play]'));
  if (prefersReduced()) {
    for (const video of videos) video.controls = true;
    return;
  }
  const seen = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        const video = target as HTMLVideoElement;
        if (isIntersecting) video.play().catch(() => {});
        else video.pause();
      }
    },
    { threshold: 0.25 },
  );
  for (const video of videos) {
    // The ClientRouter builds the next page in a DOMParser document, where the video's
    // source selection fails (NETWORK_NO_SOURCE) and isn't retried once it is swapped in.
    if (video.networkState === HTMLMediaElement.NETWORK_NO_SOURCE) video.load();
    seen.observe(video);
  }
  cleanup.push(() => seen.disconnect());
}

/** The lantern trails the pointer (eased, so it swings after it like a carried light);
 *  until the pointer first moves, CSS sways it on its own. */
const LAMP_EASE = 0.09;

function lamps(viewport: HTMLElement): void {
  const lamp = viewport.querySelector<HTMLElement>('[data-lamp]');
  if (!lamp || !matchMedia('(hover: hover)').matches || prefersReduced()) return;
  let x = 0;
  let y = 0;
  let toX = 0;
  let toY = 0;
  let frame = 0;
  const step = (): void => {
    x += (toX - x) * LAMP_EASE;
    y += (toY - y) * LAMP_EASE;
    lamp.style.setProperty('--lamp-x', `${x.toFixed(1)}px`);
    lamp.style.setProperty('--lamp-y', `${y.toFixed(1)}px`);
    frame = Math.abs(toX - x) + Math.abs(toY - y) > 0.5 ? requestAnimationFrame(step) : 0;
  };
  listen(window, 'pointermove', (event) => {
    ({ clientX: toX, clientY: toY } = event as PointerEvent);
    if (!lamp.classList.contains('is-aimed')) {
      // pick up from wherever the sway has carried it
      const at = getComputedStyle(lamp);
      x = parseFloat(at.getPropertyValue('--lamp-x'));
      y = parseFloat(at.getPropertyValue('--lamp-y'));
      lamp.classList.add('is-aimed');
    }
    if (!frame) frame = requestAnimationFrame(step);
  });
  cleanup.push(() => cancelAnimationFrame(frame));
}

/** Off to the next artifact: its cut-out takes the hero's name, so it morphs into it. */
function handOff(link: HTMLAnchorElement): void {
  const own = document.querySelector<HTMLElement>('[data-page-hero]');
  if (own) own.style.viewTransitionName = 'none';
  const media = link.querySelector<HTMLElement>('[data-next-media]');
  if (media) media.style.viewTransitionName = HERO;
}

function nextWork(viewport: HTMLElement, axis: Axis): void {
  const link = viewport.querySelector<HTMLAnchorElement>('[data-next]');
  if (!link) return;
  listen(link, 'click', () => handOff(link));

  let pull = 0;
  let endSince = 0;
  let lastWheel = 0;
  let frame = 0;
  /** where the finger was when its drag reached the end; null while not pulling */
  let touchFrom: { x: number; y: number } | null = null;
  /** both ways of swiping scroll the page, so both pull */
  const eitherWay = viewport.hasAttribute('data-across') && matchMedia(PORTRAIT).matches;
  const atEnd = (): boolean =>
    axis === 'x'
      ? viewport.scrollLeft >= viewport.scrollWidth - viewport.clientWidth - 2
      : viewport.scrollTop >= viewport.scrollHeight - viewport.clientHeight - 2;
  const show = (): void => link.style.setProperty('--pull', pull.toFixed(3));
  // let go and the bar drains back
  const drain = (): void => {
    if (touchFrom === null && performance.now() - lastWheel > 200) pull = Math.max(0, pull - 0.025);
    show();
    frame = pull > 0 ? requestAnimationFrame(drain) : 0;
  };
  const fill = (to: number): void => {
    pull = Math.min(1, Math.max(0, to));
    show();
    if (pull >= 1) {
      touchFrom = null;
      handOff(link);
      navigate(link.href);
      return;
    }
    if (!frame) frame = requestAnimationFrame(drain);
  };
  listen(
    viewport,
    'wheel',
    (event) => {
      const { deltaX, deltaY } = event as WheelEvent;
      if (!atEnd()) {
        endSince = 0;
        return;
      }
      const now = performance.now();
      if (!endSince) endSince = now;
      const delta = Math.abs(deltaY) > Math.abs(deltaX) ? deltaY : deltaX;
      if (now - endSince < PULL_ARM_MS || delta <= 0) return;
      lastWheel = now;
      fill(pull + delta / PULL_PX);
    },
    { passive: true },
  );
  // touch: dragging on past the end fills the bar; lifting the finger lets it drain
  listen(
    viewport,
    'touchmove',
    (event) => {
      const touch = (event as TouchEvent).touches[0];
      if (!atEnd()) {
        touchFrom = null;
        return;
      }
      touchFrom ??= { x: touch.clientX, y: touch.clientY };
      const x = touchFrom.x - touch.clientX;
      const y = touchFrom.y - touch.clientY;
      fill((eitherWay ? Math.max(x, y) : axis === 'x' ? x : y) / PULL_TOUCH_PX);
    },
    { passive: true },
  );
  const release = (): void => {
    touchFrom = null;
  };
  listen(viewport, 'touchend', release);
  listen(viewport, 'touchcancel', release);
  cleanup.push(() => cancelAnimationFrame(frame));
}

function init(): void {
  const viewport = document.querySelector<HTMLElement>('[data-artifact]');
  if (!viewport) return;

  const portrait = matchMedia(PORTRAIT);
  const across = viewport.hasAttribute('data-across');
  const axis: Axis =
    (portrait.matches && !across) || viewport.hasAttribute('data-down') ? 'y' : 'x';
  listen(portrait, 'change', () => {
    teardown();
    init();
  });
  cleanup.push(wheelToScroll(viewport, axis));
  if (across && portrait.matches) cleanup.push(dragToScroll(viewport));
  const bar = document.querySelector<HTMLElement>('[data-progress]');
  const pans = Array.from(viewport.querySelectorAll<HTMLElement>('[data-pan]'));
  const still = prefersReduced();
  cleanup.push(
    onScrollFrame(viewport, () => {
      const [at, max] =
        axis === 'x'
          ? [viewport.scrollLeft, viewport.scrollWidth - viewport.clientWidth]
          : [viewport.scrollTop, viewport.scrollHeight - viewport.clientHeight];
      bar?.style.setProperty('--progress', max > 0 ? (at / max).toFixed(4) : '1');
      if (still) return;
      applyDepthParallax(viewport, axis);
      writePan(pans, axis);
    }),
  );
  playWhenSeen(viewport);
  lamps(viewport);
  cleanup.push(dragoStreet(viewport, axis));
  cleanup.push(leafWind(viewport, axis));
  cleanup.push(ricamiStitch(viewport));
  cleanup.push(clothesLine(viewport, axis));
  cleanup.push(dice(viewport));
  nextWork(viewport, axis);
}

function teardown(): void {
  for (const off of cleanup) off();
  cleanup = [];
}

document.addEventListener('astro:page-load', init);
document.addEventListener('astro:before-swap', teardown);

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    teardown();
    document.removeEventListener('astro:page-load', init);
    document.removeEventListener('astro:before-swap', teardown);
  });
}
