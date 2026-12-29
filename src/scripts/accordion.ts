// Dark-side accordion: opening a panel closes the one above it, which would pull the
// heading just clicked up and off the screen. Chrome and Firefox make up for it by
// themselves (scroll anchoring), Safari doesn't: hold the heading where it was clicked for
// as long as the panels glide. Delegated on the document, so it outlives page navigations.

/** a little over --dur-med, the glide's length */
const GLIDE = 700;

document.addEventListener('click', ({ target }) => {
  const summary = target instanceof Element && target.closest<HTMLElement>('.accordion summary');
  if (!summary) return;

  const top = summary.getBoundingClientRect().top;
  const end = performance.now() + GLIDE;
  const release = new AbortController();
  // the visitor's own scrolling wins
  for (const type of ['wheel', 'touchmove', 'keydown'] as const) {
    window.addEventListener(type, () => release.abort(), { passive: true, signal: release.signal });
  }

  const hold = (now: number): void => {
    if (release.signal.aborted || !summary.isConnected) return;
    if (now > end) return release.abort();
    window.scrollBy({ top: summary.getBoundingClientRect().top - top, behavior: 'instant' });
    requestAnimationFrame(hold);
  };
  requestAnimationFrame(hold);
});
