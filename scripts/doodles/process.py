# Cuts raw Higgsfield clips into seamless page loops: scripts/doodles/raw/<name>.mp4 -> public/doodles/<name>.{mp4,jpg}
#   python3 scripts/doodles/process.py            every raw clip
#   python3 scripts/doodles/process.py roti beca  just these
# Per clip: grey frames -> (logo scrub where listed) -> best loop: the pair of frames (i near the start, j near the end)
# that look most alike, cut to [i, j) and cross-fade the last XF frames into the first so the seam can't be seen ->
# paper cleaned to pure white, black re-inked to the page ink, 360 px, no audio. Needs ffmpeg and Pillow.
import subprocess, sys, tempfile
from pathlib import Path
from PIL import Image, ImageChops, ImageStat

ROOT = Path(__file__).resolve().parents[2]
RAW, PUB = ROOT / 'scripts/doodles/raw', ROOT / 'public/doodles'
FPS, SIZE, XF, MIN_LEN = 24, 480, 4, 48  # native 24 fps (drawn on twos); loops at least 2 s
INK = (0x2a, 0x1c, 0x12)
PAPER = 212  # grey at or above this is paper: pure white
# ffmpeg filter that cleans the paper and re-inks black to INK (grid.py and door.py import it too)
REINK = ','.join(['format=gray', f"lut=y='if(gte(val,{PAPER}),255,val)'", 'format=rgb24',
                  "lutrgb=r='{0}+val*{3}/255':g='{1}+val*{4}/255':b='{2}+val*{5}/255'".format(*INK, *(255 - c for c in INK))])
# boxes (at SIZE px) where a printed logo rides on a flat grey surface: the tablet's Apple mark
SCRUB = {'tablet': (225, 150, 405, 330)}


def frames_of(clip, out):
    subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-i', str(clip), '-vf',
                    f'crop=min(iw\\,ih):min(iw\\,ih),scale={SIZE}:{SIZE}:flags=lanczos,format=gray', f'{out}/%03d.png'], check=True)
    return [Image.open(p).convert('L') for p in sorted(Path(out).glob('*.png'))]


def scrub(im, box):
    """Fill small dark blobs that sit wholly inside a flat grey surface (a logo), leaving lines that touch edges."""
    x0, y0, x1, y1 = box
    px = im.load()
    seen = set()
    for y in range(y0, y1):
        for x in range(x0, x1):
            if (x, y) in seen or px[x, y] >= 100:
                continue
            blob, stack = [], [(x, y)]
            seen.add((x, y))
            while stack:
                cx, cy = stack.pop()
                blob.append((cx, cy))
                for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                    if x0 <= nx < x1 and y0 <= ny < y1 and (nx, ny) not in seen and px[nx, ny] < 100:
                        seen.add((nx, ny))
                        stack.append((nx, ny))
            xs, ys = [p[0] for p in blob], [p[1] for p in blob]
            bx0, by0, bx1, by1 = min(xs) - 3, min(ys) - 3, max(xs) + 3, max(ys) + 3
            if not (25 <= len(blob) <= 300 and bx1 - bx0 <= 30 and by1 - by0 <= 30):
                continue
            ring = [px[u, v] for u in range(bx0, bx1 + 1) for v in (by0, by1)] + \
                   [px[u, v] for v in range(by0, by1 + 1) for u in (bx0, bx1)]
            grey = [r for r in ring if 120 <= r <= 235]
            if len(grey) < 0.85 * len(ring):
                continue  # not surrounded by the flat fill: a real line, keep it
            fill = sorted(grey)[len(grey) // 2]
            for u in range(bx0 + 1, bx1):
                for v in range(by0 + 1, by1):
                    if px[u, v] < fill - 12:
                        px[u, v] = fill
    return im


def best_loop(fr):
    thumbs = [f.resize((64, 64), Image.BILINEAR) for f in fr]
    diff = lambda a, b: ImageStat.Stat(ImageChops.difference(thumbs[a], thumbs[b])).mean[0]
    n = len(fr)
    return min(((diff(i, j), i, j) for i in range(0, 31) for j in range(i + MIN_LEN, n - XF + 1)), key=lambda t: t[0])


def loop_frames(fr, i, j):
    out = fr[i + XF:j]
    for k in range(XF):  # tail of the clip melts into its own head; ends on frame i+XF-1, next pass starts at i+XF
        out.append(Image.blend(fr[j + k], fr[i + k], (k + 1) / XF))
    return out


def encode(name, frames, tmp):
    for k, f in enumerate(frames):
        f.save(f'{tmp}/o{k:03d}.png')
    vf = ','.join([f'scale=360:360:flags=lanczos', REINK])
    base = ['ffmpeg', '-nostdin', '-y', '-v', 'error', '-framerate', str(FPS), '-i', f'{tmp}/o%03d.png', '-vf', vf, '-an']
    # h264 only: at this size VP9 came out 3x bigger, and every browser plays h264
    subprocess.run(base + ['-c:v', 'libx264', '-crf', '24', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
                           str(PUB / f'{name}.mp4')], check=True)
    subprocess.run(['ffmpeg', '-nostdin', '-y', '-v', 'error', '-i', str(PUB / f'{name}.mp4'), '-frames:v', '1',
                    '-q:v', '4', str(PUB / f'{name}.jpg')], check=True)


def main(names):
    PUB.mkdir(parents=True, exist_ok=True)
    clips = [RAW / f'{n}.mp4' for n in names] if names else sorted(RAW.glob('*.mp4'))
    for clip in clips:
        if not clip.exists():
            sys.exit(f'no raw clip: {clip}')
        make_loop(clip, clip.stem)


def make_loop(clip, name):
    """One clip -> public/doodles/<name>.{mp4,jpg} (grid.py calls this for each cell of a sheet clip)."""
    with tempfile.TemporaryDirectory() as tmp:
        fr = frames_of(clip, tmp)
        if name in SCRUB:
            fr = [scrub(f, SCRUB[name]) for f in fr]
        d, i, j = best_loop(fr)
        out = loop_frames(fr, i, j)
        assert len(out) == j - i and len(out) >= MIN_LEN
        encode(name, out, tmp)
        print(f'{name:10} frames {i}-{j} ({(j - i) / FPS:.2f}s)  seam diff {d:.1f}')


if __name__ == '__main__':
    main(sys.argv[1:])
