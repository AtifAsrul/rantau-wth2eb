"""Step 2: connected components -> glyphs (dots merged into stems) -> rows -> labels, plus a contact sheet.

usage: .venv/bin/python segment.py CLEAN_PNG [CLEAN_PNG...]
writes build/<stem>-glyphs.npz (one cropped mask per glyph + row/label/baseline info)
and docs/design/handwriting/<stem>-contact.png
"""
import json
import sys
from pathlib import Path

import cv2
import numpy as np

HERE = Path(__file__).parent
DOCS = HERE.parent.parent / "docs/design/handwriting"

LOWER = list("abcdefghijklmnopqrstuvwxyz")
UPPER = list("ABCDEFGHIJKLMNOPQRSTUVWXYZ")
# what the punctuation rows actually contain: each has a second colon after "&" (kept as an
# alternate), and row 1's ";" and first ":" are the scribbled-out cluster.
PUNCT = [".", ",", "!", "?", "'", "“", "”", "—", "–", ";", ":", "&", ":", "@", "£", "(", ")"]
# row 1's colon after "&" lost its top dot and its "(" broke in two (faint pen): placeholders, never used
PUNCT1 = [p if i not in (12, 15, 16) else "skip" for i, p in enumerate(PUNCT) if i not in (9, 10)]

# Per sheet: labels per row (None = ignore the row) and boxes to blank before segmenting.
LOWER_NO_X = [c for c in LOWER if c != "x"]  # the writer skipped x in the third lowercase row
SHEETS = {
    "alphabet": {"rows": [LOWER, UPPER, LOWER, UPPER, LOWER_NO_X, UPPER], "group": 0},
    "digits-punctuation": {
        # top row is the alphabet sheet's last row peeking in; trailing "10" on digit rows is dropped
        "rows": [None, list("0123456789"), list("0123456789"), PUNCT1, PUNCT, PUNCT],
        # punctuation rows slope and are mostly small marks, so chaining can't find them:
        # hand-measured centre lines, (y at x=0, y at x=2000) in photo pixels
        "guides": [(40, 40), (328, 405), (465, 485), (598, 685), (810, 860), (962, 1042)],
        # faint light-pressure digits break into pieces: group ink within this many px (at clean scale)
        "group": 9,
    },
}


def sheet_for(stem):
    return SHEETS["alphabet" if stem.startswith("alphabet") else stem]


def components(ink, group=0):
    grp = cv2.dilate(ink, np.ones((group, group), np.uint8)) if group else ink
    n, lab, st, _ = cv2.connectedComponentsWithStats(grp, 8)
    lab = lab * ink  # labels from the grouped mask, pixels from the real ink
    return [
        {"x0": x, "y0": y, "x1": x + w, "y1": y + h, "ids": [i], "area": a}
        for i, (x, y, w, h, a) in enumerate(st)
        if i
    ], lab


def merge(a, b):
    return {
        "x0": min(a["x0"], b["x0"]), "y0": min(a["y0"], b["y0"]),
        "x1": max(a["x1"], b["x1"]), "y1": max(a["y1"], b["y1"]),
        "ids": a["ids"] + b["ids"], "area": a["area"] + b["area"],
    }


def xoverlap(a, b):
    return min(a["x1"], b["x1"]) - max(a["x0"], b["x0"])


def ygap(a, b):
    return max(a["y0"], b["y0"]) - min(a["y1"], b["y1"])


def merge_pass(cs, gap):
    """Repeatedly merge the closest pair for which gap(a, b) is not None (closest first, so a dot
    joins its own stem before it can bridge to a neighbouring row)."""
    while True:
        best = None
        for i in range(len(cs)):
            for j in range(i + 1, len(cs)):
                g = gap(cs[i], cs[j])
                if g is not None and (best is None or g < best[0]):
                    best = (g, i, j)
        if best is None:
            return cs
        _, i, j = best
        cs[i] = merge(cs[i], cs[j])
        del cs[j]


def h(c):
    return c["y1"] - c["y0"]


def w(c):
    return c["x1"] - c["x0"]


def build_rows(cs, hm):
    """Chain components left to right into rows that may slope (handwriting drifts)."""
    big = sorted([c for c in cs if h(c) > 0.45 * hm or w(c) > 0.9 * hm], key=lambda c: c["x0"])
    rows = []
    for c in big:
        cy = (c["y0"] + c["y1"]) / 2
        best, bd = None, 0.75 * hm
        for r in rows:
            pts = r[-5:]
            xs = [(p["x0"] + p["x1"]) / 2 for p in pts]
            ys = [(p["y0"] + p["y1"]) / 2 for p in pts]
            px = (c["x0"] + c["x1"]) / 2
            if px - xs[-1] > 12 * hm:
                continue
            pred = np.median(ys)
            if abs(pred - cy) < bd:
                best, bd = r, abs(pred - cy)
        if best is None:
            rows.append([c])
        else:
            best.append(c)
    # fragments of one row (broken where a descender pulled the centre line): join when side by side
    joined = True
    while joined:
        joined = False
        for a in rows:
            for b in rows:
                if a is b:
                    continue
                ya = np.median([(p["y0"] + p["y1"]) / 2 for p in a[-5:]])
                yb = np.median([(p["y0"] + p["y1"]) / 2 for p in b[:5]])
                if a[-1]["x0"] < b[0]["x0"] and abs(ya - yb) < 0.9 * hm and b[0]["x0"] - a[-1]["x1"] < 6 * hm:
                    a.extend(b)
                    rows.remove(b)
                    joined = True
                    break
            if joined:
                break
    rows = [r for r in rows if len(r) >= 3]
    rows.sort(key=lambda r: np.median([(p["y0"] + p["y1"]) / 2 for p in r]))
    # small marks (quotes, periods, commas, colons) join the row whose centre line is nearest
    used = {id(c) for r in rows for c in r}
    for c in cs:
        if id(c) in used:
            continue
        cx, cy = (c["x0"] + c["x1"]) / 2, (c["y0"] + c["y1"]) / 2

        def dist(r):
            xs = [(p["x0"] + p["x1"]) / 2 for p in r]
            ys = [(p["y0"] + p["y1"]) / 2 for p in r]
            return abs(np.polyval(np.polyfit(xs, ys, 1), cx) - cy)

        min(rows, key=dist).append(c)
    return [sorted(r, key=lambda c: c["x0"]) for r in rows]


def split_widest(row, lab, need):
    """Touching letters: cut the widest blobs at their thinnest column until the row has `need` items."""
    while len(row) < need:
        i = max(range(len(row)), key=lambda k: w(row[k]) / max(h(row[k]), 1))
        c = row[i]
        m = np.isin(lab[c["y0"]:c["y1"], c["x0"]:c["x1"]], c["ids"])
        prof = m.sum(0).astype(float)
        lo, hi = int(len(prof) * 0.3), int(len(prof) * 0.7)
        cut = lo + int(np.argmin(prof[lo:hi]))
        a = dict(c, x1=c["x0"] + cut, cut=(c["x0"], c["x0"] + cut))
        b = dict(c, x0=c["x0"] + cut, cut=(c["x0"] + cut, c["x1"]))
        for part in (a, b):  # shrink to the ink actually inside the cut
            sub = np.isin(lab[part["y0"]:part["y1"], part["x0"]:part["x1"]], part["ids"])
            ys = np.where(sub.any(1))[0]
            part["y1"] = part["y0"] + ys[-1] + 1
            part["y0"] = part["y0"] + ys[0]
        row[i:i + 1] = [a, b]
    return row


def scribble_boxes(cs, lab, hm):
    """Crossed-out clusters: ink that is much denser than a pen line over its box."""
    out = []
    for c in cs:
        if h(c) > 1.5 * hm and w(c) > 3 * hm and c["area"] / (w(c) * h(c)) > 0.5:
            out.append(c)
    return out


def segment(path):
    path = Path(path)
    stem = path.stem.replace("-clean", "")
    spec = sheet_for(stem)
    ink = (cv2.imread(str(path), 0) < 128).astype(np.uint8)
    cs, lab = components(ink, spec["group"])
    hm = float(np.median([h(c) for c in cs if c["area"] > 240]))

    # 1. pieces of one glyph sit on top of each other: E/F/t crossbars, i/j/!/? dots, colons
    def stacked(a, b):
        """a dot over/under a narrow stem (i j ! ? ; :), or two big strokes touching (E F t k x)."""
        dot = lambda c: max(h(c), w(c)) < 0.55 * hm
        stem = lambda c: w(c) < 1.6 * hm
        g = ygap(a, b)
        if xoverlap(a, b) <= 0.5 * min(w(a), w(b)):
            return None
        if (dot(a) and stem(b)) or (dot(b) and stem(a)):
            return g if g < 1.7 * hm else None
        if not dot(a) and not dot(b) and g < 0.15 * hm:
            return g
        return None

    cs = merge_pass(cs, stacked)

    # 2. pairs of small ticks side by side (“ ” "), and dashes broken along their length
    def ticks(a, b):
        gap = max(a["x0"], b["x0"]) - min(a["x1"], b["x1"])
        if -ygap(a, b) < 0 or gap < -0.3 * hm:
            return None
        tick = lambda c: h(c) < 0.9 * hm and w(c) < 0.6 * hm and h(c) > 0.25 * hm
        flat = lambda c: w(c) > 2 * h(c)
        if (tick(a) and tick(b) and gap < 0.45 * hm) or (flat(a) and flat(b) and gap < 0.6 * hm):
            return gap
        return None

    cs = merge_pass(cs, ticks)
    scrib = scribble_boxes(cs, lab, hm) if stem == "digits-punctuation" else []
    # pieces of the scribble that the density test missed: anything overlapping its band
    if scrib:
        pad = 0.6 * hm
        x0 = min(s["x0"] for s in scrib) - pad
        x1 = max(s["x1"] for s in scrib) + pad
        y0 = min(s["y0"] for s in scrib) - pad
        y1 = max(s["y1"] for s in scrib) + pad
        cs = [c for c in cs if not (c["x0"] >= x0 and c["x1"] <= x1 and c["y0"] >= y0 and c["y1"] <= y1)]

    if "guides" in spec:
        from clean import SCALE
        lines = [(a * SCALE, (b - a) / 2000) for a, b in spec["guides"]]
        rows = [[] for _ in lines]
        for c in cs:
            cx, cy = (c["x0"] + c["x1"]) / 2, (c["y0"] + c["y1"]) / 2
            rows[min(range(len(lines)), key=lambda k: abs(lines[k][0] + lines[k][1] * cx - cy))].append(c)
        rows = [sorted(r, key=lambda c: c["x0"]) for r in rows]
    else:
        rows = build_rows(cs, hm)
    labels = spec["rows"]
    report = []
    if len(rows) != len(labels):
        print(f"!! {stem}: found {len(rows)} rows, expected {len(labels)}:",
              [len(r) for r in rows], [round(np.median([c['y0'] for c in r])) for r in rows])
    glyphs = []
    for ri, (row, names) in enumerate(zip(rows, labels)):
        if names is None:
            continue
        if len(row) < len(names):
            row = split_widest(row, lab, len(names))
        report.append((ri, len(row), len(names)))
        if len(row) != len(names):
            print(f"!! {stem} row {ri}: {len(row)} items for {len(names)} labels")
        for k, (c, name) in enumerate(zip(row, names)):
            if name == "skip":
                continue
            m = np.isin(lab[c["y0"]:c["y1"], c["x0"]:c["x1"]], c["ids"])
            glyphs.append({"name": name, "row": ri, "col": k, "box": [int(c[v]) for v in ("x0", "y0", "x1", "y1")],
                           "mask": m})
    print(stem, "rows (index, items, labels):", report, "median comp height", hm)
    return stem, glyphs, ink.shape


def contact_sheet(stem, glyphs, shape):
    """Every glyph boxed and labelled on the cleaned page."""
    page = np.full(shape + (3,), 255, np.uint8)
    for g in glyphs:
        x0, y0, x1, y1 = g["box"]
        page[y0:y1, x0:x1][g["mask"]] = (40, 40, 40)
    ys = [g["box"][1] for g in glyphs] + [g["box"][3] for g in glyphs]
    top, bot = max(min(ys) - 60, 0), min(max(ys) + 30, shape[0])
    page = page[top:bot].copy()
    colors = [(30, 90, 200), (40, 150, 60), (180, 60, 160), (0, 130, 170), (160, 100, 20), (90, 60, 200)]
    for g in glyphs:
        x0, y0, x1, y1 = g["box"]
        col = colors[g["row"] % len(colors)]
        cv2.rectangle(page, (x0 - 2, y0 - 2 - top), (x1 + 2, y1 + 2 - top), col, 1)
        label = g["name"].replace("“", "``").replace("”", "''").replace("—", "em").replace("–", "en").replace("£", "GBP")
        cv2.putText(page, label, (x0, y0 - 6 - top), cv2.FONT_HERSHEY_SIMPLEX, 0.5, col, 1, cv2.LINE_AA)
    out = DOCS / f"{stem}-contact.png"
    cv2.imwrite(str(out), page)
    return out


def save(stem, glyphs):
    out = HERE / "build" / f"{stem}-glyphs.npz"
    meta = [{k: v for k, v in g.items() if k != "mask"} for g in glyphs]
    np.savez_compressed(out, meta=json.dumps(meta), **{f"m{i}": g["mask"] for i, g in enumerate(glyphs)})
    return out


if __name__ == "__main__":
    for p in sys.argv[1:]:
        stem, glyphs, shape = segment(p)
        print(save(stem, glyphs), contact_sheet(stem, glyphs, shape))
