// Smooth scroll (Lenis) wired into GSAP's ticker and ScrollTrigger.
// init/destroy are idempotent so View-Transition navigations don't leak instances.
import Lenis from 'lenis';
import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';
import { prefersReduced } from './motion';

let lenis: Lenis | null = null;
let rafFn: ((time: number) => void) | null = null;

/** Easing factor of wheel scrolls. */
const LERP = 0.06;
/** How far (in viewports) wheel input may run ahead of the page. Lenis moves by
 *  LERP × lead per frame, so this caps the wheel's speed (~2 viewports/s): repeated
 *  notches can't pile up into a sprint. */
const WHEEL_LEAD = 0.6;
/** Touch fling, replacing Lenis's own (its momentum is measured per frame, so it comes
 *  out far weaker on 120Hz phones): distance = finger speed × FLING_TIME, capped at
 *  FLING_MAX viewports, eased out over a duration long enough that the page never
 *  tops FLING_SPEED viewports/s. A new flick starts from where the page is, so
 *  repeated flicks don't stack up either. */
const FLING_TIME = 0.8; // s
const FLING_MAX = 3; // viewports
const FLING_SPEED = 5; // viewports/s
const FLING_SAMPLE = 100; // ms of finger travel the release speed is measured over
const easeOut = (t: number): number => 1 - Math.pow(1 - t, 3); // peak slope 3

export function initLenis(): void {
  if (lenis || prefersReduced()) return;
  const instance = new Lenis({
    lerp: LERP,
    smoothWheel: true,
    wheelMultiplier: 0.6,
    // touch goes through Lenis too (not native momentum), so the fling can be capped
    syncTouch: true,
    touchMultiplier: 1.3, // drags carry a bit more than the finger
  });
  // The input the next scrollTo answers (Lenis emits this just before calling it), and
  // the finger's recent travel, timed in real ms.
  let input = '';
  let moves: { t: number; d: number }[] = [];
  instance.on('virtual-scroll', ({ deltaY, event }) => {
    input = event.type;
    if (input === 'touchstart') moves = [{ t: performance.now(), d: 0 }];
    else if (input === 'touchmove') moves.push({ t: performance.now(), d: deltaY });
  });
  const releaseSpeed = (): number => {
    const since = performance.now() - FLING_SAMPLE;
    const from = moves.findLastIndex((m) => m.t <= since);
    const anchor = moves[Math.max(0, from)];
    const travel = moves.slice(from + 1).reduce((sum, m) => sum + m.d, 0);
    const span = (performance.now() - anchor.t) / 1000;
    return span > 0 ? travel / span : 0; // px/s
  };
  // User input reaches Lenis as scrollTo(targetScroll + delta, { programmatic: false }).
  // Wheel: clamp the target near the page. Touch drag: untouched (follows the finger).
  // Touch release: our own fling. Scripted moves (glideTo, jumpTo) pass.
  const scrollTo = instance.scrollTo.bind(instance);
  instance.scrollTo = (target, options) => {
    if (options?.programmatic === false && typeof target === 'number') {
      const at = instance.animatedScroll;
      const vh = window.innerHeight;
      if (input === 'wheel') {
        target = Math.min(at + WHEEL_LEAD * vh, Math.max(at - WHEEL_LEAD * vh, target));
      } else if (input === 'touchend') {
        const v = releaseSpeed();
        const distance = Math.sign(v) * Math.min(Math.abs(v) * FLING_TIME, FLING_MAX * vh);
        if (Math.abs(distance) < 1) return;
        const duration = Math.max(0.6, (3 * Math.abs(distance)) / (FLING_SPEED * vh));
        return scrollTo(at + distance, { programmatic: false, duration, easing: easeOut });
      }
    }
    scrollTo(target, options);
  };
  instance.on('scroll', ScrollTrigger.update);
  lenis = instance;
  rafFn = (time: number) => lenis?.raf(time * 1000);
  gsap.ticker.add(rafFn);
  gsap.ticker.lagSmoothing(0);
}
export function destroyLenis(): void {
  if (rafFn) {
    gsap.ticker.remove(rafFn);
    rafFn = null;
  }
  lenis?.destroy();
  lenis = null;
}

/** Jump page + smooth-scroll instance to `y` with no animation (scroll restoration). */
export function jumpTo(y: number): void {
  window.scrollTo(0, y);
  lenis?.scrollTo(y, { immediate: true, force: true });
}

/** Animated scroll to `y`, input locked until it lands (a scripted camera move). */
export function glideTo(y: number, duration: number): void {
  lenis?.scrollTo(y, { duration, lock: true, force: true, easing: (t) => 1 - Math.pow(1 - t, 3) });
}

/** Pause/resume smooth scroll (e.g. while a detail panel is open). */
export function stopLenis(): void {
  lenis?.stop();
}
export function startLenis(): void {
  lenis?.start();
}

// Dev only: on HMR, tear down the live instance before this module is replaced.
// Otherwise the old Lenis keeps its wheel listener + ticker callback while a fresh
// one is created, and the two fight over the wheel — scrolling appears to freeze.
if (import.meta.hot) {
  import.meta.hot.dispose(destroyLenis);
}
