// The Ricami page's running stitch (stories/RicamiStory.astro). One red thread, from the tip
// of the opening needle through the middle of every work (it passes under them) and down
// off the page's foot, smoothed into one curve (Catmull-Rom). It is sewn as the page is
// scrolled: the stretch down to just below mid-screen is shown, through a mask whose one
// dash grows along the path, and a needle leads it, turned to the curve. Laid out again
// whenever the page's size changes. Under reduced motion it is all sewn, and no needle.
// Behind it all, the great hoop crosses the screen, bottom to top, over the works' stretch.
import { prefersReduced } from './motion';
import { onScrollFrame } from './hscroll';

/** where the drawn needle's tip is on the cut-out (ricami.webp, 303×850) */
const TIP = [103 / 303, 847 / 850];
/** how far down the screen the stitch has got to */
const FRONT = 0.62;
/** how far down the screen the first work's top has got to when the hoop starts to show */
const HOOP_FROM = 0.7;
/** samples along the path, for finding how far along it a height is */
const SAMPLES = 600;

type Pt = [number, number];

/** a smooth curve through every point (uniform Catmull-Rom, as cubic Béziers) */
function through(pts: Pt[]): string {
  const at = ([x, y]: Pt) => `${x.toFixed(1)} ${y.toFixed(1)}`;
  let d = `M${at(pts[0])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const [p0, p1, p2, p3] = [pts[i - 1] ?? pts[i], pts[i], pts[i + 1], pts[i + 2] ?? pts[i + 1]];
    const c1: Pt = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Pt = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${at(c1)} ${at(c2)} ${at(p2)}`;
  }
  return d;
}

export function ricamiStitch(viewport: HTMLElement): () => void {
  const root = viewport.querySelector<HTMLElement>('[data-ricami]');
  const svg = root?.querySelector<SVGSVGElement>('[data-stitch]');
  const line = svg?.querySelector<SVGPathElement>('[data-stitch-line]');
  const sewn = svg?.querySelector<SVGPathElement>('[data-stitch-sewn]');
  const needle = svg?.querySelector<SVGGElement>('[data-needle]');
  const hero = root?.querySelector<HTMLElement>('[data-page-hero]');
  if (!root || !svg || !line || !sewn || !needle || !hero) return () => {};
  const hoop = root.querySelector<HTMLElement>('[data-hoop]');
  const first = root.querySelector<HTMLElement>('[data-work]');
  const still = prefersReduced();

  let total = 0;
  /** the path's lowest point so far at each sample (so a curl back up can't stall the search) */
  let reach: number[] = [];

  const layout = (): void => {
    const box = root.getBoundingClientRect();
    const { width, height } = box;
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    const at = hero.getBoundingClientRect();
    const pts: Pt[] = [[at.left - box.left + at.width * TIP[0], at.top - box.top + at.height * TIP[1]]];
    // (the works' boxes are never moved: only what is in them drifts)
    for (const work of root.querySelectorAll<HTMLElement>('[data-work]')) {
      const w = work.getBoundingClientRect();
      pts.push([w.left - box.left + w.width / 2, w.top - box.top + w.height / 2]);
    }
    pts.push([width / 2, height + 20]);
    const d = through(pts);
    line.setAttribute('d', d);
    sewn.setAttribute('d', d);
    total = line.getTotalLength();
    sewn.style.strokeDasharray = `${total} ${total}`;
    let low = -Infinity;
    reach = Array.from({ length: SAMPLES + 1 }, (_, i) => (low = Math.max(low, line.getPointAtLength((total * i) / SAMPLES).y)));
  };

  const sew = (): void => {
    if (!total) return;
    let len = total;
    if (!still) {
      const front = viewport.clientHeight * FRONT - root.getBoundingClientRect().top + viewport.getBoundingClientRect().top;
      const i = reach.findIndex((y) => y >= front);
      len = i < 0 ? total : (total * i) / SAMPLES;
    }
    sewn.style.strokeDashoffset = String(total - len);
    if (still) return;
    const p = line.getPointAtLength(len);
    const q = line.getPointAtLength(Math.min(total, len + 4));
    const angle = (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI;
    needle.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${angle.toFixed(1)})`);
    needle.style.opacity = len > 2 && len < total - 2 ? '1' : '0';
  };

  /** `--hoop`: 0 as the first work is well in, 1 when the works' foot reaches the screen's */
  const slideHoop = (): void => {
    if (still || !hoop || !first) return;
    const screen = viewport.clientHeight;
    const box = root.getBoundingClientRect();
    const start = first.getBoundingClientRect().top - box.top - screen * HOOP_FROM;
    const at = viewport.getBoundingClientRect().top - box.top;
    const p = (at - start) / (box.height - screen - start);
    hoop.style.setProperty('--hoop', Math.max(0, Math.min(1, p)).toFixed(4));
  };

  const resized = new ResizeObserver(() => {
    layout();
    sew();
    slideHoop();
  });
  resized.observe(root);
  const off = onScrollFrame(viewport, () => {
    sew();
    slideHoop();
  });
  if (still) needle.style.display = 'none';
  return () => {
    resized.disconnect();
    off();
  };
}
