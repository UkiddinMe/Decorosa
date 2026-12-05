// "MY": a finite lateral run of artifact cards that swell as they cross the
// middle of the screen, ending on two cards that leave the section. Cards hand their
// media over to the detail page on click, and a visitor coming back from a card's page
// lands in front of that card. Lifecycle-safe for View-Transition navigation.
import { prefersReduced } from './motion';
import { cameFrom } from './came-from';
import { wheelToHorizontal, onScrollFrame, writeCentreProximity } from './hscroll';

/** the media element carries this name into the detail page's hero (see ArtifactPage) */
const HERO = 'artifact-hero';

// Each card's "click" arrow (WorkHint.astro) plays once per visit to the page, when the
// card comes well into view: drawn in about a second, gone HINT_LIFE after it appeared.
// Once the visitor opens any work, never again, later visits too (localStorage).
const HINT_LIFE = 2000; // ms
const HINT_SETTLE = 350; // ms: the card's swell (0.3s, ArtifactCard) is over, so it measures true
const HINT_MARGIN = 8; // px the drawing keeps from the screen's sides
const OPENED_KEY = 'decorosa:hint-work-opened';

// It comes in from the left of the piece's corner, slid sideways a little if that is what
// it takes to stay on screen; where it would take more (a piece as wide as a phone), it
// comes down from above instead (data-hint-pose="top"), slid as far as needed — unless that
// pokes out of the run's top edge (which clips): then from the left after all, slid in over
// the piece.
const HINT_NUDGE = 24; // px the side pose may slide before the others are tried
const POSES: Array<[pose: string | undefined, nudge: number]> = [
  [undefined, HINT_NUDGE],
  ['top', Infinity],
  [undefined, Infinity],
];
function placeHint(card: HTMLElement, viewport: HTMLElement): void {
  const hint = card.querySelector<SVGSVGElement>('.work-hint');
  if (!hint) return;
  // the card may be swollen (scale): the nudge is in its own px
  const k = card.getBoundingClientRect().width / card.offsetWidth;
  const top = viewport.getBoundingClientRect().top;
  for (const [pose, nudge] of POSES) {
    if (pose) card.dataset.hintPose = pose;
    else delete card.dataset.hintPose;
    card.style.removeProperty('--work-hint-nudge-x');
    // the parts, not the frames: a frame's box takes in its paint filter's margin
    const boxes = Array.from(hint.querySelectorAll('.work-hint__line, .work-hint__label'), (el) =>
      el.getBoundingClientRect(),
    );
    const l = Math.min(...boxes.map((b) => b.left));
    const r = Math.max(...boxes.map((b) => b.right));
    const dx = l < HINT_MARGIN ? HINT_MARGIN - l : Math.min(0, innerWidth - HINT_MARGIN - r);
    card.style.setProperty('--work-hint-nudge-x', `${dx / k}px`);
    if (Math.abs(dx) <= nudge && Math.min(...boxes.map((b) => b.top)) >= top) return;
  }
}

let cleanup: Array<() => void> = [];

function init(): void {
  const viewport = document.querySelector<HTMLElement>('[data-works]');
  if (!viewport) return;

  // The clicked card is the one that morphs into the detail page's hero.
  const onClick = (event: MouseEvent): void => {
    const card = (event.target as HTMLElement).closest<HTMLElement>('[data-artifact]');
    const hero = card?.querySelector<HTMLElement>('[data-hero]');
    if (hero) hero.style.viewTransitionName = HERO;
    if (card) localStorage.setItem(OPENED_KEY, '1');
  };
  viewport.addEventListener('click', onClick);
  cleanup.push(() => viewport.removeEventListener('click', onClick));

  cleanup.push(wheelToHorizontal(viewport));

  // Back from a detail page (or the tiles page): centre the card that led there. Only
  // cards marked `data-return` — the back-to-showcase card leads *up*, and arriving from
  // the showcase should start the run at its beginning.
  const from = cameFrom();
  const back = Array.from(viewport.querySelectorAll<HTMLAnchorElement>('[data-return]')).find(
    (card) => new URL(card.href).pathname.replace(/\/$/, '') === from,
  );
  if (back) {
    const box = back.getBoundingClientRect();
    const view = viewport.getBoundingClientRect();
    viewport.scrollLeft += box.left + box.width / 2 - (view.left + view.width / 2);
  }

  if (!localStorage.getItem(OPENED_KEY)) {
    const timers: number[] = [];
    const seen = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (!isIntersecting) continue;
          seen.unobserve(target);
          timers.push(
            window.setTimeout(() => {
              placeHint(target as HTMLElement, viewport);
              target.classList.add('is-hinted');
              timers.push(window.setTimeout(() => target.classList.add('is-hint-gone'), HINT_LIFE));
            }, HINT_SETTLE),
          );
        }
      },
      { root: viewport, threshold: 0.9 },
    );
    viewport.querySelectorAll('[data-artifact]').forEach((card) => seen.observe(card));
    cleanup.push(() => {
      seen.disconnect();
      timers.forEach(clearTimeout);
    });
  }

  // Reduced motion keeps the plain, natively-scrollable row (the swell is off in CSS).
  if (prefersReduced()) return;

  const cards = Array.from(viewport.querySelectorAll<HTMLElement>('[data-card]'));
  cleanup.push(onScrollFrame(viewport, () => writeCentreProximity(cards)));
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
