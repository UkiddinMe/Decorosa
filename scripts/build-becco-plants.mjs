// One-off: draws the plants of Metto il becco's page (stories/BeccoStory.astro) — ones
// toucans live among —, a toucan after the dresser's, and the clearing they all stand in.
// Naive painting: flat two-tone leaves, every vein drawn, an ink outline.
// Each is an SVG made of a few primitives, rendered and trimmed to
// public/assets/stories/becco-plants/<name>.webp (+ its smaller copies, as image_sizes.py
// makes them); its size and where it is rooted go to src/data/becco-plants.json. The clearing
// is two opaque pictures, clearing.webp and (portrait screens) clearing-tall.webp.
//   node scripts/build-becco-plants.mjs [name …]
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const OUT = new URL('../public/assets/stories/becco-plants/', import.meta.url);
const MANIFEST = new URL('../src/data/becco-plants.json', import.meta.url);
const LEVELS = [500, 800, 1200]; // SIZES in src/data/images.ts
const LONG_SIDE = 1500;
/** the board a plant is drawn on, its root at the origin: [left, top, width, height] */
const BOARD = [-900, -1560, 1800, 1960];
const BOARDS = { palm: [-900, -1800, 1800, 1900], liana: [-400, -60, 800, 1520], toucan: [-580, -780, 1240, 1180] };

const INK = '#14211a';
const C = {
  deep: '#1a4533', forest: '#26603f', leaf: '#3f8049', moss: '#6f9a45', lime: '#a5b954',
  teal: '#2b6b60', sage: '#8bb494', bark: '#b9a98c', barkDark: '#8d7c62',
  orange: '#e9782b', yolk: '#f5b93c', red: '#c5412f', pink: '#dc8fa2', cream: '#f3ead8',
};

// ---- geometry
let rand;
const seeded = (seed) => () => {
  seed = (seed + 0x6d2b79f5) >>> 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const between = (a, b) => a + (b - a) * rand();
const rad = (deg) => (deg * Math.PI) / 180;
const n1 = (v) => v.toFixed(1);
const line = (pts) => `M${pts.map(([x, y]) => `${n1(x)} ${n1(y)}`).join('L')}`;
const range = (n, fn) => Array.from({ length: n }, (_, i) => fn(i, n > 1 ? i / (n - 1) : 0));
const add = ([x, y], [dx, dy], k = 1) => [x + dx * k, y + dy * k];
/** unit vector `deg` off straight up, clockwise */
const dir = (deg) => [Math.sin(rad(deg)), -Math.cos(rad(deg))];

/** a cubic Bézier as { at(t), normal(t) }, carried on straight past its ends */
function curve(p0, p1, p2, p3) {
  const raw = (t) => {
    const u = 1 - t;
    const f = (i) => u * u * u * p0[i] + 3 * u * u * t * p1[i] + 3 * u * t * t * p2[i] + t * t * t * p3[i];
    return [f(0), f(1)];
  };
  const slope = (t) => {
    const u = 1 - t;
    const f = (i) => 3 * u * u * (p1[i] - p0[i]) + 6 * u * t * (p2[i] - p1[i]) + 3 * t * t * (p3[i] - p2[i]);
    return [f(0), f(1)];
  };
  const clamp = (t) => Math.min(1, Math.max(0, t));
  return {
    at: (t) => add(raw(clamp(t)), slope(clamp(t)), t - clamp(t)),
    normal: (t) => {
      const [x, y] = slope(clamp(t));
      const l = Math.hypot(x, y) || 1;
      return [-y / l, x / l];
    },
    angle: (t) => {
      const [x, y] = slope(clamp(t));
      return (Math.atan2(x, -y) * 180) / Math.PI;
    },
  };
}
/** a stem or midrib leaving `from` at `deg` and bending under its weight */
function arch(from, deg, length, droop = 0.3) {
  const d = dir(deg);
  return curve(from, add(from, d, length * 0.4), add(add(from, d, length * 0.78), [0, length * droop * 0.25]), add(add(from, d, length), [0, length * droop]));
}

// ---- primitives (each returns SVG)
const stroke = (d, color, width, extra = '') =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${n1(width)}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const shape = (d, fill, edge = 3) =>
  `<path d="${d}Z" fill="${fill}" stroke="${INK}" stroke-width="${edge}" stroke-linejoin="round"/>`;

/** a tapering limb along a curve, two-tone, outlined */
function limb(c, w0, w1, light, dark, { edge = 3, marks = '' } = {}) {
  const side = (s) => range(30, (_, t) => add(c.at(t), c.normal(t), (s * (w0 + (w1 - w0) * t)) / 2));
  const mid = range(30, (_, t) => c.at(t));
  return shape(line([...side(1), ...side(-1).reverse()]), light, edge * 2)
    + `<path d="${line([...side(1), ...side(-1).reverse()])}Z" fill="${light}"/>`
    + `<path d="${line([...side(1), ...mid.reverse()])}Z" fill="${dark}"/>${marks}`;
}

const PROFILE = {
  /** a paddle: broad all along, on a short bare stalk */
  paddle: (t) => (t < 0.08 ? 0.05 : Math.pow(Math.sin(Math.PI * Math.pow((t - 0.08) / 0.92, 0.85)), 0.55)),
  /** a heart: widest near its lobed base */
  heart: (t) => Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(Math.max(0, (t + 0.16) / 1.16), 0.62))), 0.72),
  /** an egg, pointed */
  egg: (t) => Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(t, 0.72))), 0.8),
  lance: (t) => Math.sin(Math.PI * Math.pow(Math.min(1, t), 0.7)),
};

/**
 * A leaf along the midrib `c`. Its blade is ruled by veins: V(side, t, r) runs from the rib
 * (r 0) to the edge (r 1), leaning towards the tip by `lean`; paint, veins, cuts and the
 * outline all follow them.
 */
function leaf(c, width, {
  profile = 'paddle', light = C.leaf, dark = C.forest, vein = C.lime, rib = vein, from = 0, lean = 0.16,
  veins = 16, veinWidth = 2.2, stripes = null, cuts = [], cutWidth = 0.012, cutDepth = 0.35, holes = 0, streaks = 60, edge = 3, wobble = 0.03, ribWidth = 7,
} = {}) {
  const prof = PROFILE[profile];
  const phase = rand() * 9;
  const V = (s, t, r) => {
    // (straight out at the base, so a heart's lobes close round the stalk)
    const at = t + lean * r * (1 - Math.max(0, t)) * Math.min(1, (t - from) / 0.3);
    const ripple = 1 + wobble * Math.sin(at * 23 + phase + s) + wobble * 0.6 * Math.sin(at * 51 + phase * 2);
    return add(c.at(at), c.normal(at), s * width * prof(at) * r * ripple);
  };
  const vlinePts = (s, t, r0 = 0, r1 = 1) => range(9, (_, k) => V(s, t, r0 + (r1 - r0) * k));
  const outline = (s) => {
    const pts = [];
    const notches = cuts.filter((cut) => cut.side === s).sort((a, b) => a.at - b.at);
    for (let t = from; t <= 1.0001; t += 0.0125) {
      const notch = notches[0];
      if (notch && t >= notch.at - cutWidth) {
        const depth = notch.depth ?? cutDepth;
        pts.push(V(s, notch.at - cutWidth, 1), V(s, notch.at - cutWidth * 0.55, (1 + depth) / 2), V(s, notch.at, depth),
          V(s, notch.at + cutWidth * 0.55, (1 + depth) / 2), V(s, notch.at + cutWidth, 1));
        t = notch.at + cutWidth;
        notches.shift();
        continue;
      }
      pts.push(V(s, t, 1));
    }
    return pts;
  };
  const ribPts = range(30, (_, t) => c.at(Math.max(from, 0) + (1 - Math.max(from, 0)) * t));
  const halves = [1, -1].map((s) => ({ s, d: `${line([...ribPts, ...outline(s).reverse()])}Z`, fill: s === 1 ? dark : light }));
  const id = `c${Math.floor(rand() * 1e9)}`;
  let svg = `<clipPath id="${id}">${halves.map((h) => `<path d="${h.d}"/>`).join('')}</clipPath>`;
  svg += halves.map((h) => `<path d="${h.d}" fill="${h.fill}" stroke="${INK}" stroke-width="${edge * 2}" stroke-linejoin="round"/>`).join('');
  svg += halves.map((h) => `<path d="${h.d}" fill="${h.fill}"/>`).join('');
  svg += `<g clip-path="url(#${id})">`;
  const t0 = () => between(Math.max(from, -0.1), 0.95);
  // the brush: strokes along the veins, lighter by the rib, darker by the edge
  for (let i = 0; i < streaks; i++) {
    const s = rand() < 0.5 ? 1 : -1;
    const inner = rand() < 0.5;
    svg += stroke(line(vlinePts(s, t0(), inner ? 0 : between(0.45, 0.7), inner ? between(0.3, 0.6) : 1)),
      inner ? vein : INK, between(2, 6), `opacity="${inner ? 0.2 : 0.16}"`);
  }
  for (const s of [1, -1]) {
    for (let i = 0; i < veins; i++) {
      const t = Math.max(from, 0) + ((i + 0.6) / veins) * (0.96 - Math.max(from, 0)) + between(-0.006, 0.006);
      if (stripes) svg += stroke(line(vlinePts(s, t, 0.1, 0.9)), stripes, (width * 1.5) / veins, 'opacity="0.75"');
      svg += stroke(line(vlinePts(s, t + (stripes ? 0.5 / veins : 0))), vein, veinWidth, 'opacity="0.85"');
    }
    for (let i = 0; i < holes; i++) {
      const [x, y] = V(s, 0.12 + (i / holes) * 0.55, 0.26);
      svg += `<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${n1(width * 0.07)}" ry="${n1(width * 0.035)}" fill="${INK}" transform="rotate(${n1(c.angle(0.4) - 90 + s * 50)} ${n1(x)} ${n1(y)})"/>`;
    }
  }
  svg += '</g>';
  const taper = (s) => range(30, (_, t) => add(ribPts[Math.round(t * 29)], c.normal(t), (s * ribWidth * (1 - t * 0.85)) / 2));
  return `${svg}<path d="${line([...taper(1), ...taper(-1).reverse()])}Z" fill="${rib}"/>`;
}

/** evenly spread tears of a banana leaf, some deep, some only a nick */
const tears = (n) => range(n, () => ({ side: rand() < 0.5 ? 1 : -1, at: between(0.2, 0.85), depth: between(0.2, 0.75) }))
  .filter((cut, i, all) => all.findIndex((o) => o.side === cut.side && Math.abs(o.at - cut.at) < 0.06) === i);

/** a feather of leaflets either side of the rib `c` */
function frond(c, length, { n = 26, light = C.leaf, dark = C.forest, taper = (t) => Math.sin(Math.PI * (0.12 + 0.86 * t)), width = 0.085, fold = 55, from = 0.12, sag = 0.12, edge = 2 } = {}) {
  let svg = '';
  for (let i = 0; i < n; i++) {
    const t = from + ((1 - from) * i) / (n - 1);
    for (const s of [-1, 1]) {
      const l = length * taper(t) * between(0.92, 1.06);
      const c2 = arch(c.at(t), c.angle(t) + s * (fold - 28 * t) + between(-3, 3), l, sag);
      const w = Math.max(3, length * width * (0.6 + 0.4 * taper(t)));
      const side = (k) => range(9, (_, q) => add(c2.at(q), c2.normal(q), (k * w * PROFILE.lance(q)) / 2));
      const mid = range(9, (_, q) => c2.at(q));
      svg += `<path d="${line([...side(1), ...side(-1).reverse()])}Z" fill="${s > 0 ? dark : light}" stroke="${INK}" stroke-width="${edge}" stroke-linejoin="round"/>`
        + stroke(line(mid), s > 0 ? light : C.lime, 1.4, 'opacity="0.8"');
    }
  }
  const rib = range(24, (_, t) => c.at(t));
  return svg + stroke(line(rib), INK, 9) + stroke(line(rib), C.moss, 5);
}
const stalk = (c, w = 9, color = C.moss) => {
  const d = line(range(24, (_, t) => c.at(t)));
  return stroke(d, INK, w + 5) + stroke(d, color, w);
};

// ---- the plants, rooted at 0,0 and growing up (negative y)
const plants = {
  banana() {
    const crown = [20, -760];
    const trunk = curve([0, 0], [-30, -260], [30, -520], crown);
    const marks = range(9, (i, t) => {
      const a = trunk.at(t * 0.92);
      const b = trunk.at(Math.min(1, t * 0.92 + 0.1));
      return stroke(line([add(a, [i % 2 ? -42 : 42, 0]), add(b, [i % 2 ? 30 : -30, 0])]), INK, 3, 'opacity="0.7"');
    }).join('') + range(50, () => {
      const [x, y] = trunk.at(rand());
      const at = x + between(-34, 34);
      return stroke(line([[at, y], [at + between(-3, 3), y - between(20, 70)]]), INK, 1.6, 'opacity="0.4"');
    }).join('');
    const spec = [[-62, 640, 0.5], [66, 660, 0.45], [-30, 700, 0.12], [34, 690, 0.1], [-96, 520, 0.62], [100, 540, 0.6], [-4, 640, 0.02], [-48, 560, 0.42], [58, 520, 0.5]];
    const leaves = spec.map(([deg, l, droop], i) => leaf(arch(crown, deg, l, droop), l * 0.155, {
      light: [C.leaf, C.moss, C.leaf][i % 3], dark: [C.forest, C.leaf, C.deep][i % 3], veins: 30, veinWidth: 1.8, streaks: 110, cuts: tears(9), ribWidth: 13,
    }));
    return leaves.slice(0, 4).join('') + limb(trunk, 104, 62, C.lime, C.moss, { marks }) + leaves.slice(4).join('');
  },
  heliconia() {
    let svg = '';
    const paddles = [[-30, 950], [28, 1000], [-14, 1130], [12, 1060], [-46, 760], [44, 800]];
    paddles.forEach(([deg, l], i) => {
      const stem = arch([deg * 1.4, 0], deg * 0.7, l * 0.5, 0);
      svg += stalk(stem, 13, C.moss) + leaf(arch(stem.at(1), deg, l * 0.55, 0.16), l * 0.13, {
        light: i % 2 ? C.moss : C.leaf, dark: i % 2 ? C.leaf : C.teal, veins: 22, cuts: tears(2), ribWidth: 11, streaks: 70,
      });
    });
    // the flowers: boat-shaped bracts, left and right by turns down a zigzag stem
    for (const [x, deg, l, n] of [[-20, -16, 900, 8], [50, 20, 740, 7], [16, 3, 1120, 8]]) {
      const stem = arch([x, 0], deg, l, 0.05);
      svg += stalk(stem, 11, C.moss);
      for (let i = 0; i < n; i++) {
        const t = 0.56 + (0.44 * i) / (n - 1);
        const s = i % 2 ? 1 : -1;
        const size = 150 * (1 - 0.6 * (i / n));
        const p = stem.at(t);
        const tip = add(p, dir(stem.angle(t) + s * 58), size);
        const top = add(add(p, dir(stem.angle(t)), size * 0.2), dir(stem.angle(t) + s * 90), size * 0.22);
        const belly = add(p, dir(stem.angle(t) + s * 100), size * 0.62);
        const under = add(p, dir(stem.angle(t) + 180), size * 0.2);
        svg += `<path d="M${under.map(n1)}Q${belly.map(n1)} ${tip.map(n1)}Q${top.map(n1)} ${p.map(n1)}Z" fill="${C.red}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`
          + stroke(`M${add(p, [0, -2]).map(n1)}Q${top.map(n1)} ${tip.map(n1)}`, C.yolk, 8)
          + stroke(`M${under.map(n1)}Q${add(belly, p, 0).map((v, k) => n1(v * 0.7 + p[k] * 0.3))} ${tip.map(n1)}`, C.orange, 6, 'opacity="0.8"');
      }
    }
    return svg;
  },
  monstera() {
    let svg = '';
    const spec = [[-58, 560, -118], [60, 540, 122], [-34, 820, -88], [36, 860, 96], [2, 960, 20], [-70, 300, -128], [74, 290, 130], [-12, 600, -160], [22, 520, 158]];
    spec.forEach(([deg, l, face], i) => {
      const stem = arch([deg * 0.4, 0], deg, l, 0.08);
      const size = 370 + 40 * (i % 3);
      const blade = arch(stem.at(1), face, size, 0.12);
      const cuts = [1, -1].flatMap((side) => range(5, (_, t) => ({ side, at: 0.08 + 0.62 * t + between(-0.02, 0.02), depth: between(0.36, 0.5) })));
      svg += stalk(stem, 11) + leaf(blade, size * 0.5, {
        profile: 'heart', from: -0.15, light: i % 2 ? C.leaf : C.moss, dark: i % 2 ? C.teal : C.forest, cuts, cutWidth: 0.028, holes: 4, veins: 6, veinWidth: 3.4, lean: 0.24, streaks: 80, ribWidth: 9, wobble: 0.015,
      });
    });
    return svg;
  },
  calathea() {
    let svg = '';
    [[-44, 560], [46, 540], [-24, 760], [26, 800], [0, 900], [-62, 340], [62, 360], [-14, 500], [18, 460]].forEach(([deg, l], i) => {
      const stem = arch([deg * 0.6, 0], deg * 0.8, l * 0.5, 0);
      svg += stalk(stem, 8, C.lime) + leaf(arch(stem.at(1), deg * 1.15, l * 0.62, 0.18), l * 0.19, {
        profile: 'egg', light: C.forest, dark: C.deep, stripes: i % 2 ? C.sage : C.lime, vein: C.deep, rib: C.lime, veins: 11, lean: 0.3, streaks: 30, ribWidth: 7,
      });
    });
    return svg;
  },
  palm() {
    const crown = [90, -1120];
    const trunk = curve([0, 0], [-60, -380], [70, -760], crown);
    const marks = range(26, (_, t) => {
      const p = trunk.at(t * 0.97);
      const w = 27 - 11 * t;
      return stroke(`M${n1(p[0] - w)} ${n1(p[1])}Q${n1(p[0])} ${n1(p[1] + 14)} ${n1(p[0] + w)} ${n1(p[1])}`, INK, 2.6, 'opacity="0.75"');
    }).join('');
    const fronds = [[-100, 520, 0.5], [104, 530, 0.5], [-72, 600, 0.42], [76, 600, 0.42], [-42, 620, 0.26], [46, 620, 0.26], [-14, 600, 0.1], [18, 590, 0.12], [-122, 400, 0.45], [126, 400, 0.45]];
    const draw = ([deg, l, droop], i) => frond(arch(crown, deg, l, droop), l * 0.36, { light: i % 2 ? C.moss : C.leaf, dark: i % 2 ? C.forest : C.teal, width: 0.1, n: 24, sag: 0.3 });
    return fronds.slice(0, 6).map(draw).join('') + limb(trunk, 60, 34, C.bark, C.barkDark, { marks }) + fronds.slice(6).map(draw).join('');
  },
  fern() {
    let svg = '';
    [[-82, 620, 0.42], [84, 620, 0.42], [-60, 740, 0.4], [62, 750, 0.4], [-38, 800, 0.26], [40, 800, 0.26], [-15, 800, 0.1], [17, 780, 0.1], [-70, 460, 0.5], [70, 460, 0.5]].forEach(([deg, l, droop], i) => {
      svg += frond(arch([deg * 0.2, 0], deg, l, droop), l * 0.24, { n: 30, light: i % 2 ? C.lime : C.moss, dark: i % 2 ? C.moss : C.leaf, width: 0.13, fold: 72, from: 0.1, sag: 0.05, taper: (t) => Math.pow(1 - t, 0.7) * Math.min(1, 0.35 + t * 4) + 0.04 });
    });
    // two croziers still furled
    for (const [x, h, s] of [[-26, 430, -1], [30, 360, 1]]) {
      const pts = [...range(12, (_, t) => [x + s * 14 * t, -h * t]), ...range(44, (_, t) => {
        const a = t * Math.PI * 3.6;
        const r = 48 * (1 - t * 0.86);
        return [x + s * (14 + 48 - Math.cos(a) * r), -h - Math.sin(a) * r];
      })];
      svg += stroke(line(pts), INK, 19) + stroke(line(pts), C.lime, 13);
    }
    return svg;
  },
  // hanging from above: rooted at its top, growing down
  liana() {
    let svg = '';
    for (const [x, l, sway] of [[-110, 1050, 90], [90, 1320, -80], [0, 720, 50]]) {
      const c = curve([x, 0], [x + sway, l * 0.33], [x - sway, l * 0.66], [x + sway * 0.4, l]);
      svg += stalk(c, 8, C.barkDark);
      const n = Math.round(l / 82);
      for (let i = 1; i <= n; i++) {
        const s = i % 2 ? 1 : -1;
        const size = between(150, 200) * (1 - 0.3 * (i / n));
        const stem = arch(c.at(i / n), s * 100, 34, 0.3);
        svg += stalk(stem, 4) + leaf(arch(stem.at(1), s * between(128, 152), size, 0.1), size * 0.42, {
          profile: 'heart', from: -0.13, light: i % 3 ? C.leaf : C.moss, dark: i % 3 ? C.forest : C.leaf, veins: 6, lean: 0.25, streaks: 24, ribWidth: 5, wobble: 0.01,
        });
      }
    }
    return svg;
  },
  // after the dresser's right-hand toucan, on her hatched branch; rooted at the branch's cut end
  toucan() {
    const branch = curve([620, 60], [380, 10], [40, 60], [-330, -40]);
    const hatch = range(90, () => {
      const t = rand();
      const p = add(branch.at(t), branch.normal(t), between(-0.36, 0.36) * (92 - 56 * t));
      return stroke(line([p, add(p, dir(branch.angle(t)), between(12, 34))]), INK, 4);
    }).join('');
    const twig = curve([-120, 20], [-190, -60], [-230, -110], [-290, -190]);
    const P = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" stroke-linejoin="round" ${extra}/>`;
    const edge = `stroke="${INK}" stroke-width="5"`;
    const black = '#17171a';
    const tail = P('M150 -40C190 80 200 220 170 330L60 340C50 220 60 90 50 -20Z', black)
      + range(4, (i) => stroke(`M${82 + i * 24} 40Q${96 + i * 24} 180 ${84 + i * 24} 318`, '#4a4a52', 3)).join('');
    const body = P('M-60 -640C20 -700 120 -650 140 -540C152 -470 190 -430 220 -340C262 -210 230 -60 150 -10C60 30 -40 0 -80 -90C-120 -180 -110 -290 -60 -370C-90 -450 -110 -580 -60 -640Z', black);
    const bib = P('M-72 -560C-40 -540 10 -500 40 -470C62 -400 30 -300 -40 -290C-100 -290 -124 -360 -112 -430C-106 -480 -92 -520 -72 -560Z', C.cream);
    const wing = P('M40 -380C140 -400 230 -300 236 -190C240 -90 200 -10 150 40C80 -10 10 -120 6 -230C4 -300 10 -350 40 -380Z', '#26262b', 'stroke="#4a4a52" stroke-width="4"')
      + range(7, (i) => stroke(`M${50 + i * 18} ${-330 + i * 16}C${70 + i * 18} ${-220 + i * 10} ${100 + i * 12} ${-110 + i * 8} ${140 + i * 4} ${-20 + i * 2}`, '#4a4a52', 3)).join('');
    const scallops = range(4, (r) => range(4 - (r % 2), (i) => stroke(`M${-78 + i * 30 + (r % 2) * 14} ${-250 + r * 42}q14 20 28 0`, '#4a4a52', 3)).join('')).join('');
    const beak = P('M-52 -628C-150 -720 -330 -712 -440 -590C-476 -548 -490 -500 -486 -452C-440 -500 -380 -520 -300 -520C-200 -520 -120 -520 -70 -520Z', C.yolk, edge)
      + P('M-404 -626C-460 -580 -496 -510 -486 -452C-456 -486 -424 -504 -390 -512C-376 -550 -384 -592 -404 -626Z', black, edge)
      + stroke('M-388 -548C-290 -580 -170 -572 -72 -566', C.orange, 7)
      + P('M-66 -640C-90 -600 -92 -550 -74 -506L-40 -512L-34 -634Z', black);
    const eye = P('M-34 -622C10 -640 56 -606 50 -566C44 -530 0 -520 -26 -546C-44 -566 -50 -604 -34 -622Z', C.orange)
      + `<circle cx="8" cy="-582" r="19" fill="${black}"/><circle cx="8" cy="-582" r="13" fill="none" stroke="${C.cream}" stroke-width="3.5"/><circle cx="3" cy="-588" r="4" fill="${C.cream}"/>`;
    const foot = (x) => range(3, (i) => stroke(`M${x + i * 17} -24q-9 30 0 60`, INK, 16) + stroke(`M${x + i * 17} -24q-9 30 0 60`, '#6f8a94', 10)).join('');
    const sprig = [[-290, -190, -40], [-330, -40, -80], [-240, -120, 20], [300, 0, -20]].map(([x, y, a]) => leaf(arch([x, y], a, 170, 0.15), 40, { profile: 'egg', veins: 9, light: C.moss, dark: C.leaf, streaks: 14, ribWidth: 5 })).join('');
    return tail + limb(twig, 26, 12, C.cream, C.bark) + limb(branch, 92, 34, C.cream, '#e2d6bf', { edge: 3.5, marks: hatch }) + sprig + body + bib + scallops + wing + beak + eye + foot(-30) + foot(60);
  },
};

const SEEDS = { banana: 4, heliconia: 7, monstera: 11, calathea: 2, palm: 9, fern: 3, liana: 14, toucan: 13 };

/** The paint: the board mottled light and dark in dabs, laid on every plant alike. */
const mottle = sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="900" height="980">
  <filter id="d" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.011 0.03" numOctaves="4" seed="3"/><feColorMatrix values="0 0 0 0 0.05  0 0 0 0 0.1  0 0 0 0 0.12  1.3 0 0 0 -0.55"/></filter>
  <filter id="l" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.03 0.012" numOctaves="4" seed="8"/><feColorMatrix values="0 0 0 0 0.98  0 0 0 0 0.9  0 0 0 0 0.62  0 0.9 0 0 -0.4"/></filter>
  <rect width="100%" height="100%" filter="url(#d)"/><rect width="100%" height="100%" filter="url(#l)"/></svg>`))
  .resize(1800, 1960).png({ compressionLevel: 1 }).toBuffer();
/** plants that aren't rooted in the ground, so their foot isn't in the shade */
const UNSHADED = ['liana', 'toucan'];

async function build(name) {
  rand = seeded(SEEDS[name]);
  const [left, top, width, height] = BOARDS[name] ?? BOARD;
  const board = `xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${left} ${top} ${width} ${height}"`;
  const box = `x="${left}" y="${top}" width="${width}" height="${height}"`;
  const svg = `<svg ${board}>
    <filter id="hand" filterUnits="userSpaceOnUse" ${box}><feTurbulence type="fractalNoise" baseFrequency="0.009" numOctaves="2" seed="5"/><feDisplacementMap in="SourceGraphic" scale="22" xChannelSelector="R" yChannelSelector="G"/></filter>
    <g filter="url(#hand)">${plants[name]()}</g></svg>`;
  const shade = `<svg ${board}><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="-620" y2="60"><stop stop-color="#0c2a26" stop-opacity="0"/><stop offset="1" stop-color="#0c2a26" stop-opacity="0.72"/></linearGradient><rect ${box} fill="url(#g)"/></svg>`;
  const dabs = await sharp(await mottle).extract({ left: 0, top: 0, width, height }).png({ compressionLevel: 1 }).toBuffer();
  const painted = await sharp(Buffer.from(svg))
    .composite([...(name === 'toucan' ? [] : [{ input: dabs, blend: 'atop' }]), ...(UNSHADED.includes(name) ? [] : [{ input: Buffer.from(shade), blend: 'atop' }])])
    .png({ compressionLevel: 1 }).toBuffer();
  const { data, info } = await sharp(painted)
    .trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 1 }).png({ compressionLevel: 1 }).toBuffer({ resolveWithObject: true });
  const long = Math.max(info.width, info.height);
  const scale = Math.min(1, LONG_SIDE / long);
  const w = Math.round(info.width * scale);
  const h = Math.round(info.height * scale);
  const save = (level) => sharp(data).resize({ width: Math.max(1, Math.round((w * level) / Math.max(w, h))) })
    .webp({ quality: 82, alphaQuality: 90, effort: 4 }).toFile(new URL(`${name}${level === Math.max(w, h) ? '' : `-${level}`}.webp`, OUT).pathname.replace(/^\/(?=[A-Z]:)/, ''));
  const files = await Promise.all([Math.max(w, h), ...LEVELS.filter((l) => l < Math.max(w, h))].map(save));
  console.log(name, `${w}x${h}`, files.map((f) => `${Math.round(f.size / 1024)}K`).join(' '));
  // the root, as fractions of the picture
  return [name, { w, h, x: +((info.trimOffsetLeft - left) / info.width).toFixed(4), y: +((info.trimOffsetTop - top) / info.height).toFixed(4) }];
}

/** the clearing: nothing but brushed greens, lighter around `glow` */
const CLEARINGS = {
  clearing: { size: [2400, 1200], glow: [0.56, 0.36] },
  'clearing-tall': { size: [900, 2000], glow: [0.5, 0.3] },
};
async function buildClearing(name) {
  const { size: [w, h], glow: [gx, gy] } = CLEARINGS[name];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
    <radialGradient id="air" gradientUnits="userSpaceOnUse" cx="${gx * w}" cy="${gy * h}" r="${Math.max(w, h) * 0.6}"><stop stop-color="#47835a"/><stop offset="0.45" stop-color="#38704e"/><stop offset="1" stop-color="#1f4c38"/></radialGradient>
    <linearGradient id="foot" x1="0" x2="0" y1="0" y2="1"><stop offset="0.6" stop-color="#12342a" stop-opacity="0"/><stop offset="1" stop-color="#12342a" stop-opacity="0.75"/></linearGradient>
    <rect width="100%" height="100%" fill="url(#air)"/>
    <rect width="100%" height="100%" fill="url(#foot)"/></svg>`;
  const dabs = await sharp(await mottle).resize(w, h, { fit: 'cover' }).ensureAlpha().composite([{ input: Buffer.from([0, 0, 0, 70]), raw: { width: 1, height: 1, channels: 4 }, tile: true, blend: 'dest-in' }]).png({ compressionLevel: 1 }).toBuffer();
  const painted = await sharp(Buffer.from(svg)).composite([{ input: dabs }]).removeAlpha().png({ compressionLevel: 1 }).toBuffer();
  const long = Math.max(w, h);
  const files = await Promise.all([long, ...LEVELS].map((level) => sharp(painted).resize({ width: Math.round((w * level) / long) })
    .webp({ quality: 78, effort: 4 }).toFile(new URL(`${name}${level === long ? '' : `-${level}`}.webp`, OUT).pathname.replace(/^\/(?=[A-Z]:)/, ''))));
  console.log(name, `${w}x${h}`, files.map((f) => `${Math.round(f.size / 1024)}K`).join(' '));
}

const asked = process.argv.slice(2);
const wanted = (all) => (asked.length ? all.filter((name) => asked.includes(name)) : all);
await mkdir(OUT, { recursive: true });
const known = asked.length ? JSON.parse(await readFile(MANIFEST, 'utf8')) : {};
// four at a time
const done = {};
const queue = wanted(Object.keys(plants));
await Promise.all(range(4, async () => {
  for (let name = queue.shift(); name; name = queue.shift()) Object.assign(done, Object.fromEntries([await build(name)]));
}));
for (const name of wanted(Object.keys(CLEARINGS))) await buildClearing(name);
await writeFile(MANIFEST, `${JSON.stringify(Object.fromEntries(Object.keys(plants).filter((n) => done[n] ?? known[n]).map((n) => [n, done[n] ?? known[n]])), null, 2)}\n`);
