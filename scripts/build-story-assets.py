"""One-off: derive the assets of the artifact "story" pages (the slices of a detail page)
from the raw shots in the sibling `Decorosa Data/` folder.

Needs Pillow + NumPy + SciPy + OpenCV, and an ffmpeg with libx264 for the videos — the
`FFMPEG` env var, else `imageio_ffmpeg`'s bundled binary, else `ffmpeg` on PATH.

Tigre (`MY/1. Tigre/...`):
  * the photos, straight to webp (long side capped);
  * the staged scene ("ambientazione"): the ink drawing with the painted chest erased —
    the page sets the live chest (TigerPiece) back on the desk. Prints where it goes;
  * a still from the illustrated teaser (IMG_0015): the orange/black stripes;
  * the teaser itself as a loop, minus its "coming soon" frames, and the phone demo
    (IMG_2520) re-encoded small and muted, each with a poster.

Llorona (`MY/6. llorona/llorona-detail/...`):
  * the photos, straight to webp — the closed roll-top registered onto the open one
    (SIFT + RANSAC homography), so the page can roll the shutter up between them;
  * the stone wall behind the desk, flat-fielded and made seamless both ways: the
    page's own wall; and the terrazzo in front of it, its floor;
  * the roll-top being pulled shut, from the side (IMG_2699) and face-on (IMG_2698),
    muted at 720px, each with a poster.

Drago (`MY/5. Drago/l_anno del drago di legno/...`):
  * the photos, straight to webp, and for the page's wipe the painted one with the cut-out's
    rose retouch laid back on it, and the brown cabinet as it was (IMG_9829) warped onto
    it from hand-measured points;
  * square crops of the details, for the turntable's plates;
  * the piece turning (IMG_0535) and the door opening (IMG_0538), muted at 1080px.

Metto il becco (`MY/7. Metto il becco/metto il becco nelle vostre credenze/...`): only the
files the artist marked for the page, `Img<n>` and `Vid` (the rest are left alone):
  * the photos, straight to webp;
  * the drawers being opened (Vid.mov), muted at 720px, with a poster.

Attacchini (`MY/2. Attacchini/...`): one photo and the staged ink drawing, nothing more:
  * both to webp;
  * square crops of the details the page zooms into (the three heads, the flowers, the
    leaves) and the cornice's frieze — the photo is small, so each is enlarged 3x
    (Lanczos + a light unsharp mask) rather than left for the browser to smear.

Si sta come d'inverno (`MY/3. Si sta come d_inverno/...`): the artist's collage and one photo:
  * the collage (black wall, clock, drawn floor, the table's photo) with the photo's cream
    square greyed out to white around the table; prints where the cut-out sits on it;
  * the photo, straight to webp;
  * the drawn floor carried on past the collage, as SVG: right of the photo (wide) in the
    photo's own perspective (its tile grid fitted from its grout lines), fading in over the
    photo's last stretch, under the skirting until that sinks under the page's bottom edge,
    the box it goes in printed; below the
    collage (tall) a seam bending its lines into a lattice, then the lattice's tile.

Run with the story to build: `python scripts/build-story-assets.py tigre|llorona|drago|becco|attacchini|si-sta-come` — then
the smaller copies of every picture are remade (image_sizes.py).
"""
import os
import re
import subprocess
import sys
import tempfile

import cv2
import numpy as np
from PIL import Image, ImageFilter, ImageOps
from scipy import ndimage
from scipy.optimize import least_squares

import image_sizes
from drago_retouch import drago_without_roses

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
DATA = os.path.join(os.path.dirname(ROOT), 'Decorosa Data')
PUB = os.path.join(ROOT, 'public', 'assets', 'stories')

TIGRE_SRC = os.path.join(DATA, 'MY', '1. Tigre', 'tigre contro tigre UNA TIGRE CHE PORTA GIOIE')

# raw name -> published name
TIGRE_PHOTOS = {
    'IMG_2383.jpeg': 'shut',
    'IMG_2384.jpeg': 'open',
    'IMG_2524.jpeg': 'top',
    'IMG_2571.jpeg': 'tongue',
}

# The teaser's frames (5 fps): 0-5 stripes, 6-8 "coming soon", then the drawing, the
# face, the title card and the TM star (kept: the teaser plays them all).
TEASER_SKIP = range(6, 9)
TEASER_STRIPES = 0


def ffmpeg() -> str:
    if os.environ.get('FFMPEG'):
        return os.environ['FFMPEG']
    try:
        import imageio_ffmpeg

        return imageio_ffmpeg.get_ffmpeg_exe()
    except ImportError:
        return 'ffmpeg'


# the story being built: its published folder (set in main)
OUT = ''


def save_webp(img: Image.Image, name: str, long_side: int = 1800, quality: int = 80) -> None:
    img = img.copy()
    img.thumbnail((long_side, long_side), Image.LANCZOS)
    img.save(os.path.join(OUT, name + '.webp'), quality=quality, method=6)
    print(f'{name}.webp {img.size[0]}x{img.size[1]}')


def load(folder: str, raw: str) -> Image.Image:
    return ImageOps.exif_transpose(Image.open(os.path.join(folder, raw))).convert('RGB')


def photos() -> None:
    for raw, name in TIGRE_PHOTOS.items():
        save_webp(load(TIGRE_SRC, raw), name)


def scene() -> None:
    """Erase the chest from the staged drawing: the saturated paint, plus the black mouth
    drawer that hangs under it (not saturated, so boxed by hand), hulled and widened a
    hair, painted paper white. Everything the live chest won't cover is plain paper."""
    rgb = np.asarray(Image.open(os.path.join(TIGRE_SRC, 'ambientazione tigre copia.jpg')).convert('RGB'))
    hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV)
    paint = (hsv[..., 1] > 60) & (hsv[..., 2] > 40)
    lab, n = ndimage.label(paint)
    chest = lab == (np.argmax(ndimage.sum(paint, lab, range(1, n + 1))) + 1)
    ys, xs = np.where(chest)
    left, right, top = xs.min(), xs.max(), ys.min()
    # the dark green base and the drawer, below where the paint mask stops
    base_bottom, drawer = 966, (690, 830, 1036)
    pts = np.column_stack([xs, ys]).astype(np.int32)
    pts = np.vstack([pts, [[left, base_bottom], [right, base_bottom],
                           [drawer[0], drawer[2]], [drawer[1], drawer[2]]]]).astype(np.int32)
    mask = np.zeros(paint.shape, np.uint8)
    cv2.fillConvexPoly(mask, cv2.convexHull(pts), 255)
    mask = cv2.dilate(mask, np.ones((7, 7), np.uint8))
    out = rgb.copy()
    out[mask > 0] = 255
    save_webp(Image.fromarray(out), 'scene', long_side=1600, quality=82)

    # The live chest: the showcase cut-out, as wide as the painted chest, standing on the
    # same base line. Percentages of the scene, for TigreStory.astro.
    art_w, art_h = Image.open(os.path.join(ROOT, 'public', 'assets', 'showcase', 'my.webp')).size
    w = right - left
    h = w * art_h / art_w
    size = rgb.shape[1]
    print(f'live chest: left {100 * left / size:.2f}%  top {100 * (base_bottom - 4 - h) / size:.2f}%'
          f'  width {100 * w / size:.2f}%')


def teaser_frames() -> list:
    cap = cv2.VideoCapture(os.path.join(TIGRE_SRC, 'IMG_0015.mp4'))
    frames = []
    while True:
        ok, frame = cap.read()
        if not ok:
            return frames
        frames.append(cv2.cvtColor(frame, cv2.COLOR_BGR2RGB))


def teaser() -> None:
    frames = teaser_frames()
    save_webp(Image.fromarray(frames[TEASER_STRIPES]), 'stripes', long_side=1400)
    keep = [f for i, f in enumerate(frames) if i not in TEASER_SKIP]
    with tempfile.TemporaryDirectory() as tmp:
        for i, f in enumerate(keep):
            Image.fromarray(f).save(os.path.join(tmp, f'{i:03d}.png'))
        encode(['-framerate', '5', '-i', os.path.join(tmp, '%03d.png')], 'teaser', 1184, fps=5)
    Image.fromarray(keep[0]).resize((1184, 822), Image.LANCZOS).save(
        os.path.join(OUT, 'teaser.webp'), quality=80)


def demo() -> None:
    encode(['-i', os.path.join(TIGRE_SRC, 'IMG_2520.MOV')], 'demo', 720, crf=30)
    cap = cv2.VideoCapture(os.path.join(TIGRE_SRC, 'IMG_2520.MOV'))
    ok, frame = cap.read()
    poster = Image.fromarray(cv2.cvtColor(frame, cv2.COLOR_BGR2RGB))
    poster.thumbnail((720, 1280))
    poster.save(os.path.join(OUT, 'demo.webp'), quality=78)


LLORONA_SRC = os.path.join(DATA, 'MY', '6. llorona', 'llorona-detail')

LLORONA_PHOTOS = {
    'IMG_3007.jpeg': 'open',
    'IMG_2680.jpeg': 'stars',
    'IMG_2817.jpeg': 'snake',
    'IMG_2989.jpeg': 'front',
}
# the wall above the desk in IMG_2690 (px of the upright photo), and the tile's size
WALL_SRC, WALL_BOX = 'IMG_2690.jpeg', (0, 0, 3024, 1240)
WALL_H, WALL_BLEND = 900, 160
# the terrazzo floor in IMG_3007, clear of the desk and its shadow (px of the upright
# photo), and the strip's height
FLOOR_SRC, FLOOR_BOX = 'IMG_3007.jpeg', (800, 3100, 3024, 4032)
FLOOR_H, FLOOR_BLEND = 420, 60
# the desk's front in the roll-top pair (left, top, right, bottom as fractions of the
# frame) — below its starry top, which turned with it on another plane
DESK = (0.2, 0.29, 0.84, 0.58)


def llorona_photos() -> None:
    for raw, name in LLORONA_PHOTOS.items():
        save_webp(load(LLORONA_SRC, raw), name)
    # The closed roll-top (IMG_3008), warped onto the open one: the desk shifted between
    # the two, so only keypoints on its front (DESK) count — the
    # page wipes from one to the other inside the shutter's box only.
    open_, shut = load(LLORONA_SRC, 'IMG_3007.jpeg'), load(LLORONA_SRC, 'IMG_3008.jpeg')
    a, b = (cv2.cvtColor(np.asarray(im.resize((im.width // 2, im.height // 2))), cv2.COLOR_RGB2GRAY)
            for im in (open_, shut))
    mask = np.zeros(a.shape, np.uint8)
    h, w = a.shape
    mask[round(DESK[1] * h):round(DESK[3] * h), round(DESK[0] * w):round(DESK[2] * w)] = 255
    sift = cv2.SIFT_create(4000)
    ka, da = sift.detectAndCompute(a, mask)
    kb, db = sift.detectAndCompute(b, mask)
    pairs = cv2.BFMatcher().knnMatch(db, da, k=2)
    good = [m for m, n in pairs if m.distance < 0.7 * n.distance]
    src = np.float32([kb[m.queryIdx].pt for m in good]) * 2
    dst = np.float32([ka[m.trainIdx].pt for m in good]) * 2
    hom, _ = cv2.findHomography(src, dst, cv2.RANSAC, 4.0)
    warped = cv2.warpPerspective(np.asarray(shut), hom, open_.size, borderMode=cv2.BORDER_REPLICATE)
    save_webp(Image.fromarray(warped), 'closed')


def llorona_wall() -> None:
    """The page's stone: the wall above the desk, its light flattened (divided by its own
    heavy blur) so no tile is brighter than the next, then made seamless both ways by
    folding each far edge back over the near one."""
    rgb = np.asarray(load(LLORONA_SRC, WALL_SRC).crop(WALL_BOX)).astype(np.float32)
    lum = rgb.mean(axis=2, keepdims=True)
    rgb = rgb / np.maximum(cv2.GaussianBlur(lum, (0, 0), 160)[..., None], 1) * lum.mean()
    img = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8))
    img = np.asarray(img.resize((round(img.width * WALL_H / img.height), WALL_H), Image.LANCZOS)).astype(np.float32)
    for axis in (1, 0):
        img = np.moveaxis(img, axis, 0)
        n = img.shape[0] - WALL_BLEND
        t = np.linspace(0, 1, WALL_BLEND, endpoint=False)[:, None, None]
        out = img[:n].copy()
        out[:WALL_BLEND] = img[:WALL_BLEND] * t + img[n:] * (1 - t)
        img = np.moveaxis(out, 0, axis)
    tile = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8))
    tile.save(os.path.join(OUT, 'wall.webp'), quality=72, method=6)
    print(f'wall.webp {tile.size[0]}x{tile.size[1]}')


def llorona_floor() -> None:
    """The page's floor: the terrazzo in front of the desk, its light evened out across
    (not down — the near tiles stay brighter), and made seamless sideways: it repeats at
    the width where the tile grid best meets itself again, the overlap cross-faded."""
    rgb = np.asarray(load(LLORONA_SRC, FLOOR_SRC).crop(FLOOR_BOX)).astype(np.float32)
    lum = cv2.GaussianBlur(rgb.mean(axis=2), (0, 0), 120)
    rgb = rgb / lum[..., None] * lum.mean(axis=1, keepdims=True)[..., None]
    h, w = rgb.shape[:2]
    img = cv2.resize(np.clip(rgb, 0, 255), (round(w * FLOOR_H / h), FLOOR_H), interpolation=cv2.INTER_AREA)
    head = img[:, :FLOOR_BLEND]
    n = min(range(img.shape[1] // 2, img.shape[1] - FLOOR_BLEND),
            key=lambda n: float(np.mean((img[:, n:n + FLOOR_BLEND] - head) ** 2)))
    t = np.linspace(0, 1, FLOOR_BLEND, endpoint=False)[None, :, None]
    out = img[:, :n].copy()
    out[:, :FLOOR_BLEND] = head * t + img[:, n:n + FLOOR_BLEND] * (1 - t)
    tile = Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))
    tile.save(os.path.join(OUT, 'floor.webp'), quality=74, method=6)
    print(f'floor.webp {tile.size[0]}x{tile.size[1]}')


# the roll-top being pulled shut, from the side and face-on: raw -> published name
LLORONA_FILMS = {'IMG_2699.MOV': 'rolltop', 'IMG_2698.MOV': 'rolltop-front'}


def llorona_film() -> None:
    for raw, name in LLORONA_FILMS.items():
        raw = os.path.join(LLORONA_SRC, raw)
        encode(['-i', raw], name, 720, crf=30)
        cap = cv2.VideoCapture(raw)
        ok, frame = cap.read()
        poster = Image.fromarray(cv2.cvtColor(frame, cv2.COLOR_BGR2RGB))
        poster.thumbnail((720, 1280))
        poster.save(os.path.join(OUT, name + '.webp'), quality=78)


DRAGO_SRC = os.path.join(DATA, 'MY', '5. Drago', 'l_anno del drago di legno')

DRAGO_PHOTOS = {
    'IMG_0550 2.jpeg': 'wall-near',
    'Draghetto_OK copia.jpg': 'drawing',
    'moodboard.jpg': 'street',
}
# The same points on the brown cabinet (IMG_9829) and on the painted one (drago.jpeg), as
# fractions of each frame: shelf tips, finials, feet, hinges, handle, crest and door.
DRAGO_OLD = [(.184, .420), (.827, .420), (.149, .900), (.864, .900), (.315, .975), (.705, .975), (.335, .352),
             (.680, .352), (.503, .397), (.316, .425), (.697, .893), (.672, .527), (.681, .768), (.347, .612)]
DRAGO_NEW = [(.115, .178), (.897, .175), (.122, .900), (.890, .895), (.298, .980), (.712, .985), (.288, .066),
             (.717, .066), (.490, .150), (.272, .188), (.725, .890), (.695, .362), (.697, .715), (.320, .490)]
# where the published cut-out (its size, then SIFT: its x, y and scale) lies on drago.jpeg
DRAGO_CUT = ((1022, 1200), (303.5, 169.0), 2.0728)
# the turntable's plates: name -> centre and half-side on drago.jpeg (px)
DRAGO_PLATES = {
    'eye': (1935, 290, 215),
    'crest': (1300, 330, 320),
    'fang': (1770, 760, 270),
    'handle': (860, 1480, 270),
    'scales': (620, 2270, 300),
    'teeth': (1050, 2180, 270),
    'foot': (790, 2470, 200),
}
# the turning piece, and the door opening: raw -> published name
DRAGO_FILMS = {'IMG_0535.MOV': 'turn', 'IMG_0538.MOV': 'door'}


def drago_painted() -> Image.Image:
    """drago.jpeg with the roses out of its glass: the cut-out's retouch, run at the cut-out's
    own scale and laid back on the full-size photo only where it changed anything."""
    (w, h), (x, y), k = DRAGO_CUT
    photo = load(DRAGO_SRC, 'drago.jpeg')
    box = (x, y, x + w * k, y + h * k)
    small = photo.resize((w, h), Image.LANCZOS, box=box).convert('RGBA')
    done = drago_without_roses(small)
    changed = (np.asarray(done)[..., :3] != np.asarray(small)[..., :3]).any(2).astype(np.float32)
    x0, y0, x1, y1 = (round(v) for v in box)
    size = (x1 - x0, y1 - y0)
    over = np.asarray(done.convert('RGB').resize(size, Image.LANCZOS)).astype(np.float32)
    mask = cv2.GaussianBlur(cv2.resize(changed, size, interpolation=cv2.INTER_LINEAR), (0, 0), 3)[..., None]
    out = np.asarray(photo).astype(np.float32)
    out[y0:y1, x0:x1] = out[y0:y1, x0:x1] * (1 - mask) + over * mask
    return Image.fromarray(out.clip(0, 255).astype(np.uint8))


def drago_photos() -> None:
    for raw, name in DRAGO_PHOTOS.items():
        save_webp(load(DRAGO_SRC, raw), name)
    save_webp(drago_painted(), 'after')
    # The brown cabinet as it was, warped onto the painted one, for the page's wipe.
    old, new = load(DRAGO_SRC, 'IMG_9829.jpeg'), load(DRAGO_SRC, 'drago.jpeg')
    src = np.float32(DRAGO_OLD) * old.size
    dst = np.float32(DRAGO_NEW) * new.size
    hom, _ = cv2.findHomography(src, dst, 0)
    print('old cabinet off by', np.abs(cv2.perspectiveTransform(src[None], hom)[0] - dst).mean().round(1), 'px')
    warped = cv2.warpPerspective(np.asarray(old), hom, new.size, borderMode=cv2.BORDER_REPLICATE)
    save_webp(Image.fromarray(warped), 'before')
    for name, (x, y, r) in DRAGO_PLATES.items():
        save_webp(new.crop((x - r, y - r, x + r, y + r)).resize((640, 640), Image.LANCZOS), f'plate-{name}')


def drago_film() -> None:
    for raw, name in DRAGO_FILMS.items():
        raw = os.path.join(DRAGO_SRC, raw)
        # full screen height on the page: as sharp as the 1080 source allows
        encode(['-i', raw], name, 1080, crf=28)
        cap = cv2.VideoCapture(raw)
        ok, frame = cap.read()
        poster = Image.fromarray(cv2.cvtColor(frame, cv2.COLOR_BGR2RGB))
        poster.thumbnail((1080, 1080))
        poster.save(os.path.join(OUT, name + '.webp'), quality=78)


BECCO_SRC = os.path.join(DATA, 'MY', '7. Metto il becco', 'metto il becco nelle vostre credenze')
BECCO_PHOTOS = {'Img2.jpeg': 'whole', 'Img3.jpg': 'open', 'Img6.jpeg': 'top'}


def becco_photos() -> None:
    for raw, name in BECCO_PHOTOS.items():
        save_webp(load(BECCO_SRC, raw), name)


def becco_film() -> None:
    raw = os.path.join(BECCO_SRC, 'Vid.mov')
    encode(['-i', raw], 'drawers', 720, crf=30)
    cap = cv2.VideoCapture(raw)
    ok, frame = cap.read()
    poster = Image.fromarray(cv2.cvtColor(frame, cv2.COLOR_BGR2RGB))
    poster.thumbnail((720, 1280))
    poster.save(os.path.join(OUT, 'drawers.webp'), quality=78)


ATTACCHINI_SRC = os.path.join(DATA, 'MY', '2. Attacchini')
# name -> box on the photo (864x1109)
ATTACCHINI_CROPS = {
    'head-l': (268, 300, 548, 580),
    'head-m': (365, 298, 645, 578),
    'head-r': (501, 168, 841, 508),
    'flowers': (420, 553, 800, 933),
    'leaves': (274, 739, 614, 1079),
    'frieze': (316, 139, 765, 302),
}


def attacchini() -> None:
    photo = load(ATTACCHINI_SRC, 'gli attacchini.jpeg')
    save_webp(photo, 'whole')
    room = Image.open(os.path.join(ATTACCHINI_SRC, 'Attacchini_OK.png')).convert('RGBA')
    paper = Image.new('RGBA', room.size, 'white')
    paper.alpha_composite(room)
    save_webp(paper.convert('RGB'), 'room')
    for name, box in ATTACCHINI_CROPS.items():
        crop = photo.crop(box)
        crop = crop.resize((crop.width * 3, crop.height * 3), Image.LANCZOS)
        crop = crop.filter(ImageFilter.UnsharpMask(radius=2, percent=60, threshold=2))
        save_webp(crop, name, quality=82)


INVERNO_SRC = os.path.join(DATA, 'MY', '3. Si sta come d_inverno', '3. Si sta come d_inverno')
INVERNO_CUT = os.path.join(ROOT, 'public', 'assets', 'artifacts', 'si-sta-come.webp')
# The picture is square: 2048 = the scene's side, the unit of everything below.
SIDE = 2048
# Portrait: the drawn floor carried on below the picture, a lattice of slanted rows and
# brick joints (scene px). Rows are y = c + row*j + slope*x; joints every `tile` along a
# row, half a tile off on odd rows, leaning `lean` px per px down. The tile repeats every
# `period` along x (slope*period is an even number of rows, so the bricks line up), and
# every `rows` rows down. The collage's own lines where its bottom edge cuts them (x, slope;
# floor_lines finds them, as `anchors`) are bent into the lattice over `blend`; its joints
# cut there (x, lean: `joints`) run on down to the next row.
TALL = dict(slope=0.5, row=225, tile=562.5, period=4500, rows=10, lean=-0.5, stroke=6, blend=1000)
# Landscape: the whole floor redrawn, the collage's drawn lines and the photo's grout alike,
# as straight lines in the photo's perspective (tile_grid), on past the collage's right edge
# until the right skirting sinks under the page. The left wall's skirting is the artist's,
# from x 0 to the photo's left edge (PHOTO_LEFT): its top is the black wall's edge, its
# bottom her line (y = a*x + b, both fitted to the picture); it is carried on to the corner
# with her joints' spacing and lean (dx/dy). The right wall's skirting is the grid's top row
# (v 0..1), its joints all at one lean, like the one she drew. The floor's joints meet
# JOINT_CALM times further off than the photo's, seen from JOINT_PIVOT: they lean less and
# less steeply away from the photo. Where the photo's grid is fitted: left of PHOTO_RIGHT,
# above PHOTO_BOTTOM.
PHOTO_LEFT = 455
PHOTO_RIGHT = 1915
PHOTO_BOTTOM = 1975
SKIRT_LEFT_TOP = (-0.7869, 1629.94)
SKIRT_LEFT = (-0.8115, 1732.63)
SKIRT_LEFT_JOINTS = dict(first=466, step=122, lean=0.5)
SKIRT_RIGHT_LEAN = -0.2
JOINT_CALM = 2
JOINT_PIVOT = (1300, 1600)
WIDE_STROKE = 6


def rand(*key: int) -> float:
    """a fixed pseudo-random number in [0, 1) per key, so the tile repeats exactly"""
    h = 2166136261
    for k in key:
        h = ((h ^ (k & 0xffffffff)) * 16777619) & 0xffffffff
    h ^= h >> 13
    h = (h * 1274126177) & 0xffffffff
    return (h ^ (h >> 16)) / 2 ** 32


def floor_svg(f: dict, box: tuple, seam: bool) -> str:
    """the portrait floor drawn over `box` (x0, y0, x1, y1 in scene px): the bare lattice,
    or with the picture's lines bent into it (`seam`)"""
    x0, y0, x1, y1 = box
    s, row, tile, k = f['slope'], f['row'], f['tile'], f['rows']
    n_tiles = round(f['period'] / tile)
    # the lattice's phase: its rows as near the picture's as they come, in order
    c = np.mean([SIDE - s * x + row * i for i, (x, _) in enumerate(f['anchors'])])
    bent = {-i: a for i, a in enumerate(f['anchors'])} if seam else {}

    def ease(t):
        t = np.clip(t, 0, 1)
        return t * t * (3 - 2 * t)

    def y_of(j, x):
        lattice = c + row * j + s * x
        if j not in bent:
            return lattice
        xe, slope = bent[j]
        own = SIDE + slope * (x - xe)
        w = ease((own - SIDE) / f['blend'])
        return own + w * (lattice - own)

    out = []
    pad = tile * 2
    j_lo = int(np.floor((y0 - c - s * (x1 + pad)) / row)) - 2
    j_hi = int(np.ceil((y1 - c - s * (x0 - pad)) / row)) + 2

    def polyline(j, a, b):
        if bent.get(j) is None:
            xs = [a, b]
        else:
            xs = np.linspace(a, b, max(2, int((b - a) / 20) + 1))
        out.append('M' + ' L'.join(f'{x:.1f} {y_of(j, x):.1f}' for x in xs))

    # rows, broken here and there like the hand-drawn ones
    for j in range(j_lo, j_hi + 1):
        if j in bent:
            start = bent[j][0]  # a picture line starts where it leaves the picture
        else:
            start = x0 - pad
        i0, i1 = int(np.floor((x0 - pad) / tile)), int(np.ceil((x1 + pad) / tile))
        for i in range(i0, i1):
            a, b = max(i * tile, start), (i + 1) * tile
            if a >= b:
                continue
            key = (j % k, i % n_tiles)
            if rand(*key, 1) < 0.3:
                mid = i * tile + tile * (0.15 + 0.7 * rand(*key, 2))
                gap = tile * (0.05 + 0.09 * rand(*key, 3))
                for p, q in ((a, mid - gap / 2), (mid + gap / 2, b)):
                    if q > p:
                        polyline(j, p, q)
            else:
                polyline(j, a, b)
    # joints, from each row line to the next
    for j in range(j_lo, j_hi):
        for i in range(int(np.floor((x0 - pad) / tile)), int(np.ceil((x1 + pad) / tile))):
            key = (j % k, i % n_tiles)
            xt = tile * (i + 0.5 * (j % 2) + 0.12 * (rand(*key, 4) - 0.5))
            if j + 1 in bent and xt < bent[j + 1][0]:
                continue  # above the picture's line: inside the picture
            yt = y_of(j, xt)
            xb = xt + f['lean'] * row + tile * 0.05 * (rand(*key, 5) - 0.5)
            out.append(f'M{xt:.1f} {yt:.1f} L{xb:.1f} {y_of(j + 1, xb):.1f}')
    # the picture's joints that the bottom edge cut, on down to the row below
    if seam:
        for xe, lean in f['joints']:
            below = min((j for j in range(j_lo, j_hi) if y_of(j, xe) > SIDE),
                        key=lambda j: y_of(j, xe))
            t = 0.0
            while SIDE + t < y_of(below, xe + lean * t):
                t += 1
            out.append(f'M{xe:.1f} {SIDE} L{xe + lean * t:.1f} {SIDE + t:.1f}')
    return svg_of(box, out, f['stroke'])


def svg_of(box: tuple, paths: list, stroke: float) -> str:
    x0, y0, x1, y1 = box
    w, h = x1 - x0, y1 - y0
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x0:g} {y0:g} {w:g} {h:g}" '
            f'width="{w:g}" height="{h:g}"><path d="{" ".join(paths)}" fill="none" '
            f'stroke="#141414" stroke-width="{stroke}" stroke-linecap="round"/></svg>')


def tile_grid(scene: np.ndarray, table: np.ndarray):
    """The photo's tile grid, as the perspective map from grid (u along a row, in tiles; v
    across, in rows) to scene px. Its grout lines (Hough, off the table) give the rows' and
    the joints' vanishing points; sending the horizon through them to infinity makes both
    families parallel, where the row spacing and the staggered joint spacing are read off."""
    lum = scene.mean(2)
    grout = ((lum - ndimage.median_filter(lum, 21) < -12) & (lum > 60)).astype(np.uint8)
    grout[:1100] = 0
    grout[PHOTO_BOTTOM:] = 0
    grout[:, :462] = 0
    grout[:, PHOTO_RIGHT:] = 0
    segs = cv2.HoughLinesP(grout * 255, 1, np.pi / 720, 60, minLineLength=70, maxLineGap=6).reshape(-1, 4)
    off_table = cv2.dilate((table[..., 0] > 0.04).astype(np.uint8), np.ones((25, 25))) == 0
    segs = np.array([sg for sg in segs if off_table[(sg[1] + sg[3]) // 2, (sg[0] + sg[2]) // 2]], float)
    angle = np.degrees(np.arctan2(segs[:, 3] - segs[:, 1], segs[:, 2] - segs[:, 0])) % 180
    rows, joints = segs[(angle > 5) & (angle < 35)], segs[(angle > 50) & (angle < 130)]

    def vanish(lines):
        ls = np.array([np.cross([x1, y1, 1], [x2, y2, 1]) for x1, y1, x2, y2 in lines])
        ls /= np.linalg.norm(ls[:, :2], axis=1)[:, None]
        length = np.hypot(lines[:, 2] - lines[:, 0], lines[:, 3] - lines[:, 1])
        return np.linalg.svd(ls * length[:, None])[2][-1]

    vr, vj = vanish(rows), vanish(joints)
    horizon = np.cross(vr, vj)
    flat = np.array([[1, 0, 0], [0, 1, 0], horizon / horizon[2]])
    dr, dj = (flat @ vr)[:2], (flat @ vj)[:2]
    to_ab = np.linalg.inv(np.column_stack([dr / np.linalg.norm(dr), dj / np.linalg.norm(dj)]))

    def ab(lines):
        mid = np.column_stack([(lines[:, 0] + lines[:, 2]) / 2, (lines[:, 1] + lines[:, 3]) / 2, np.ones(len(lines))])
        q = mid @ flat.T
        return (q[:, :2] / q[:, 2:]) @ to_ab.T

    def best(vals, periods, shift=0):
        fits = [(abs(z), p, np.angle(z) / (2 * np.pi) * p) for p in periods
                for z in [np.exp(2j * np.pi * (vals - shift * p / 2) / p).mean()]]
        return max(fits)[1:]

    rb = ab(rows)[:, 1]
    pb, b0 = best(rb, np.linspace(np.ptp(rb) / 30, np.ptp(rb) / 3, 4000))
    b0 += round((rb.min() - b0) / pb) * pb
    ja = ab(joints)
    odd = np.floor((ja[:, 1] - b0) / pb).astype(int) % 2
    pa, a0 = best(ja[:, 0], np.linspace(pb * 1.2, pb * 8, 20000), odd)
    a0 += round((np.median(ja[:, 0] - odd * pa / 2) - a0) / pa) * pa
    # grid (u, v, 1) -> scene, homogeneous: back through the flattening
    e = np.column_stack([dr / np.linalg.norm(dr), dj / np.linalg.norm(dj)])
    lift = np.eye(3)
    lift[:2, :2] = e @ np.diag([pa, pb])
    lift[:2, 2] = e @ [a0, b0]
    grid = np.linalg.inv(flat) @ lift
    # then refined on every segment's ends at once: rows on whole v, joints on whole u
    # (half a tile off on odd rows) — the first fit reads its spacings mostly mid-floor
    ends = lambda lines: np.vstack([lines[:, :2], lines[:, 2:]])
    pr, pj = ends(rows), ends(joints)
    to_uv = lambda g, pts: (lambda q: q[:, :2] / q[:, 2:])(np.column_stack([pts, np.ones(len(pts))]) @ np.linalg.inv(g).T)
    vr0 = np.round(to_uv(grid, pr)[:, 1])
    mid = to_uv(grid, (joints[:, :2] + joints[:, 2:]) / 2)  # a joint's row, from its middle
    odd = np.floor(mid[:, 1]) % 2 / 2
    uj0 = np.tile(np.round(mid[:, 0] - odd) + odd, 2)

    def residual(g):
        g = np.append(g, 1).reshape(3, 3)
        return np.concatenate([to_uv(g, pr)[:, 1] - vr0, to_uv(g, pj)[:, 0] - uj0])

    norm = grid / grid[2, 2]
    grid = np.append(least_squares(residual, norm.ravel()[:8]).x, 1).reshape(3, 3)
    return grid





def inverno() -> None:
    picture = np.asarray(Image.open(os.path.join(INVERNO_SRC, 'Opera_senza_titolo.png')).convert('RGB'))
    # Where the cut-out sits on the picture (SIFT + RANSAC, a similarity): the page lays the
    # live piece exactly over the table, so its veins can draw in place.
    cut = Image.open(INVERNO_CUT).convert('RGBA')
    flat = Image.new('RGBA', cut.size, 'white')
    flat.alpha_composite(cut)
    sift = cv2.SIFT_create()
    k1, d1 = sift.detectAndCompute(cv2.cvtColor(np.asarray(flat.convert('RGB')), cv2.COLOR_RGB2GRAY), None)
    k2, d2 = sift.detectAndCompute(cv2.cvtColor(picture, cv2.COLOR_RGB2GRAY), None)
    good = [m for m, n in cv2.BFMatcher().knnMatch(d1, d2, k=2) if m.distance < 0.7 * n.distance]
    M, _ = cv2.estimateAffinePartial2D(np.float32([k1[m.queryIdx].pt for m in good]),
                                       np.float32([k2[m.trainIdx].pt for m in good]),
                                       ransacReprojThreshold=2)
    scale = np.hypot(M[0, 0], M[1, 0])
    print(f'piece: left {M[0, 2] / SIDE:.2%} top {M[1, 2] / SIDE:.2%} '
          f'width {cut.width * scale / SIDE:.2%} rotate {np.degrees(np.arctan2(M[1, 0], M[0, 0])):.2f}deg')
    # The photo of the table was pasted on as a cream square: everything but the table
    # (the cut-out's matte, laid onto the picture) goes grey, its cream lifted to white —
    # the photo's grout and the table's shadow stay, as soft greys.
    table = cv2.warpAffine(np.asarray(cut)[..., 3], M, (SIDE, SIDE)) / 255.0
    table = ndimage.grey_dilation(table, size=(5, 5))[..., None]
    a = picture.astype(np.float32)
    lum = (a @ np.float32([0.299, 0.587, 0.114]))[..., None] * (255 / 238)
    t = np.clip((lum - 226) / 22, 0, 1)
    grey = np.clip(lum + (255 - lum) * t * t * (3 - 2 * t), 0, 255)
    scene = a * table + grey * (1 - table)
    # The floor, redrawn: the collage's drawn lines and the photo's grout cleared (thin darks
    # only: the table's shadow stays), save the artist's left skirting; then its lines drawn
    # in, off the table — and on past the collage's edge in the SVG (its box is printed).
    # Tall: the seam (the collage's lines at its bottom edge bent into the lattice), then the
    # repeating tile.
    paths, box, crossings = floor_lines(tile_grid(scene, table))
    ys, xs = np.mgrid[0:SIDE, 0:SIDE]
    keep = (ys < 950) | ((xs < PHOTO_LEFT) & (ys < np.polyval(SKIRT_LEFT, xs) + WIDE_STROKE))
    bare = np.where(keep, grey[..., 0], ndimage.grey_closing(grey[..., 0], size=(21, 21)))[..., None]
    ink = np.zeros((SIDE * 4, SIDE * 4), np.uint8)
    for p in paths:
        x_a, y_a, x_b, y_b = (round(float(n) * 64) for n in re.findall(r'-?[\d.]+', p))
        cv2.line(ink, (x_a, y_a), (x_b, y_b), 255, WIDE_STROKE * 4, cv2.LINE_AA, shift=4)
    ink = cv2.resize(ink, (SIDE, SIDE), interpolation=cv2.INTER_AREA)[..., None] / 255.0 * (1 - table)
    floor = (a * table + bare * (1 - table)) * (1 - ink) + 20 * ink
    save_webp(Image.fromarray(floor.astype(np.uint8)), 'scene', long_side=SIDE, quality=86)
    save_webp(load(os.path.dirname(INVERNO_SRC), 'si sta come d_inverno sui tavoli le foglie.jpeg'), 'photo')
    tall = {**TALL, **crossings}
    parts = {
        'floor-wide': svg_of(box, paths, WIDE_STROKE),
        'seam-tall': floor_svg(tall, (0, SIDE, SIDE, SIDE + TALL['blend']), True),
        'floor-tall': floor_svg(tall, (0, 0, TALL['period'], TALL['row'] * TALL['rows']), False),
    }
    for name, svg in parts.items():
        with open(os.path.join(OUT, f'{name}.svg'), 'w') as fh:
            fh.write(svg)
        print(f'{name}.svg {len(svg) // 1024} KB')
    print(f'floor-wide box {box}')


def floor_lines(grid: np.ndarray) -> tuple:
    """The floor's lines, as 'M x y L x y' paths in scene px: the two skirtings and the corner
    between them, then rows v = 1.. from the left skirting on, and their staggered joints;
    the box right of the collage they run on in (to where the right skirting's top sinks
    under the bottom edge); and where they cross the bottom edge (TALL's anchors, joints)."""
    def at(u, v):
        q = grid @ [u, v, 1]
        return q[:2] / q[2]

    def meet(l, m):
        q = np.cross(l, m)
        return q[:2] / q[2]

    row = lambda v: np.cross(grid @ [0, v, 1], grid @ [1, v, 1])
    through = lambda p, d: np.cross([*p, 1], [p[0] + d[0], p[1] + d[1], 1])
    u_on = lambda p: (lambda q: q[0] / q[2])(np.linalg.solve(grid, [*p, 1]))
    seg = lambda p, q: f'M{p[0]:.1f} {p[1]:.1f} L{q[0]:.1f} {q[1]:.1f}'
    top_left = np.array([SKIRT_LEFT_TOP[0], -1, SKIRT_LEFT_TOP[1]])
    bot_left = np.array([SKIRT_LEFT[0], -1, SKIRT_LEFT[1]])
    above_left = lambda p: p[1] < np.polyval(SKIRT_LEFT, p[0])
    bottom = np.array([0, 1, -SIDE])
    end = meet(row(0), bottom)[0] + 4
    right = np.array([1, 0, -end])
    corner, corner_top = meet(bot_left, row(1)), meet(top_left, row(0))
    paths = [seg(corner, corner_top), seg(meet(bot_left, [1, 0, -PHOTO_LEFT]), corner),
             seg(corner_top, meet(row(0), right))]
    # the left skirting, carried on to the corner
    j = SKIRT_LEFT_JOINTS
    x = j['first']
    while x < corner[0] - j['step'] / 3:
        l = through((x, (np.polyval(SKIRT_LEFT_TOP, x) + np.polyval(SKIRT_LEFT, x)) / 2), (j['lean'], 1))
        paths.append(seg(meet(l, top_left), meet(l, bot_left)))
        x += j['step']
    # the right skirting's joints, one lean all along
    for u in range(int(np.floor(u_on(corner))), int(np.ceil(u_on(meet(row(1), right)))) + 1):
        m = at(u, 0.5)
        if m[0] > corner[0] + 20:
            l = through(m, (SKIRT_RIGHT_LEAN, 1))
            paths.append(seg(meet(l, row(0)), meet(l, row(1))))
    # the floor: rows, and joints meeting at the calmed vanishing point
    vj = grid[:2, 1] / grid[2, 1]
    calm = np.array([*(np.array(JOINT_PIVOT) + JOINT_CALM * (vj - JOINT_PIVOT)), 1])
    anchors, joints = [], []
    v = 1
    while (start := corner if v == 1 else meet(row(v), bot_left))[1] < SIDE:
        stop = meet(row(v), right)
        paths.append(seg(start, stop))
        cross = meet(row(v), bottom)
        if 0 < cross[0] < SIDE:
            anchors.append((round(cross[0]), round(float(-row(v)[0] / row(v)[1]), 3)))
        lo = u_on(meet(row(v + 1), bot_left)) - 1
        for u in range(int(np.floor(lo)), int(np.ceil(u_on(stop))) + 2):
            l = np.cross([*at(u + 0.5 * (v % 2), v + 0.5), 1], calm)
            p, q = meet(l, row(v)), meet(l, row(v + 1))
            if above_left(q) or p[0] > end:
                continue
            if above_left(p):
                p = meet(l, bot_left)
            paths.append(seg(p, q))
            if p[1] < SIDE < q[1] and 0 < (xe := p[0] + (q[0] - p[0]) * (SIDE - p[1]) / (q[1] - p[1])) < SIDE:
                joints.append((round(xe), round(float((q[0] - p[0]) / (q[1] - p[1])), 3)))
        v += 1
    box = (SIDE, int(np.floor(meet(row(0), [1, 0, -SIDE])[1])) - 4, int(np.ceil(end)), SIDE)
    return paths, box, dict(anchors=sorted(anchors), joints=sorted(joints))


def encode(inputs: list, name: str, width: int, fps: int | None = None, crf: int = 26) -> None:
    """H.264 baseline-friendly mp4: muted, yuv420p, moov atom up front so it starts
    streaming at once."""
    args = [ffmpeg(), '-y', '-loglevel', 'error', *inputs, '-an',
            '-vf', f'scale={width}:-2:flags=lanczos', '-c:v', 'libx264', '-preset', 'slow',
            '-crf', str(crf), '-pix_fmt', 'yuv420p', '-movflags', '+faststart']
    if fps:
        args += ['-r', str(fps)]
    out = os.path.join(OUT, name + '.mp4')
    subprocess.run([*args, out], check=True)
    print(f'{name}.mp4 {os.path.getsize(out) // 1024} KB')


if __name__ == '__main__':
    story = sys.argv[1] if len(sys.argv) > 1 else ''
    jobs = {
        'tigre': (photos, scene, teaser, demo),
        'llorona': (llorona_photos, llorona_wall, llorona_floor, llorona_film),
        'drago': (drago_photos, drago_film),
        'becco': (becco_photos, becco_film),
        'attacchini': (attacchini,),
        'si-sta-come': (inverno,),
    }
    if story not in jobs:
        sys.exit(f'usage: build-story-assets.py {"|".join(jobs)}')
    OUT = os.path.join(PUB, story)
    # emptied rather than removed: Windows refuses to recreate a folder it is still deleting
    os.makedirs(OUT, exist_ok=True)
    for old in os.listdir(OUT):
        os.remove(os.path.join(OUT, old))
    for job in jobs[story]:
        job()
    image_sizes.build()
