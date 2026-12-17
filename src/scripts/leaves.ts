// Si sta come d'inverno (stories/InvernoStory.astro): leaves blown across the page, left to
// right, by a gusty wind. A fixed canvas draws them; they live in page coordinates, so
// scrolling passes them by — though scrolling also stirs the air, pushing them along the
// page's axis. Each leaf tumbles (a turn, and a flip that shows its paler back), drawn from
// a few sprites painted like the table top: sage green, ink veins. A leaf that leaves the
// screen comes back in from the left. Nothing is drawn under reduced motion.
import { prefersReduced } from './motion';
import type { Axis } from './hscroll';

const INK = '#141414';
const FACE = '#b8c39e';
const BACK = '#d6dcc4';
/** sprite size (px), long side; drawn down from there */
const SPRITE = 192;
/** sprite height, as a share of its length: room for the widest leaf */
const TALL = 0.7;
/** one leaf per this many px² of screen, within bounds */
const AREA_PER_LEAF = 42000;
const MIN_LEAVES = 10;
const MAX_LEAVES = 34;
/** the wind's mean speed, in screen widths per second */
const WIND = 0.16;
/** how much of the scroll's speed reaches the leaves */
const STIR = 0.35;

interface Leaf {
  x: number; // page px
  y: number;
  depth: number; // 0 far .. 1 near: bigger, faster
  size: number;
  angle: number;
  spin: number;
  flip: number;
  flipSpeed: number;
  phase: number;
  shape: number;
}

/** One leaf shape, face up and face down: [face, back]. */
function paintLeaf(shape: number): [HTMLCanvasElement, HTMLCanvasElement] {
  const width = [0.42, 0.3, 0.5][shape] * SPRITE;
  const bend = [0.08, -0.12, 0.02][shape];
  return [FACE, BACK].map((fill, side) => {
    const sprite = document.createElement('canvas');
    sprite.width = SPRITE;
    sprite.height = SPRITE * TALL;
    const g = sprite.getContext('2d')!;
    const mid = sprite.height / 2;
    const pad = 6;
    const tip = SPRITE - pad;
    // the outline: stalk end on the left, tip on the right, one side fuller than the other
    const outline = new Path2D();
    outline.moveTo(pad + 10, mid);
    outline.bezierCurveTo(SPRITE * 0.3, mid - width * (0.75 + bend), SPRITE * 0.7, mid - width * 0.55, tip, mid + bend * width);
    outline.bezierCurveTo(SPRITE * 0.72, mid + width * 0.5, SPRITE * 0.32, mid + width * (0.8 - bend), pad + 10, mid);
    g.fillStyle = fill;
    g.fill(outline);
    g.strokeStyle = INK;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    const edge = side ? 2.5 : 3.5;
    // the stalk, the only line past the outline
    g.lineWidth = edge;
    g.beginPath();
    g.moveTo(pad, mid + 2);
    g.lineTo(pad + 10, mid);
    g.stroke();
    // midrib and veins, kept inside the outline
    g.save();
    g.clip(outline);
    g.beginPath();
    g.moveTo(pad + 10, mid);
    g.quadraticCurveTo(SPRITE * 0.5, mid - bend * width, tip - 8, mid + bend * width);
    g.stroke();
    // veins, sweeping towards the tip, a little uneven like the table's
    g.lineWidth = side ? 1.6 : 2.4;
    for (let i = 1; i <= 5; i++) {
      const at = pad + 10 + (i / 6) * (tip - pad - 24);
      const on = mid + (bend * width * (at - pad)) / SPRITE;
      const reach = width * 0.62 * Math.sin((Math.PI * at) / SPRITE);
      for (const dir of [-1, 1]) {
        g.beginPath();
        g.moveTo(at, on);
        g.quadraticCurveTo(at + reach * 0.35, on + dir * reach * 0.45, at + reach * (0.7 + 0.1 * dir), on + dir * reach * 0.8);
        g.stroke();
      }
    }
    g.restore();
    // the outline last, over the vein ends
    g.lineWidth = edge;
    g.stroke(outline);
    return sprite;
  }) as [HTMLCanvasElement, HTMLCanvasElement];
}

export function leafWind(viewport: HTMLElement, axis: Axis): () => void {
  const canvas = viewport.querySelector<HTMLCanvasElement>('[data-leaves]');
  if (!canvas || prefersReduced()) return () => {};
  const ctx = canvas.getContext('2d')!;
  const sprites = [0, 1, 2].map(paintLeaf);
  const x = axis === 'x';
  const scroll = (): number => (x ? viewport.scrollLeft : viewport.scrollTop);

  let dpr = 1;
  let w = 0;
  let h = 0;
  let unit = 1; // a leaf's size unit: 1vh sideways, 1.4vw downwards
  let leaves: Leaf[] = [];

  /** a leaf at screen (sx, sy), with fresh looks */
  function leaf(sx: number, sy: number): Leaf {
    const depth = Math.random();
    const at = scroll();
    return {
      x: sx + (x ? at : 0),
      y: sy + (x ? 0 : at),
      depth,
      size: unit * (4 + 5 * depth),
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 3,
      flip: Math.random() * Math.PI * 2,
      flipSpeed: 1.5 + Math.random() * 3,
      phase: Math.random() * Math.PI * 2,
      shape: Math.floor(Math.random() * sprites.length),
    };
  }
  /** back in from the left, somewhere down the screen */
  const enter = (): Leaf => leaf(-unit * (4 + Math.random() * 18), h * (0.02 + Math.random() * 0.9));

  function measure(): void {
    dpr = Math.min(devicePixelRatio, 2);
    w = canvas!.clientWidth;
    h = canvas!.clientHeight;
    canvas!.width = Math.round(w * dpr);
    canvas!.height = Math.round(h * dpr);
    unit = x ? h / 100 : w / 70;
    const count = Math.min(MAX_LEAVES, Math.max(MIN_LEAVES, Math.round((w * h) / AREA_PER_LEAF)));
    // first time round they are already on their way: spread from off the left to the right
    leaves = Array.from({ length: count }, () => leaf(-w * 0.5 + Math.random() * w * 1.4, h * Math.random() * 0.92));
  }

  let last = performance.now();
  let lastScroll = scroll();
  let stir = 0; // the scroll's speed, eased (px/s)
  let frame = 0;

  function tick(now: number): void {
    frame = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!dt) return;
    const at = scroll();
    stir += ((at - lastScroll) / dt - stir) * Math.min(1, dt * 4);
    lastScroll = at;
    const t = now / 1000;
    // gusts: two slow waves beating together, never quite still
    const gust = 0.75 + 0.45 * Math.sin(t * 0.41) * Math.sin(t * 0.17 + 1.3) + 0.2 * Math.sin(t * 1.3);
    const wind = WIND * w * gust;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas!.width, canvas!.height);
    for (let i = 0; i < leaves.length; i++) {
      const l = leaves[i];
      const pace = 0.55 + 0.7 * l.depth;
      l.x += (wind * pace + (x ? stir * STIR : 0)) * dt;
      // flutter, a slow sink, lifted when it blows hard; downwards, the scroll stirs them too
      l.y += (Math.sin(t * 1.7 + l.phase) * unit * 6 + unit * 1.5 - (gust - 0.75) * unit * 5 + (x ? 0 : stir * STIR)) * dt;
      l.angle += l.spin * gust * dt;
      l.flip += l.flipSpeed * gust * dt;
      const sx = l.x - (x ? at : 0);
      const sy = l.y - (x ? 0 : at);
      if (sx > w + l.size * 2 || sy < -l.size * 4 || sy > h + l.size * 4) {
        leaves[i] = enter();
        continue;
      }
      const fold = Math.cos(l.flip);
      const sprite = sprites[l.shape][fold < 0 ? 1 : 0];
      const fx = Math.max(0.08, Math.abs(fold));
      const cos = Math.cos(l.angle) * dpr;
      const sin = Math.sin(l.angle) * dpr;
      ctx.setTransform(cos * fx, sin * fx, -sin, cos, sx * dpr, sy * dpr);
      ctx.drawImage(sprite, -l.size / 2, (-l.size * TALL) / 2, l.size, l.size * TALL);
    }
  }

  measure();
  frame = requestAnimationFrame(tick);
  window.addEventListener('resize', measure);
  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener('resize', measure);
  };
}
