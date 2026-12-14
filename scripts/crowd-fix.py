# Repairs the footer crowd cutouts in public/crowd (run: /usr/local/bin/python3 scripts/crowd-fix.py). Needs Pillow + numpy.
#   holes:  see-through patches inside a figure (p02's hair, p33's tea stream and arm gaps) become paper white. The
#           figure's silhouette is its opaque mask closed by R px, so a hole that leaks to the edge through a thin gap
#           still counts as inside.
#   strays: opaque islands that don't join the figure (a neighbour's racket in p09, a speck in p10) are dropped.
#   p32:    the wau boy, redrawn whole (scripts/crowd/p32-source.jpg, Nano Banana 2 from the old cut) and cut from its
#           white ground by flood fill from the border, so whites enclosed by ink stay.
from collections import deque
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
CROWD = ROOT / 'public/crowd'
H = 300  # every cutout is 300 px tall


def flood_outside(free):
    """True where a pixel of `free` connects to the image border through `free` pixels (4-neighbour)."""
    h, w = free.shape
    seen = np.zeros_like(free, bool)
    q = deque((y, x) for y in range(h) for x in (0, w - 1) if free[y, x])
    q.extend((y, x) for x in range(w) for y in (0, h - 1) if free[y, x])
    for y, x in q: seen[y, x] = True
    while q:
        y, x = q.popleft()
        for ny, nx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
            if 0 <= ny < h and 0 <= nx < w and free[ny, nx] and not seen[ny, nx]:
                seen[ny, nx] = True
                q.append((ny, nx))
    return seen


def grow(mask, r, shrink=False):
    im = Image.fromarray((mask * 255).astype(np.uint8))
    im = im.filter(ImageFilter.MinFilter(2 * r + 1) if shrink else ImageFilter.MaxFilter(2 * r + 1))
    return np.array(im) > 127


def fill_holes(name, r=6):
    p = CROWD / f'{name}.webp'
    a = np.array(Image.open(p).convert('RGBA'))
    solid = a[..., 3] > 128
    # close: grow r, take what the border can't reach, shrink back -> the silhouette with its gaps sealed
    pad = np.pad(grow(solid, r), r + 1)
    inside = grow(~flood_outside(~pad), r, shrink=True)[r + 1:-r - 1, r + 1:-r - 1] | solid
    hole = inside & (a[..., 3] < 250)
    alpha = a[..., 3:4] / 255
    a[..., :3] = np.where(hole[..., None], (a[..., :3] * alpha + 255 * (1 - alpha)).astype(np.uint8), a[..., :3])
    a[..., 3] = np.where(hole, 255, a[..., 3])
    Image.fromarray(a).save(p, quality=90, method=6)
    return int(hole.sum())


def drop_strays(name, keep=0.015):
    p = CROWD / f'{name}.webp'
    a = np.array(Image.open(p).convert('RGBA'))
    solid = a[..., 3] > 16
    lab = np.zeros(solid.shape, int)
    sizes, n = [], 0
    for y, x in zip(*np.nonzero(solid)):
        if lab[y, x]: continue
        n += 1; lab[y, x] = n; q = deque([(y, x)]); c = 0
        while q:
            cy, cx = q.popleft(); c += 1
            for ny in (cy - 1, cy, cy + 1):
                for nx in (cx - 1, cx, cx + 1):
                    if 0 <= ny < solid.shape[0] and 0 <= nx < solid.shape[1] and solid[ny, nx] and not lab[ny, nx]:
                        lab[ny, nx] = n; q.append((ny, nx))
        sizes.append(c)
    big = max(sizes)
    gone = [i + 1 for i, c in enumerate(sizes) if c < big * keep]
    a[np.isin(lab, gone), 3] = 0
    Image.fromarray(a).save(p, quality=90, method=6)
    return len(gone)


def cut_p32():
    src = Image.open(ROOT / 'scripts/crowd/p32-source.jpg').convert('RGB')
    g = np.array(src.convert('L'))
    paper = g > 200
    bg = flood_outside(paper)
    # a soft edge: anti-aliased ink keeps its own darkness as alpha where it borders the ground
    alpha = np.where(bg, 0, 255).astype(np.uint8)
    edge = grow(bg, 1) & ~bg
    alpha[edge] = np.clip((255 - g[edge]) * 1.6, 0, 255).astype(np.uint8)
    rgba = np.dstack([np.array(src), alpha])
    rows, cols = np.nonzero(alpha > 16)
    rgba = rgba[rows.min():rows.max() + 1, cols.min():cols.max() + 1]
    im = Image.fromarray(rgba)
    im = im.resize((round(im.width * H / im.height), H), Image.LANCZOS)
    im.save(CROWD / 'p32.webp', quality=90, method=6)
    return im.size


if __name__ == '__main__':
    print('p32', cut_p32())
    for n in ('p02', 'p33'): print(n, 'filled', fill_holes(n))
    for n, k in (('p09', .08), ('p10', .015)): print(n, 'strays dropped', drop_strays(n, k))
