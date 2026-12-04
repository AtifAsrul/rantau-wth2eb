"""Step 1: perspective-correct the paper, flatten lighting, threshold red ink to black on white.

usage: .venv/bin/python clean.py IMAGE [IMAGE...]   -> build/<stem>-clean.png
"""
import sys
from pathlib import Path

import cv2
import numpy as np

OUT = Path(__file__).parent / "build"


def paper_edges(img):
    """Longest near-horizontal and near-vertical paper edges as (x1, y1, x2, y2), each or None.

    No photo shows all four corners (the sheet runs off the frame), so a full homography is not
    possible; the visible edges give rotation and shear, and per-row baseline fits in segment.py
    take out what is left.
    """
    g = cv2.GaussianBlur(cv2.cvtColor(img, cv2.COLOR_BGR2GRAY), (5, 5), 0)
    lines = cv2.HoughLinesP(cv2.Canny(g, 30, 90), 1, np.pi / 720, 200, minLineLength=500, maxLineGap=30)
    lines = [] if lines is None else lines.reshape(-1, 4)
    pick = lambda ok: max((l for l in lines if ok(l)), key=lambda l: np.hypot(l[2] - l[0], l[3] - l[1]), default=None)
    ang = lambda l: np.degrees(np.arctan2(l[3] - l[1], l[2] - l[0])) % 180
    h = pick(lambda l: min(ang(l), 180 - ang(l)) < 10)
    v = pick(lambda l: abs(ang(l) - 90) < 10)
    return h, v


def warp(img, h, v):
    """Affine that makes the top edge horizontal and the left edge vertical; paper outside the edges goes white."""
    rows, cols = img.shape[:2]
    m = np.eye(3)
    if h is not None:
        a = np.arctan2(h[3] - h[1], h[2] - h[0])
        m = np.array([[np.cos(a), np.sin(a), 0], [-np.sin(a), np.cos(a), 0], [0, 0, 1]]) @ m
    if v is not None:
        p = m @ np.array([[v[0], v[2]], [v[1], v[3]], [1, 1]])
        shear = -(p[0, 1] - p[0, 0]) / (p[1, 1] - p[1, 0])
        m = np.array([[1, shear, 0], [0, 1, 0], [0, 0, 1]]) @ m
    out = cv2.warpAffine(img, m[:2], (cols, rows), borderValue=(255, 255, 255))
    if h is not None:
        top = int((m @ [h[0], h[1], 1])[1]) + 15
        out[: max(top, 0)] = 255
    if v is not None:
        left = int((m @ [v[0], v[1], 1])[0]) + 15
        out[:, : max(left, 0)] = 255
    return out


def flatten(img):
    """Divide each channel by its blurred, ink-free background: removes shadow and the blue cast."""
    out = np.empty(img.shape, np.float32)
    for c in range(3):
        ch = img[..., c]
        bg = cv2.morphologyEx(ch, cv2.MORPH_CLOSE, np.ones((15, 15), np.uint8))  # paint over pen strokes
        bg = cv2.GaussianBlur(bg, (0, 0), 25).astype(np.float32)
        out[..., c] = np.clip(ch.astype(np.float32) / np.maximum(bg, 1) * 255, 0, 255)
    return out


SCALE = 2  # threshold on a 2x bicubic upsample: small counters (a, e, b) stay open


def ink_mask(flat):
    """Hysteresis on redness (R - G): strong pen marks seed, faint light-pressure strokes grow from them."""
    red = flat[..., 2] - flat[..., 1]
    red = cv2.resize(red, None, fx=SCALE, fy=SCALE, interpolation=cv2.INTER_CUBIC)
    red = cv2.GaussianBlur(red, (0, 0), 1.0)
    # grey keyboard, blue cable and shadows have R ~= G after flattening, so they never pass
    level = np.median(red[red > 18])  # typical pen redness on this photo
    lo = max(9, 0.45 * level)  # about half the line's ink: the line's edge, not its halo
    n, lab, st, _ = cv2.connectedComponentsWithStats((red > lo).astype(np.uint8), 8)
    seeded = np.zeros(n, bool)
    seeded[np.unique(lab[red > 18])] = True
    seeded[0] = False
    seeded &= st[:, cv2.CC_STAT_AREA] >= 20 * SCALE * SCALE  # specks
    print(f"  pen level {level:.0f}, edge threshold {lo:.0f}")
    return np.where(seeded[lab], 0, 255).astype(np.uint8), red  # black ink on white, raw redness


def clean(path):
    img = cv2.imread(str(path))
    h, v = paper_edges(img)
    img = warp(img, h, v)
    out, red = ink_mask(flatten(img))
    OUT.mkdir(exist_ok=True)
    np.save(OUT / f"{Path(path).stem}-red.npy", red.astype(np.float16))  # build.py measures pen width on it
    dst = OUT / f"{Path(path).stem}-clean.png"
    cv2.imwrite(str(dst), out)
    print(dst, "top edge", None if h is None else h.tolist(), "left edge", None if v is None else v.tolist())
    return dst


if __name__ == "__main__":
    for p in sys.argv[1:]:
        clean(p)
