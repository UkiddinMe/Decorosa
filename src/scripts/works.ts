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
const HINT_SETTLE = 350; // ms the row must be still: the swell (0.3s, ArtifactCard) is over, so it measures true
const HINT_MARGIN = 8; // px the drawing keeps from the screen's sides
const OPENED_KEY = 'decorosa:hint-work-opened';

// It always comes in the same way, dropping from the upper left onto the piece's top-left
// corner, so all of it lies left of the piece and never over it. Where that would poke out
// of the run's top edge (which clips) — at the card's full swell, as it may be scrolled to
// the centre while the hint is up — it slides down the piece's left side
// (--work-hint-nudge-y). Where its caption, by the tail, would be off screen (a phone, whose
// pieces fill most of its width), the caption goes under the arrow ("under"), half as wide;
// where even that is off screen (the tiger on a phone), the arrow is turned to drop onto the
// corner from above, its caption right of it, all above the piece ("top"); it slides right
// along the piece's top edge instead (--work-hint-nudge-x), as sliding down would take it
// over the piece. Where nothing fits, it does not show yet: the card waits for the row to
// settle with room for it.
const SWELL = 1.2; // the card's scale at the centre (ArtifactCard)
const POSES: Array<[pose: string | undefined, slide: 'x' | 'y']> = [
  [undefined, 'y'],
  ['under', 'y'],
  ['top', 'x'],
];
function placeHint(card: HTMLElement, viewport: HTMLElement): boolean {
  const hint = card.querySelector<SVGSVGElement>('.work-hint');
  if (!hint) return false;
  const box = card.getBoundingClientRect();
  const k = box.width / card.offsetWidth;
  const mid = box.top + box.height / 2;
  const edge = viewport.getBoundingClientRect().top + HINT_MARGIN;
  for (const [pose, slide] of POSES) {
    if (pose) card.dataset.hintPose = pose;
    else delete card.dataset.hintPose;
    card.style.removeProperty('--work-hint-nudge-x');
    card.style.removeProperty('--work-hint-nudge-y');
    // the parts, not the frames: a frame's box takes in its paint filter's margin
    const parts = Array.from(hint.querySelectorAll('.work-hint__line, .work-hint__label'), (el) =>
      el.getBoundingClientRect(),
    );
    const l = Math.min(...parts.map((b) => b.left));
    const r = Math.max(...parts.map((b) => b.right));
    // the slides are in the card's own px
    const dx = slide === 'x' ? Math.max(0, HINT_MARGIN - l) : 0;
    if (l + dx < HINT_MARGIN || r + dx > innerWidth - HINT_MARGIN) continue;
    // how far below the clipping edge its top has to go, at full swell (the card scales
    // about its centre)
    const dy = edge - (mid + ((Math.min(...parts.map((b) => b.top)) - mid) * SWELL) / k);
    if (dy > 0 && slide === 'x') continue;
    if (dx) card.style.setProperty('--work-hint-nudge-x', `${dx / k}px`);
    if (dy > 0) card.style.setProperty('--work-hint-nudge-y', `${dy / SWELL}px`);
    return true;
  }
  delete card.dataset.hintPose;
  card.style.removeProperty('--work-hint-nudge-x');
  card.style.removeProperty('--work-hint-nudge-y');
  return false;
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

  // The hint is placed for where its card stands, and that only holds while the row is
  // still: so a card in view gets its hint once the row has stopped for HINT_SETTLE (the
  // swell, which follows the scroll, has caught up by then) — if it fits there.
  if (!localStorage.getItem(OPENED_KEY)) {
    const timers: number[] = [];
    const inView = new Set<HTMLElement>();
    let idle = 0;
    const reveal = (): void => {
      for (const card of inView) {
        if (!placeHint(card, viewport)) continue;
        seen.unobserve(card);
        inView.delete(card);
        card.classList.add('is-hinted');
        timers.push(window.setTimeout(() => card.classList.add('is-hint-gone'), HINT_LIFE));
      }
    };
    const settle = (): void => {
      clearTimeout(idle);
      idle = window.setTimeout(reveal, HINT_SETTLE);
    };
    const seen = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (isIntersecting) inView.add(target as HTMLElement);
          else inView.delete(target as HTMLElement);
        }
        settle();
      },
      { root: viewport, threshold: 0.9 },
    );
    viewport.querySelectorAll('[data-artifact]').forEach((card) => seen.observe(card));
    viewport.addEventListener('scroll', settle, { passive: true });
    cleanup.push(() => {
      seen.disconnect();
      viewport.removeEventListener('scroll', settle);
      clearTimeout(idle);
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
