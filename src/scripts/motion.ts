// Shared motion helpers.
export const prefersReduced = (): boolean =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Before playing a video: the ClientRouter builds the next page in a DOMParser document,
 * where its source selection fails (NETWORK_NO_SOURCE) and isn't retried once it is
 * swapped in.
 */
export const wakeVideo = (video: HTMLVideoElement): void => {
  if (video.networkState === HTMLMediaElement.NETWORK_NO_SOURCE) video.load();
};
