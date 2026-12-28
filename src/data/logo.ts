// The wordmark's glyphs and where each sits, for the landing's Logo.astro and the small
// LogoMark.astro.
import layout from './logo-layout.json';

export const { width, height, glyphs } = layout;
export type Glyph = (typeof glyphs)[number];

/** White TM lettering, on the same crop as the starburst glyph it is laid over. */
export const TM_SRC = '/assets/logo/starburst-tm.png';

const pct = (n: number, total: number) => `${(n / total) * 100}%`;
/** A glyph's box inside the wordmark, as inline CSS. */
export const boxStyle = (g: Glyph) =>
  `left:${pct(g.x, width)};top:${pct(g.y, height)};width:${pct(g.w, width)}`;
