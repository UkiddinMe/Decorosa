// Showcase spiral: scroll progress drives opposite-direction rotation of the spiral and
// the ladder, plus a vertical descent of the stage. The three panels orbit the ladder
// across three stacked perspective layers (behind / ladder / in front): each layer is its
// own 3D context so planes can never slice through each other, and sortLayers() keeps
// every panel on the side of the sandwich matching its current orbit position.
// sortNear() reveals each panel's big title while it is in the closer half of its
// apparent-size range, and its subtitle within a slightly narrower window; onRest() shows
// its "click" arrow once it has come to rest facing front, for a couple of seconds. Reduced motion skips all of this (a static fallback list is shown
// via CSS). Lifecycle-safe for View-Transition navigation.
import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';
import { isFrontOfLadder } from '../data/panels';
import { prefersReduced } from './motion';
import { initLenis, destroyLenis, stopLenis, startLenis, jumpTo, glideTo } from './lenis';
import { returnPose, SCROLL_KEY } from './showcase-return';

gsap.registerPlugin(ScrollTrigger);

const INTRO_KEY = 'decorosa:enter-intro';
let trigger: ScrollTrigger | null = null;
// While the entrance intro tweens the spiral, scroll must not drive it too (the two
// writers fight over --spin): lenis is stopped and the ScrollTrigger update is ignored.
let introPlaying = false;

// A panel's apparent size is set by perspective alone: scale(z) = P / (P − z), with
// z = radius·cos(worldAngle) sweeping [−radius, +radius]. "Closer half of its size range"
// is therefore the z at which scale reaches the midpoint of [scale(−r), scale(+r)].
function nearThresholdZ(perspective: number, radius: number): number {
  const mid = (perspective / (perspective + radius) + perspective / (perspective - radius)) / 2;
  return perspective - perspective / mid;
}

// The subtitle's window is the title's, narrowed by this much spin on each side: it shows
// up after the title and starts fading out before it.
const SUBTITLE_LEAD = (14 * Math.PI) / 180;

// A panel's click hint (ClickHint.astro) appears only once the panel has come to rest
// facing front: within HINT_WINDOW of its frontal point (wide, so a panel resting a little
// off its mark still gets one), with the spiral still for HINT_SETTLE (or the entrance
// intro just over). It takes itself away (.is-hint-gone) HINT_LIFE after it appeared, and
// is reset once the panel leaves the window. Once started, its reveal always plays out:
// anything that would cut it short (retireHint) waits for HINT_REVEAL.
const HINT_LIFE = 2000; // ms
const HINT_REVEAL = 1500; // ms: the caption, last in, is in (ClickHint.astro)
const HINT_SETTLE = 220; // ms without an orbit tick that counts as "at rest"
const HINT_WINDOW = Math.cos((40 * Math.PI) / 180);
const HINT_MARGIN = 8; // px the whole drawing keeps from the screen's edges
const hints = new Map<HTMLElement, { revealed: number; timer: number }>();

// A panel once clicked through (its section opened) is never hinted again, on later
// visits too (localStorage).
const OPENED_KEY = 'decorosa:hint-opened';
const openedPanels = (): string[] => JSON.parse(localStorage.getItem(OPENED_KEY) ?? '[]');
function markOpened(card: HTMLElement): void {
  const id = card.dataset.panel ?? '';
  const opened = openedPanels();
  if (!opened.includes(id)) localStorage.setItem(OPENED_KEY, JSON.stringify([...opened, id]));
}
const facing = new Set<HTMLElement>(); // panels within HINT_WINDOW of front
let settleTimer = 0;

// Where the arrow goes: the first of these spots (in % of the panel's box, from its `hint`
// in panels.ts) where all of it is on screen and clear of the artwork, its title and its
// subtitle. Top-left pointing in; bottom-right turned 180° (its own spot first, if it has
// one, then the mirrored one); then above / below the artwork, turned to point straight
// down / up (the tail heads ~42° below the horizontal, so 48° turns it to vertical).
// Where none fits it is not shown (the next rest tries again). Placed once, at rest; if
// a scroll then carries it more than HINT_MARGIN off screen, it retires.
type Pose = { pose: string; x: number; y: number; r: number; off: [number, number] };
const HINT_GAP = 14; // scene px the tip stops short of its spot

function hintPoses(card: HTMLElement): Pose[] {
  const h = JSON.parse(card.dataset.hint ?? '{}') as {
    x?: number;
    y?: number;
    flip?: { x: number; y: number };
  };
  const x = h.x ?? 6;
  const y = h.y ?? 6;
  const g = HINT_GAP;
  const br = (bx: number, by: number): Pose => ({ pose: 'br', x: bx, y: by, r: 180, off: [g, g] });
  return [
    { pose: 'tl', x, y, r: 0, off: [-g, -g] },
    ...(h.flip ? [br(h.flip.x, h.flip.y)] : []),
    br(100 - x, 100 - y),
    { pose: 'top', x: 50, y: 0, r: 48, off: [0, -g] },
    { pose: 'bottom', x: 50, y: 100, r: -132, off: [0, g] },
  ];
}

function setPose(card: HTMLElement, p: Pose): void {
  card.dataset.hintPose = p.pose;
  card.style.setProperty('--hint-spot-x', `${p.x}%`);
  card.style.setProperty('--hint-spot-y', `${p.y}%`);
  card.style.setProperty('--hint-off-x', `${p.off[0]}px`);
  card.style.setProperty('--hint-off-y', `${p.off[1]}px`);
  card.style.setProperty('--hint-r', `${p.r}deg`);
}

const hintBoxes = (hint: SVGSVGElement): DOMRect[] =>
  Array.from(hint.querySelectorAll('.hint__frame'), (frame) => frame.getBoundingClientRect());

// m: px kept from the screen's edges (negative: px it may run past them)
function onScreen(boxes: DOMRect[], m = HINT_MARGIN): boolean {
  const w = document.documentElement.clientWidth;
  const h = window.innerHeight;
  return boxes.every((b) => b.left >= m && b.top >= m && b.right <= w - m && b.bottom <= h - m);
}

// The artwork's box, pulled in a little (the tip points just inside its corner), the
// lines of its title and subtitle as set, and the page's corner buttons (padded).
function obstacles(card: HTMLElement): DOMRect[] {
  const art = card.getBoundingClientRect();
  const ix = art.width * 0.08;
  const iy = art.height * 0.08;
  const rects = [new DOMRect(art.left + ix, art.top + iy, art.width - 2 * ix, art.height - 2 * iy)];
  for (const el of document.querySelectorAll('.back-link, .lang-toggle')) {
    const r = el.getBoundingClientRect();
    const m = HINT_MARGIN;
    rects.push(new DOMRect(r.left - m, r.top - m, r.width + 2 * m, r.height + 2 * m));
  }
  for (const el of card.querySelectorAll('.card__heading, .card__subtitle')) {
    const range = document.createRange();
    range.selectNodeContents(el);
    rects.push(...range.getClientRects());
  }
  return rects;
}

const overlaps = (a: DOMRect, b: DOMRect): boolean =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

function placeHint(card: HTMLElement): boolean {
  const hint = card.querySelector<SVGSVGElement>('.hint');
  if (!hint) return false;
  const blocked = obstacles(card);
  for (const pose of hintPoses(card)) {
    setPose(card, pose);
    const boxes = hintBoxes(hint);
    if (onScreen(boxes) && !boxes.some((b) => blocked.some((o) => overlaps(b, o)))) return true;
  }
  return false;
}

function showHint(card: HTMLElement): void {
  if (card.classList.contains('is-hinted') || openedPanels().includes(card.dataset.panel ?? '')) return;
  if (!placeHint(card)) return;
  card.classList.add('is-hinted');
  hints.set(card, {
    revealed: performance.now() + HINT_REVEAL,
    timer: window.setTimeout(() => card.classList.add('is-hint-gone'), HINT_LIFE),
  });
}

function hideHint(card: HTMLElement): void {
  window.clearTimeout(hints.get(card)?.timer);
  hints.delete(card);
  card.classList.remove('is-hinted', 'is-hint-gone');
}

// Take it away early, once its reveal is over: it winds back if the panel still faces
// front (scrolled off screen), or is reset if the panel has turned away meanwhile.
function retireHint(card: HTMLElement): void {
  const h = hints.get(card);
  if (!h) return;
  window.clearTimeout(h.timer);
  h.timer = window.setTimeout(
    () => (facing.has(card) ? card.classList.add('is-hint-gone') : hideHint(card)),
    Math.max(0, h.revealed - performance.now()),
  );
}

// A panel carrying a mouth overlay (the tiger chest) opens it while it swings toward the
// viewer and shuts it again on the way out — so the piece comes at you growing *and*
// opening. Tied to cos(worldAngle), the same number that drives its apparent size:
// shut while it is still side-on, fully open just before it faces front. Smoothstepped,
// or the drawer would jerk into motion at either end of the range.
// On narrow viewports (same breakpoint as --scene-scale, which also covers phones held
// sideways) the panel is still off-screen while side-on, so the window is pulled in toward
// the front pass: the mouth opens later and shuts earlier, both in view.
const MOUTH_COS = { shut: 0.1, open: 0.85 };
const MOUTH_COS_NARROW = { shut: 0.8, open: 0.96 };
const narrow = window.matchMedia('(max-width: 1100px)');
function mouthOpen(cos: number): number {
  const { shut, open } = narrow.matches ? MOUTH_COS_NARROW : MOUTH_COS;
  const t = Math.min(1, Math.max(0, (cos - shut) / (open - shut)));
  return t * t * (3 - 2 * t);
}

// The same panel also tilts, and the tilt is a function of its orbit rather than of the
// clock: it only turns while the page is scrolling, like a thing being carried through
// air. It is deliberately *not* periodic in the orbit — a swing that repeated every turn
// would reverse two or three times while the panel is on screen, which reads as ticking.
// It is spread over the panel's whole journey instead: the angle is unwrapped (`spin`
// climbs past 360), every panel makes its one frontal pass at worldDeg 360 (that is the
// angle/turns coupling in panels.ts), and the journey runs +-half a full spin either side
// of it. So the piece swings one way the whole time it is coming up, turns once — 60deg
// past facing us, a third of the way back out, so the turn lags its change of direction
// instead of announcing it — and swings back for the rest. Smoothstepped within each leg,
// so the one reversal eases rather than snaps.
const GLIDE_FRONT_DEG = 360; // world angle at which a panel faces the viewer
const GLIDE_SPAN_DEG = 240; // half a journey: 360 * turns / 2
const GLIDE_REVERSE_DEG = 60; // past the front pass
const GLIDE_DEG = 4.5;
function glide(worldDeg: number): number {
  const d = Math.min(GLIDE_SPAN_DEG, Math.max(-GLIDE_SPAN_DEG, worldDeg - GLIDE_FRONT_DEG));
  const leg =
    d <= GLIDE_REVERSE_DEG
      ? (d + GLIDE_SPAN_DEG) / (GLIDE_SPAN_DEG + GLIDE_REVERSE_DEG)
      : 1 - (d - GLIDE_REVERSE_DEG) / (GLIDE_SPAN_DEG - GLIDE_REVERSE_DEG);
  return GLIDE_DEG * (2 * (leg * leg * (3 - 2 * leg)) - 1);
}

// When arriving from the landing (the ladder has just risen to its resting spot), the first
// panel enters exactly like panels do on scroll: the spiral starts one scroll slot back
// (240deg of spin, 700px lower — see the angle/drop coupling in panels.ts) and decelerates
// to its resting point. The ladder is left alone: it just landed via the entry transition.
// (Scene.astro pre-paints the same start pose inline so the resting spot never flashes.)
function playIntro(
  spirals: HTMLElement[],
  onSpin: (spin: number) => void,
  onRest: () => void,
): void {
  if (!sessionStorage.getItem(INTRO_KEY)) return;
  sessionStorage.removeItem(INTRO_KEY);
  introPlaying = true;
  stopLenis();
  gsap.set(spirals, { '--spin': '-240deg', '--rise': '700px' });
  gsap.to(spirals, {
    '--spin': '0deg',
    '--rise': '0px',
    duration: 2.4,
    ease: 'power2.out',
    delay: 0.5,
    onUpdate: () => onSpin(parseFloat(String(gsap.getProperty(spirals[0], '--spin')))),
    onComplete: () => {
      // Discard any scroll that slipped through (scrollbar drag, keyboard) while locked,
      // so the resting pose and the scroll position agree before handing control back.
      window.scrollTo(0, 0);
      introPlaying = false;
      startLenis();
      onSpin(0);
      onRest(); // the panels are at rest: the front one's hint shows right away
    },
  });
}

// `trigger` doubles as "the showcase is the live page": these document listeners survive
// SPA swaps, so without it another page's scroll offset would be stored here.
function saveScroll(): void {
  if (trigger) sessionStorage.setItem(SCROLL_KEY, String(window.scrollY));
}

// Coming back (link, back button, reload) resumes where the visitor left — not by just
// reappearing there, but by fading in on the way down to it, so the spiral turns back
// into place (showcase-return.ts sets the hidden starting pose). Short and eased out: a
// camera settling, not a scroll to sit through.
const RETURN_GLIDE = 1.3; // s; the fade (global.css) runs alongside

// Jump before the ScrollTrigger is created so its first progress (and the initial panel
// sort) already match the starting height. Arriving from the landing always starts at the
// top: the intro replays there, so any stored offset is stale.
function restoreScroll(): void {
  if (sessionStorage.getItem(INTRO_KEY)) {
    sessionStorage.removeItem(SCROLL_KEY);
    return;
  }
  const pose = returnPose();
  if (!pose) return;
  const root = document.documentElement;
  root.classList.add('is-returning'); // already there after an SPA swap; not on a hard load
  jumpTo(pose.from);
  // one painted frame hidden at the start pose, then fade and glide together
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      root.classList.remove('is-returning');
      glideTo(pose.to, RETURN_GLIDE);
    }),
  );
}

function init(): void {
  const driver = document.querySelector<HTMLElement>('[data-driver]');
  const scene = document.querySelector<HTMLElement>('[data-scene]');
  const ladder = document.querySelector<HTMLElement>('[data-ladder]');
  const sky = document.querySelector<HTMLElement>('[data-sky]');
  const spirals = Array.from(document.querySelectorAll<HTMLElement>('[data-spiral]'));
  const cards = Array.from(document.querySelectorAll<HTMLElement>('[data-panel]'));
  if (!driver || !scene || !ladder || spirals.length !== 2 || prefersReduced()) return;

  // listeners go with the cards on the next page swap
  for (const card of cards) card.addEventListener('click', () => markOpened(card));

  initLenis();
  restoreScroll();
  window.addEventListener('pagehide', saveScroll);

  const [backSpiral, frontSpiral] = spirals;
  const perspective =
    parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--scene-perspective')) ||
    1200;

  // Per orbit tick: (a) move each panel to the card layer that puts it on the right side
  // of the ladder — the cut-off is the apparent-motion turning point, not z = 0, see
  // isFrontOfLadder; (b) show its title once its z crosses the "closer half of the size
  // range" mark; (c) track whether it faces front, for its click hint (onRest); (d) for a panel that is alive (the tiger), open its mouth as it turns to
  // face us, and tilt it along its orbit.
  const onSpin = (spin: number): void => {
    for (const card of cards) {
      const worldDeg = spin + Number(card.dataset.angle ?? 0);
      const worldAngle = (worldDeg * Math.PI) / 180;
      const cos = Math.cos(worldAngle);
      const radius = Number(card.dataset.radius ?? 0);
      const layer = isFrontOfLadder(cos, radius, perspective) ? frontSpiral : backSpiral;
      if (card.parentElement !== layer) layer.appendChild(card);
      const nearZ = nearThresholdZ(perspective, radius);
      card.classList.toggle('is-near', radius * cos >= nearZ);
      if (cos >= HINT_WINDOW) {
        facing.add(card);
        // scrolled while showing: it may run up to HINT_MARGIN past the screen's edges
        // (a nudge, or a phone's address bar, shouldn't cut it short); beyond, it retires
        if (card.classList.contains('is-hinted') && !card.classList.contains('is-hint-gone')) {
          const hint = card.querySelector<SVGSVGElement>('.hint');
          if (hint && !onScreen(hintBoxes(hint), -HINT_MARGIN)) retireHint(card);
        }
      } else if (facing.delete(card)) retireHint(card);
      card.classList.toggle('is-nearer', cos >= Math.cos(Math.acos(nearZ / radius) - SUBTITLE_LEAD));
      if (card.dataset.alive !== undefined) {
        card.style.setProperty('--mouth-open', mouthOpen(cos).toFixed(3));
        card.style.setProperty('--glide', `${glide(worldDeg).toFixed(2)}deg`);
      }
    }
    window.clearTimeout(settleTimer);
    if (!introPlaying) settleTimer = window.setTimeout(onRest, HINT_SETTLE);
  };
  // the spiral has stopped: hint the panel(s) facing front
  const onRest = (): void => {
    window.clearTimeout(settleTimer);
    for (const card of facing) showHint(card);
  };

  // Spiral rotations across the whole scroll. With evenly spaced angles (120deg) and
  // drops, 4/3 turns makes every panel face front exactly as it passes viewport center,
  // so each one reaches its frontal point at the same height.
  const turns = 4 / 3;
  const travel = Number(driver.dataset.travel ?? 0);

  trigger = ScrollTrigger.create({
    trigger: driver,
    start: 'top top',
    end: 'bottom bottom',
    scrub: true,
    onUpdate: (self) => {
      if (introPlaying) return;
      const spin = self.progress * 360 * turns;
      for (const spiral of spirals) spiral.style.setProperty('--spin', `${spin}deg`);
      ladder.style.setProperty('--spin', `${-spin}deg`);
      onSpin(spin);
      scene.style.setProperty('--descend', `${-self.progress * travel}px`);
      // Gentle parallax: the sky drifts a little in the scroll direction. Kept in svh so
      // the max shift (8svh) always stays inside the sky's 12% overscan (Scene.astro) —
      // a px value can outrun the overscan on short viewports and expose the page behind.
      sky?.style.setProperty('--sky-shift', `calc(${self.progress * 8} * var(--svh))`);
    },
  });

  // intro first: it marks the spiral as moving, so the first sort shows no hint yet
  playIntro(spirals, onSpin, onRest);
  onSpin(trigger.progress * 360 * turns);
}

function teardown(): void {
  document.documentElement.classList.remove('is-returning');
  saveScroll();
  window.removeEventListener('pagehide', saveScroll);
  trigger?.kill();
  trigger = null;
  introPlaying = false;
  for (const h of hints.values()) window.clearTimeout(h.timer);
  hints.clear();
  facing.clear();
  window.clearTimeout(settleTimer);
  destroyLenis();
}

document.addEventListener('astro:page-load', init);
document.addEventListener('astro:before-swap', teardown);

// Dev only: drop the ScrollTrigger + listeners before this module is hot-replaced,
// so reloads don't stack duplicate triggers.
if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    teardown();
    document.removeEventListener('astro:page-load', init);
    document.removeEventListener('astro:before-swap', teardown);
  });
}
