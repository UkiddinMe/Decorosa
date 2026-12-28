// Shared plumbing for the three horizontally-developing sections (bio timeline, works
// run, artifact detail pages). Each of them is one element that scrolls sideways;
// what differs is only what they do with the scroll position. The artifact pages turn
// vertical on portrait screens (`PORTRAIT`; all but Supportiamo's), so the measuring helpers take an axis.

/** Where the artifact pages run top-to-bottom instead of sideways (same query in CSS). */
export const PORTRAIT = '(orientation: portrait)';
export type Axis = 'x' | 'y';

/**
 * Wheel input drives the scroll along `axis`: sideways, from either wheel axis (the
 * dominant delta wins); downwards, from the vertical one. Downward pages use it too: left to the browser, their nested scroller didn't answer the
 * trackpad on an old MacBook. Pinch-zoom (a wheel with ctrlKey) stays the browser's.
 * Horizontal trackpad swipes are handled here too, not left to the browser: once the
 * first event of a gesture is cancelled (a swipe that starts slightly vertical), the
 * browser does no native scrolling for the rest of that gesture.
 */
export function wheelToScroll(el: HTMLElement, axis: Axis = 'x'): () => void {
  const onWheel = (event: WheelEvent): void => {
    if (event.ctrlKey) return;
    const { deltaX, deltaY } = event;
    if (axis === 'y') el.scrollTop += deltaY;
    else el.scrollLeft += Math.abs(deltaY) > Math.abs(deltaX) ? deltaY : deltaX;
    event.preventDefault();
  };
  el.addEventListener('wheel', onWheel, { passive: false });
  return () => el.removeEventListener('wheel', onWheel);
}

/** how fast the glide after an up-and-down swipe dies out (ms, exponential) */
const GLIDE_MS = 325;

/**
 * A finger dragged up or down scrolls `el` sideways, and glides on when lifted. For a
 * sideways page on portrait screens, among others that run downwards. Needs
 * `touch-action: pan-x` on `el`: sideways swipes stay the browser's, which then cancels
 * the pointer.
 */
export function dragToScroll(el: HTMLElement): () => void {
  let finger: number | null = null;
  let y = 0;
  let time = 0;
  let speed = 0; // px/ms
  let at = 0;
  let frame = 0;
  const glide = (now: number): void => {
    const dt = Math.max(0, now - time);
    time = now;
    at += speed * dt;
    speed *= Math.exp(-dt / GLIDE_MS);
    el.scrollLeft = at;
    const end = el.scrollWidth - el.clientWidth;
    if (Math.abs(speed) > 0.02 && at > 0 && at < end) frame = requestAnimationFrame(glide);
  };
  const onDown = (event: PointerEvent): void => {
    if (event.pointerType !== 'touch' || !event.isPrimary) return;
    cancelAnimationFrame(frame);
    finger = event.pointerId;
    y = event.clientY;
    time = event.timeStamp;
    speed = 0;
    at = el.scrollLeft;
  };
  const onMove = (event: PointerEvent): void => {
    if (event.pointerId !== finger) return;
    const moved = y - event.clientY;
    const dt = Math.max(1, event.timeStamp - time);
    speed += (moved / dt - speed) * Math.min(1, dt / 40);
    y = event.clientY;
    time = event.timeStamp;
    at = Math.max(0, Math.min(el.scrollWidth - el.clientWidth, at + moved));
    el.scrollLeft = at;
  };
  const onUp = (event: PointerEvent): void => {
    if (event.pointerId !== finger) return;
    finger = null;
    // a finger that rested before lifting leaves the page where it is
    if (event.timeStamp - time > 80) return;
    time = performance.now();
    frame = requestAnimationFrame(glide);
  };
  const onCancel = (): void => {
    finger = null;
  };
  // a wheel takes over from the glide
  const stop = (): void => cancelAnimationFrame(frame);
  el.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onCancel);
  el.addEventListener('wheel', stop, { passive: true });
  return () => {
    stop();
    el.removeEventListener('pointerdown', onDown);
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onCancel);
    el.removeEventListener('wheel', stop);
  };
}

/** Run `fn` on scroll and resize, coalesced to one call per animation frame. */
export function onScrollFrame(el: HTMLElement, fn: () => void): () => void {
  let queued = false;
  const schedule = (): void => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      fn();
    });
  };
  el.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  fn();
  return () => {
    el.removeEventListener('scroll', schedule);
    window.removeEventListener('resize', schedule);
  };
}

/**
 * How close an element is to the centre of the viewport along `axis`, 1 at dead centre
 * falling to 0 one half-viewport away. Written to `--near` so the CSS decides what
 * "closer" looks like (swell, opacity, …).
 *
 * All measuring happens before any writing — interleaving the two would force a reflow
 * per item — and unchanged values are skipped, so a still row costs nothing.
 */
export function writeCentreProximity(items: HTMLElement[], axis: Axis = 'x'): void {
  const centre = (axis === 'x' ? window.innerWidth : window.innerHeight) / 2;
  const values = items.map((item) => {
    const box = item.getBoundingClientRect();
    const mid = axis === 'x' ? box.left + box.width / 2 : box.top + box.height / 2;
    const distance = Math.abs(mid - centre);
    return Math.max(0, 1 - distance / centre).toFixed(2);
  });
  items.forEach((item, i) => {
    if (item.dataset.near === values[i]) return;
    item.dataset.near = values[i];
    item.style.setProperty('--near', values[i]);
  });
}

/**
 * Layered parallax: every `[data-depth]` layer is translated by `scroll × (1 − depth)`.
 * Depth 1 moves with the content (reads as fixed to the world), depth ≈ 0 stays put
 * relative to the viewport.
 */
export function applyDepthParallax(el: HTMLElement, axis: Axis = 'x'): void {
  const scroll = axis === 'x' ? el.scrollLeft : el.scrollTop;
  el.querySelectorAll<HTMLElement>('[data-depth]').forEach((layer) => {
    const depth = parseFloat(layer.dataset.depth ?? '1');
    layer.style.transform = `translate${axis.toUpperCase()}(${scroll * (1 - depth)}px)`;
  });
}
