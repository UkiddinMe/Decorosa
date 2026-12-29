"""Draws the quote beside the Ricami page's untitled work (stories/RicamiQuote.astro) as
liquid lettering, one per language: src/components/stories/ricami-quote.json.

Each line of words is as wide as the column. Its letters start from Permanent Marker (Apache
licence, one of the site's fonts), uneven in height and tilt; they are bent by slow waves, some
let a drip run into the gap below, and blurring then cutting the ink at a level rounds it all
into one pool, as surface tension would. Traced, each letter is an outline and the glint along
its upper left edge.

By hand, from the repo's root (needs Pillow + NumPy + OpenCV):
`python scripts/build-ricami-quote.py`. The words must match artifacts.ts.
"""
import json
import os
import random

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
FONTS = os.path.join(ROOT, 'node_modules/@fontsource')
MARKER = ImageFont.truetype(os.path.join(FONTS, 'permanent-marker/files/permanent-marker-latin-400-normal.woff'), 400)
# the marker's U comes out as a V and its N as an H: these are Jost's (OFL), leaning like the rest
ROUND = ImageFont.truetype(os.path.join(FONTS, 'jost/files/jost-latin-700-normal.woff'), 400)
OUT = os.path.join(ROOT, 'src/components/stories/ricami-quote.json')

LINES = {
    'it': ['UN UOMO', 'SERVE', 'A UNA', 'DONNA', 'COME', 'UNA BICI', 'A UN', 'PESCE'],
    'en': ['A WOMAN', 'NEEDS', 'A MAN', 'LIKE', 'A FISH', 'NEEDS A', 'BICYCLE'],
}
WIDTH = 600  # the column, in the drawing's units
GAP = 34  # between lines, for the drips
PAD = 60  # room round a letter while it is worked on
SCALE = 2  # pixels per unit
DRIPS = 'ADEFHKMPR'  # letters with feet: under a bowl a drip makes another letter of it


def face(ch: str) -> ImageFont.FreeTypeFont:
    return ROUND if ch in 'UN' else MARKER


def trace(mask: np.ndarray, dx: float, dy: float, step: float, least: float) -> str:
    """the ink's edges as smooth closed curves (quadratics through the mid-points)"""
    d = ''
    level = cv2.resize(mask, None, fx=2, fy=2, interpolation=cv2.INTER_LINEAR)
    contours, _ = cv2.findContours((level > 0.5).astype(np.uint8), cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    for c in contours:
        pts = c[:, 0].astype(float) / (2 * SCALE)
        if cv2.contourArea(c) < least * (2 * SCALE) ** 2:
            continue
        along = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(np.vstack([pts, pts[:1]]), axis=0).T))])
        n = max(6, round(along[-1] / step))
        at = np.linspace(0, along[-1], n, endpoint=False)
        ring = np.vstack([pts, pts[:1]])
        p = np.stack([np.interp(at, along, ring[:, k]) for k in (0, 1)], 1) + (dx, dy)
        mid = (p + np.roll(p, -1, 0)) / 2
        # whole units, each pair relative to the point before, to keep it short
        p, mid = p.round().astype(int), mid.round().astype(int)
        d += 'M{} {}'.format(*mid[-1])
        for a, b, start in zip(p, mid, np.roll(mid, 1, 0)):
            d += ' '.join(['q{}'.format(a[0] - start[0]), *map(str, (a[1] - start[1], *(b - start)))]).replace(' -', '-')
        d += 'z'
    return d


def liquid(ch: str, w: float, h: float, x: float, y: float, rnd: random.Random) -> dict:
    """one letter, `w` by `h` at `x`, `y`: its outline and its glint"""
    size = (int((w + 2 * PAD) * SCALE), int((h + 2 * PAD) * SCALE))
    font = face(ch)
    box = font.getbbox(ch)
    glyph = Image.new('L', (box[2] - box[0], box[3] - box[1]))
    ImageDraw.Draw(glyph).text((-box[0], -box[1]), ch, font=font, fill=255)
    glyph = glyph.resize((max(1, int(w * SCALE)), int(h * SCALE)), Image.LANCZOS)
    ink = Image.new('L', size)
    ink.paste(glyph, (PAD * SCALE, PAD * SCALE))
    ink = ink.rotate(rnd.uniform(-4, 4) - (8 if ch in 'UN' else 0), Image.BICUBIC)

    # bent by waves, the same across the whole drawing so that neighbours lean together
    gy, gx = np.mgrid[0:size[1], 0:size[0]].astype(np.float32)
    ax, ay = gx / SCALE + x, gy / SCALE + y
    k = min(1.0, h / 110)
    sx = gx + SCALE * k * (6 * np.sin(ay / 21 + ax / 90) + 2.5 * np.sin(ay / 9.5 + 1))
    sy = gy + SCALE * k * (5 * np.sin(ax / 26 + ay / 70) + 2 * np.sin(ax / 11))
    bent = cv2.remap(np.asarray(ink, np.float32) / 255, np.float32(sx), np.float32(sy), cv2.INTER_LINEAR)

    # a drip from a foot of the letter, thin then swelling into a bead
    solid = (bent > 0.5).astype(np.uint8)
    feet = np.where(solid.any(0), size[1] - 1 - solid[::-1].argmax(0), 0)
    if ch in DRIPS and rnd.random() < 0.6 and h > 75:
        low = np.where(feet > feet.max() - 8 * SCALE)[0]
        px = int(low[int(len(low) * rnd.uniform(0.25, 0.75))])
        run = rnd.uniform(16, 27)
        top, end = int(feet[px]) - 6 * SCALE, int(feet[px] + run * SCALE)
        cv2.line(bent, (px, top), (px, end), 1.0, int(5.5 * SCALE), cv2.LINE_AA)
        cv2.circle(bent, (px, end), int(5 * SCALE), 1.0, -1, cv2.LINE_AA)

    # surface tension: necks thicken, corners round off, feet pool
    soft = cv2.GaussianBlur(bent, (0, 0), 4.6 * SCALE * max(0.5, k))
    pool = np.clip((soft - 0.40) * 9 + 0.5, 0, 1)
    inner = cv2.GaussianBlur((cv2.erode(pool, np.ones((3, 3)), iterations=int(4 * SCALE * max(0.7, k)))), (0, 0), 1.5 * SCALE)
    shift = int(4.2 * SCALE * max(0.7, k))
    moved = np.zeros_like(inner)
    moved[shift:, shift:] = inner[:-shift, :-shift]
    glint = cv2.GaussianBlur(np.clip(inner - moved, 0, 1), (0, 0), 1.0 * SCALE)
    glint = np.clip((glint - 0.42) * 6 + 0.5, 0, 1)
    return {'ink': trace(pool, x - PAD, y - PAD, 12, 16), 'glint': trace(glint, x - PAD, y - PAD, 14, 45)}


def draw(lines: list[str], seed: int) -> dict:
    rnd = random.Random(seed)
    y, letters = 20.0, []
    for line in lines:
        # natural widths at the font's own size, then the whole line scaled to the column
        widths = [0 if c == ' ' else face(c).getbbox(c)[2] - face(c).getbbox(c)[0] for c in line]
        tall = np.mean([MARKER.getbbox(c)[3] - MARKER.getbbox(c)[1] for c in line if c != ' '])
        space, between = 0.42 * tall, 0.1 * tall
        natural = sum(w or space for w in widths) + between * (len(line) - 1)
        f = WIDTH / natural
        h = min(tall * f, 170.0)
        x = 20.0
        for c, w in zip(line, widths):
            if c != ' ':
                up = h * rnd.uniform(0.93, 1.07)
                letters.append(liquid(c, w * f, up, x, y + (h - up) / 2 + 4 * np.sin(x / 80), rnd))
            x += (w or space) * f + between * f
        y += h + GAP
    return {'box': f'0 0 {WIDTH + 40} {y:.0f}', 'letters': letters}


if __name__ == '__main__':
    out = {lang: draw(lines, 7) for lang, lines in LINES.items()}
    with open(OUT, 'w', encoding='utf8', newline='\n') as file:
        json.dump(out, file, indent=1)
        file.write('\n')
    print({k: (v['box'], len(json.dumps(v))) for k, v in out.items()})
