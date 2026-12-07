# Cuts a Higgsfield grid sheet (drawings on white, in a cols x rows grid) into single drawings.
#   python3 scripts/doodles/grid.py sheet.png --cols 4 --rows 2 --names a,b,c,d,e,f,g,h
#       -> public/doodles/tiles/<name>.{png,jpg}: each drawing trimmed to its ink, paper cleaned, re-inked
#   python3 scripts/doodles/grid.py sheet.png clip.mp4 --cols 4 --rows 2 --names ...
#       also cuts the same cells out of the sheet's video and loops each one like process.py
#       -> public/doodles/<name>.{mp4,jpg}
#   python3 scripts/doodles/grid.py crowd.png --sprites            (6 x 4 by default)
#       -> public/doodles/crowd-sprites.{png,json}: one evenly spaced sprite sheet, feet on the cell bottom
# Gutters are the rows/columns that are near-white across the whole sheet. Exits non-zero, saying where,
# if any expected gutter is missing (a drawing crosses it) or any cell has no drawing. Needs ffmpeg and Pillow.
import argparse, json, re, subprocess, sys, tempfile
from pathlib import Path
from PIL import Image, ImageFilter
import process  # sibling script: loop search, re-ink filter, ink colour
from process import INK, PAPER, PUB

NEAR_WHITE = 225    # darker than this counts as ink when looking for gutters
# A gutter line is at least 99.9% near-white once specks under 3 px are gone. Not 97%: a row through a band of thin
# line drawings is already more than 97% white, so 97% would merge whole rows of cells into one "gutter".
GUTTER_INK = 0.001
SLACK = 0.2         # a gutter must cover the even split point, give or take this much of a cell
MIN_INK = 0.002    # a cell with less ink than this has no drawing


def fail(msg):
    sys.exit(f'grid.py: {msg}')


def runs(flags):
    """(start, end) of each stretch of True."""
    out, start = [], None
    for i, f in enumerate(flags + [False]):
        if f and start is None:
            start = i
        elif not f and start is not None:
            out.append((start, i))
            start = None
    return out


def cuts(frac, n, axis):
    """The n-1 cut positions along one axis: the centre of the white gutter over each even split point."""
    size = len(frac)
    white = [f <= GUTTER_INK for f in frac]
    for a, b in runs([not w for w in white]):  # close: a few inked lines between white ones is a speck, not a drawing
        if a > 0 and b < size and b - a <= max(3, size // 400):
            white[a:b] = [True] * (b - a)
    gutters = [(a, b) for a, b in runs(white) if a > 0 and b < size and b - a >= max(8, size // 160)]
    cell, out = size / n, []
    for k in range(1, n):
        lo, hi = (k - SLACK) * cell, (k + SLACK) * cell
        near = [(abs((a + b) / 2 - k * cell), (a + b) // 2) for a, b in gutters if a < hi and b > lo]
        if not near:
            found = ', '.join(str((a + b) // 2) for a, b in gutters) or 'none'
            fail(f'no white gutter near {axis}={round(k * cell)} (between {"column" if axis == "x" else "row"} {k} and {k + 1}): '
                 f'a drawing crosses it, or the sheet is not {n} {"across" if axis == "x" else "down"}. Gutters found at {axis}={found}')
        out.append(min(near)[1])
    return [0] + out + [size]


def cells(sheet, cols, rows):
    """Cell rects (x0, y0, x1, y1), row by row, and the ink mask they were found on."""
    mask = sheet.convert('L').point(lambda v: 255 if v < NEAR_WHITE else 0)
    clean = mask.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(3)).convert('F')  # specks under 3 px gone
    w, h = mask.size
    col, row = clean.resize((w, 1), Image.BOX).load(), clean.resize((1, h), Image.BOX).load()  # 'F': exact means
    xs = cuts([col[x, 0] / 255 for x in range(w)], cols, 'x')
    ys = cuts([row[0, y] / 255 for y in range(h)], rows, 'y')
    rects = [(xs[c], ys[r], xs[c + 1], ys[r + 1]) for r in range(rows) for c in range(cols)]
    assert len(rects) == cols * rows
    for k, rect in enumerate(rects):
        ink = sum(mask.crop(rect).histogram()[255:]) / ((rect[2] - rect[0]) * (rect[3] - rect[1]))
        if ink < MIN_INK:
            fail(f'cell {k + 1} (row {k // cols + 1}, column {k % cols + 1}, {rect}) has no drawing: ink {ink:.2%}')
    return rects, mask


def trim(mask, rect, pad):
    """The cell shrunk to its ink, plus pad (kept inside the cell). Specks under 5 px don't count as ink."""
    x0, y0, x1, y1 = rect
    bx0, by0, bx1, by1 = mask.crop(rect).filter(ImageFilter.MinFilter(5)).getbbox() or mask.crop(rect).getbbox()
    pad += 2  # give back what the 5 px erosion took off the drawing's edge
    return max(x0, x0 + bx0 - pad), max(y0, y0 + by0 - pad), min(x1, x0 + bx1 + pad), min(y1, y0 + by1 + pad)


def reink(im):
    """process.REINK on a still: paper to pure white, black to INK."""
    g = im.convert('L').point(lambda v: 255 if v >= PAPER else v)
    return Image.merge('RGB', [g.point(lambda v, c=c: round(c + v * (255 - c) / 255)) for c in INK])


def clip_cells(clip, rects, still, names):
    """Crop each cell out of the video (rects scaled from still to video size), padded square, then loop it."""
    vw, vh = map(int, subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height',
                                      '-of', 'csv=p=0', str(clip)], check=True, capture_output=True, text=True).stdout.split(','))
    sx, sy = vw / still[0], vh / still[1]
    with tempfile.TemporaryDirectory() as tmp:
        for name, (x0, y0, x1, y1) in zip(names, rects):
            x, y = round(x0 * sx), round(y0 * sy)
            w, h = round(x1 * sx) - x, round(y1 * sy) - y
            side = max(w, h) + max(w, h) % 2
            cell = Path(tmp) / f'{name}.mp4'
            subprocess.run(['ffmpeg', '-nostdin', '-y', '-v', 'error', '-i', str(clip), '-an', '-vf',
                            f'crop={w}:{h}:{x}:{y},pad={side}:{side}:(ow-iw)/2:(oh-ih)/2:white',
                            '-c:v', 'libx264', '-crf', '10', '-pix_fmt', 'yuv420p', str(cell)], check=True)
            process.make_loop(cell, name)


def sprites(sheet, rects, mask, pad, cols, rows, names):
    """All cells on one sheet of equal cells: each drawing centred across, feet on the cell bottom (less pad)."""
    boxes = [trim(mask, r, 0) for r in rects]
    cw = max(b[2] - b[0] for b in boxes) + 2 * pad
    ch = max(b[3] - b[1] for b in boxes) + 2 * pad
    out = Image.new('RGB', (cw * cols, ch * rows), 'white')
    for k, b in enumerate(boxes):
        r, c = divmod(k, cols)
        w, h = b[2] - b[0], b[3] - b[1]
        out.paste(reink(sheet.crop(b)), (c * cw + (cw - w) // 2, r * ch + ch - pad - h))
    out.save(PUB / 'crowd-sprites.png', optimize=True)
    meta = {'src': '/doodles/crowd-sprites.png', 'cols': cols, 'rows': rows, 'count': len(boxes),
            'cellW': cw, 'cellH': ch, 'baseline': ch - pad, 'names': names or None}
    (PUB / 'crowd-sprites.json').write_text(json.dumps(meta, indent=2) + '\n')
    print(f'crowd-sprites  {cols}x{rows} cells of {cw}x{ch}  -> {PUB / "crowd-sprites.png"}')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('sheet', type=Path)
    ap.add_argument('clip', type=Path, nargs='?')
    ap.add_argument('--cols', type=int)
    ap.add_argument('--rows', type=int)
    ap.add_argument('--names', default='')
    ap.add_argument('--sprites', action='store_true', help='repack into public/doodles/crowd-sprites.{png,json} (6 x 4 by default)')
    a = ap.parse_args()
    cols, rows = a.cols or (6 if a.sprites else 4), a.rows or (4 if a.sprites else 2)
    names = [n for n in a.names.split(',') if n]
    if bad := [n for n in names if not re.fullmatch(r'[a-z0-9][a-z0-9-]*', n)]:
        fail(f'names must be lower-case letters, digits and dashes: {bad}')
    if names and len(names) != cols * rows or not a.sprites and not names:
        fail(f'--names needs {cols * rows} names for a {cols} x {rows} grid, got {len(names)}')
    if a.sprites and a.clip:
        fail('--sprites takes a still only')
    for f in (a.sheet, a.clip):
        if f and not f.exists():
            fail(f'no such file: {f}')

    sheet = Image.open(a.sheet).convert('RGB')
    rects, mask = cells(sheet, cols, rows)
    pad = round(max(sheet.size) / 100)
    print(f'{a.sheet.name}: {cols} x {rows} cells found')
    if a.sprites:
        PUB.mkdir(parents=True, exist_ok=True)
        return sprites(sheet, rects, mask, pad, cols, rows, names)
    (PUB / 'tiles').mkdir(parents=True, exist_ok=True)
    for name, rect in zip(names, rects):
        tile = reink(sheet.crop(trim(mask, rect, pad)))
        tile.save(PUB / 'tiles' / f'{name}.png', optimize=True)
        tile.save(PUB / 'tiles' / f'{name}.jpg', quality=82)
        print(f'{name:10} tile {tile.size[0]}x{tile.size[1]}')
    if a.clip:
        clip_cells(a.clip, rects, sheet.size, names)


if __name__ == '__main__':
    main()
