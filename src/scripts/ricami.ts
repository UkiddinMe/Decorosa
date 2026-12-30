// The Ricami page's running stitch (stories/RicamiStory.astro). One red thread, from the tip
// of the opening needle through the middle of every work (it passes under them) and down
// off the page's foot, smoothed into one curve (Catmull-Rom). It is sewn as the page is
// scrolled: only the stretch down to just below mid-screen has its dashes, written out one by
// one up to there (a mask over a page this tall is slow to paint), and a needle leads it, turned to the curve. Laid out again
// whenever the page's size changes. Under reduced motion it is all sewn, and no needle.
import { prefersReduced } from './motion';
import { onScrollFrame } from './hscroll';

/** where the drawn needle's tip is on the cut-out (ricami.webp, 303×850) */
const TIP = [103 / 303, 847 / 850];
/** how long that needle is, in heights of the cut-out, and the one that leads the stitch, px at scale 1 */
const DRAWN = 210 / 850;
const NEEDLE = 67;
/** the leading needle's length on every screen: this many px, plus this share of the drawn one's
    (all of it would be too big on a large screen, a fixed length lost on it) */
const LEAST = 50;
const SHARE = 1 / 6;
/** how far down the screen the stitch has got to */
const FRONT = 0.62;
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
  const lines = svg?.querySelectorAll<SVGPathElement>('[data-stitch-line]');
  const needle = svg?.querySelector<SVGGElement>('[data-needle]');
  const hero = root?.querySelector<HTMLElement>('[data-page-hero]');
  if (!root || !svg || !lines?.length || !needle || !hero) return () => {};
  const path = lines[0];
  const still = prefersReduced();

  let total = 0;
  /** the stitch's dash and gap, px, as the stylesheet sets them */
  let dash = 0;
  let gap = 0;
  /** the leading needle's scale; the thread's thickness and stitches follow it (`--needle`) */
  let size = 1;
  /** the path's lowest point so far at each sample (so a curl back up can't stall the search) */
  let reach: number[] = [];

  const layout = (): void => {
    const box = root.getBoundingClientRect();
    const { width, height } = box;
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    const at = hero.getBoundingClientRect();
    size = (LEAST + at.height * DRAWN * SHARE) / NEEDLE;
    svg.style.setProperty('--needle', size.toFixed(2));
    const pts: Pt[] = [[at.left - box.left + at.width * TIP[0], at.top - box.top + at.height * TIP[1]]];
    // (the works' boxes are never moved: only what is in them drifts)
    for (const work of root.querySelectorAll<HTMLElement>('[data-work]')) {
      const w = work.getBoundingClientRect();
      pts.push([w.left - box.left + w.width / 2, w.top - box.top + w.height / 2]);
    }
    pts.push([width / 2, height + 20]);
    const d = through(pts);
    for (const line of lines) {
      line.setAttribute('d', d);
      line.style.strokeDasharray = '';
    }
    total = path.getTotalLength();
    [dash, gap] = getComputedStyle(path).strokeDasharray.split(',').map(parseFloat);
    let low = -Infinity;
    reach = Array.from({ length: SAMPLES + 1 }, (_, i) => (low = Math.max(low, path.getPointAtLength((total * i) / SAMPLES).y)));
  };

  const sew = (): void => {
    if (!total || still) return;
    const front = viewport.clientHeight * FRONT - root.getBoundingClientRect().top + viewport.getBoundingClientRect().top;
    const i = reach.findIndex((y) => y >= front);
    const len = i < 0 ? total : (total * i) / SAMPLES;
    // whole stitches, the one being sewn, then nothing
    const whole = Math.floor(len / (dash + gap));
    const last = Math.min(dash, len - whole * (dash + gap));
    const dashes = `${`${dash} ${gap} `.repeat(whole)}${last.toFixed(1)} ${total}`;
    for (const line of lines) line.style.strokeDasharray = dashes;
    // (nothing sewn yet: its round ends would still leave a dot on the needle's tip)
    svg.style.visibility = len > 2 ? '' : 'hidden';
    const p = path.getPointAtLength(len);
    const q = path.getPointAtLength(Math.min(total, len + 4));
    const angle = (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI;
    needle.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${angle.toFixed(1)}) scale(${size.toFixed(2)})`);
    needle.style.opacity = len > 2 && len < total - 2 ? '1' : '0';
  };

  const resized = new ResizeObserver(() => {
    layout();
    sew();
  });
  resized.observe(root);
  const off = onScrollFrame(viewport, sew);
  if (still) needle.style.display = 'none';
  return () => {
    resized.disconnect();
    off();
  };
}
