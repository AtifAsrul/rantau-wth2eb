"""Steps 3-6: normalise glyphs, pick defaults, potrace, build Rantau Hand.

usage: .venv/bin/python build.py ALPHABET_GLYPHS.npz DIGITS_GLYPHS.npz
writes public/fonts/rantau-hand.woff2 (+ build/rantau-hand.ttf) and docs/design/stroke.md
"""
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

import cv2
import numpy as np
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.reverseContourPen import ReverseContourPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from skimage.morphology import skeletonize

HERE = Path(__file__).parent
ROOT = HERE.parent.parent
BUILD = HERE / "build"
POTRACE = "/opt/homebrew/bin/potrace"

UPM, CAP = 1000, 700
RS = 0.3  # raster px per font unit while normalising/tracing

LOWER, UPPER, DIGITS = "abcdefghijklmnopqrstuvwxyz", "ABCDEFGHIJKLMNOPQRSTUVWXYZ", "0123456789"
X_SET = set("acemnorsuvwxz")  # lowercase whose box height is the x-height
DESC_LOWER = set("fgjpqy")  # keep their own vertical position against the row baseline
PUNCT_ON_BASE = set(".!?:&@£")
HOLES = dict(a=1, b=1, d=1, e=1, g=1, o=1, p=1, q=1, A=1, B=2, D=1, O=1, P=1, Q=1, R=1,
             **{"0": 1, "6": 1, "8": 2, "9": 1, "@": 2})
# OCR can't tell these case pairs apart from a single glyph, so either case counts as read
SAME_SHAPE = set("cosuvwxzCOSUVWXZ")

NAMES = {
    ".": "period", ",": "comma", "!": "exclam", "?": "question", "'": "quoteright",
    "“": "quotedblleft", "”": "quotedblright", "—": "emdash", "–": "endash", ";": "semicolon",
    ":": "colon", "&": "ampersand", "@": "at", "£": "sterling", "(": "parenleft", ")": "parenright",
    **{d: n for d, n in zip(DIGITS, "zero one two three four five six seven eight nine".split())},
}
UNI = {"period": 0x2E, "comma": 0x2C, "exclam": 0x21, "question": 0x3F, "quoteright": 0x2019,
       "quoteleft": 0x2018, "quotesingle": 0x27, "quotedbl": 0x22, "quotedblleft": 0x201C,
       "quotedblright": 0x201D, "emdash": 0x2014, "endash": 0x2013, "hyphen": 0x2D,
       "semicolon": 0x3B, "colon": 0x3A, "ampersand": 0x26, "at": 0x40, "sterling": 0xA3,
       "parenleft": 0x28, "parenright": 0x29, "space": 0x20, "nbspace": 0xA0}


# Reviewed by eye on docs/design/handwriting/rantau-hand-variants.png. The automatic score (closed
# counters, no blots, single-glyph OCR) is a first pass; these say which written row wins (default)
# and which variants are unreadable (never used, not even as alternates).
# Rows: lowercase 0/2/4, capitals 1/3/5, digits 1/2, punctuation 3/4/5.
PREFER = {"u": 2, "d": 4, "k": 0, "o": 0, "q": 2, "2": 1, "5": 1, "6": 1, "A": 5, "D": 3, "O": 5}
REJECT = {
    "a": [2], "b": [0], "d": [0], "e": [0, 2], "g": [0, 2], "h": [4], "i": [4], "j": [0], "k": [4], "n": [0],
    "o": [2, 4], "p": [0], "q": [0], "r": [4], "s": [2, 4], "t": [2], "u": [0, 4], "v": [4], "x": [0],
    "y": [0],
    "A": [1], "D": [1], "M": [1], "O": [1, 3], "S": [3], "2": [2],
}


def gname(ch):
    return ch if ch.isalpha() and ch.isascii() else NAMES[ch]


def load(npz):
    z = np.load(npz)
    meta = json.loads(str(z["meta"]))
    for i, g in enumerate(meta):
        g["mask"] = z[f"m{i}"]
    return meta


# ---------------------------------------------------------------- step 3: measure + normalise
def stroke_px(mask):
    """Median pen width in pixels: twice the distance-transform value along the skeleton."""
    dt = cv2.distanceTransform(mask.astype(np.uint8), cv2.DIST_L2, 5)
    sk = skeletonize(mask > 0)
    return 2 * float(np.median(dt[sk])) if sk.any() else 0.0


def robust_line(xs, ys):
    xs, ys = np.asarray(xs, float), np.asarray(ys, float)
    p = np.polyfit(xs, ys, 1) if len(xs) > 1 else np.array([0, ys[0]])
    keep = np.abs(np.polyval(p, xs) - ys) < max(4, 2.5 * np.median(np.abs(np.polyval(p, xs) - ys)))
    return np.polyfit(xs[keep], ys[keep], 1) if keep.sum() > 1 else p


def row_kind(g):
    n = g["name"]
    if n in LOWER and len(n) == 1:
        return "lower"
    if n in UPPER and len(n) == 1:
        return "upper"
    return "digit" if n in DIGITS else "punct"


def on_base(g):
    n, k = g["name"], row_kind(g)
    return (k == "lower" and n not in DESC_LOWER) or (k == "upper" and n not in "JQ") \
        or k == "digit" or (k == "punct" and n in PUNCT_ON_BASE)


def ref_height(g):
    """True when this glyph's own height defines the row's reference (x-height or cap height)."""
    n, k = g["name"], row_kind(g)
    return (k == "lower" and n in X_SET) or (k == "upper" and n not in "JQ") or k == "digit" \
        or (k == "punct" and n in "!?")


def measure_rows(glyphs, sheet):
    rows = {}
    for g in glyphs:
        rows.setdefault((sheet, g["row"]), []).append(g)
    info = {}
    for key, gs in rows.items():
        base = [g for g in gs if on_base(g)]
        line = robust_line([(g["box"][0] + g["box"][2]) / 2 for g in base], [g["box"][3] for g in base])
        ref = float(np.median([g["box"][3] - g["box"][1] for g in gs if ref_height(g)]))
        info[key] = {"line": line, "ref": ref, "kind": row_kind(gs[0])}
        for g in gs:
            g["rowkey"] = key
    return info


def smooth_up(mask, s):
    """Binary mask scaled by s with smooth edges."""
    m = cv2.resize(mask.astype(np.float32), None, fx=s, fy=s, interpolation=cv2.INTER_LINEAR)
    m = cv2.GaussianBlur(m, (0, 0), max(0.6, 0.6 * s))
    return m > 0.5


def monoline(mask, pen):
    """Same pen everywhere: skeleton re-inked with a round nib `pen` px wide."""
    sk = skeletonize(mask).astype(np.uint8)
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (pen, pen))
    pad = pen
    sk = np.pad(sk, pad)
    return cv2.dilate(sk, k) > 0, pad


def normalise(g, info, metrics, pen_px, stretch=1.0):
    """Raster of g in font scale (RS px/unit) with a uniform pen, plus its font-space bottom."""
    row = info[g["rowkey"]]
    x0, y0, x1, y1 = g["box"]
    hgt = y1 - y0
    k = row["kind"]
    target = {"lower": metrics["xh"], "upper": CAP, "digit": CAP, "punct": CAP}[k]
    s = target / (hgt if ref_height(g) else row["ref"])  # font units per source px
    if g["name"] in "!?" and k == "punct":
        s = target / row["ref"]
    # bottom in font units
    if on_base(g):
        bottom = 0.0
    else:
        base_y = np.polyval(row["line"], (x0 + x1) / 2)
        bottom = (base_y - y1) * s
    scale = s * RS
    m = smooth_up(g["mask"], scale)
    if stretch != 1.0:
        m = cv2.resize(m.astype(np.uint8), None, fx=stretch, fy=1, interpolation=cv2.INTER_NEAREST) > 0
    r, pad = monoline(m, pen_px)
    # font y of the raster's bottom row; baseline glyphs get their ink snapped to y=0 in add()
    return {"raster": r, "pad": pad, "bottom": bottom - pad / RS, "scale": s, "snap": on_base(g)}


# ---------------------------------------------------------------- step 4: readability
def holes(r, pen_px):
    cnts, hier = cv2.findContours(r.astype(np.uint8), cv2.RETR_CCOMP, cv2.CHAIN_APPROX_SIMPLE)
    if hier is None:
        return 0
    return sum(1 for c, hh in zip(cnts, hier[0]) if hh[3] >= 0 and cv2.contourArea(c) > (0.35 * pen_px) ** 2)


def ocr_char(r):
    img = np.pad(r, 60)
    img = cv2.resize((~img).astype(np.uint8) * 255, None, fx=0.5, fy=0.5, interpolation=cv2.INTER_AREA)
    with tempfile.NamedTemporaryFile(suffix=".png") as f:
        cv2.imwrite(f.name, img)
        out = subprocess.run(["tesseract", f.name, "stdout", "--psm", "10"], capture_output=True, text=True).stdout
    return out.strip()[:1]


def score(g, norm, pen_px):
    n = g["name"]
    r = norm["raster"]
    sc = 0.0
    hs = holes(r, pen_px)
    if n in HOLES or n.isalnum():
        sc -= 2 * abs(hs - HOLES.get(n, 0))  # closed counters where they belong, none elsewhere
    # crossed-out or blotted: far more ink than one pass of the pen along the skeleton
    src = g["mask"] > 0
    sw = stroke_px(src)
    length = skeletonize(src).sum()
    if sw and length and src.sum() / (sw * length) > 1.6:
        sc -= 3
    if n.isalnum():
        got = ocr_char(r)
        sc += 3 if got == n or (n in SAME_SHAPE and got.lower() == n.lower()) else 0
    g["ocr"] = locals().get("got", "")
    g["holes"] = hs
    return sc


# ---------------------------------------------------------------- step 5: trace
def trace(raster):
    """potrace a bitmap -> list of contours, each a list of ('M'|'L'|'C', points) in raster px, y up."""
    h, w = raster.shape
    with tempfile.TemporaryDirectory() as td:
        pbm = Path(td) / "g.pbm"
        cv2.imwrite(str(pbm), np.where(raster, 0, 255).astype(np.uint8))
        svg = subprocess.run([POTRACE, str(pbm), "-b", "svg", "--flat", "-u", "4", "-t", "8",
                              "-a", "1.3", "-O", "1.5", "-o", "-"], capture_output=True, text=True, check=True).stdout
    unit = 4.0
    d = " ".join(re.findall(r'\sd="([^"]+)"', svg))
    toks = re.findall(r"[MmLlCcZz]|-?\d+(?:\.\d+)?", d)
    contours, cur, pos, start, cmd, i = [], None, (0.0, 0.0), (0.0, 0.0), None, 0
    while i < len(toks):
        t = toks[i]
        if t.isalpha():
            cmd = t
            i += 1
            if cmd in "Zz":
                if cur:
                    contours.append(cur)
                cur, pos = None, start
            continue
        rel = cmd.islower()
        need = {"m": 2, "l": 2, "c": 6}[cmd.lower()]
        vals = [float(v) for v in toks[i:i + need]]
        i += need
        pts = []
        for j in range(0, need, 2):
            x, y = vals[j], vals[j + 1]
            pts.append((pos[0] + x, pos[1] + y) if rel else (x, y))
        if cmd.lower() == "m":
            if cur:
                contours.append(cur)
            cur, pos, start = [("M", pts)], pts[0], pts[0]
            cmd = "l" if rel else "L"  # implicit lineto after moveto
        else:
            cur.append(("C" if cmd.lower() == "c" else "L", pts))
            pos = pts[-1]
    if cur:
        contours.append(cur)
    # potrace svg coords are in 1/unit px from the bitmap's bottom-left, y up
    return [[(op, [(x / unit, y / unit) for x, y in pts]) for op, pts in c] for c in contours]


def draw(pen, contours, dx, dy):
    """Draw traced contours into a fontTools pen, raster px -> font units."""
    f = lambda p: (round(p[0] / RS + dx), round(p[1] / RS + dy))
    for c in contours:
        for op, pts in c:
            if op == "M":
                pen.moveTo(f(pts[0]))
            elif op == "L":
                pen.lineTo(f(pts[0]))
            else:
                pen.curveTo(*[f(p) for p in pts])
        pen.closePath()


def straighten(raster):
    """Rotate a tick so its long axis is vertical: the straight ' derived from the written quote."""
    ys, xs = np.nonzero(raster)
    cov = np.cov(np.vstack([xs, ys]))
    vx, vy = np.linalg.eigh(cov)[1][:, -1]
    ang = np.degrees(np.arctan2(vx, vy))
    h, w = raster.shape
    big = np.pad(raster.astype(np.uint8), max(h, w))
    c = (big.shape[1] / 2, big.shape[0] / 2)
    rot = cv2.warpAffine(big, cv2.getRotationMatrix2D(c, -ang, 1.0), big.shape[::-1], flags=cv2.INTER_NEAREST)
    ys, xs = np.nonzero(rot)
    return rot[ys.min():ys.max() + 1, xs.min():xs.max() + 1] > 0, (ys.max() - ys.min() + 1) - h


# ---------------------------------------------------------------- main
def main(alpha_npz, punct_npz):
    alpha, punct = load(alpha_npz), load(punct_npz)
    info = {**measure_rows(alpha, "a"), **measure_rows(punct, "p")}

    # stroke-to-cap ratio from the capital rows: pen width at half of each glyph's peak ink (FWHM)
    red = np.load(str(alpha_npz).replace("-glyphs.npz", "-red.npy")).astype(np.float32)
    cap_ratios = []
    for g in alpha:
        if row_kind(g) == "upper" and g["name"] not in "JQ":
            x0, y0, x1, y1 = g["box"]
            r, m = red[y0:y1, x0:x1], g["mask"] > 0
            core = m & (r > 0.5 * np.percentile(r[m], 90))
            cap_ratios.append(stroke_px(core) / (y1 - y0))
    ratio = float(np.median(cap_ratios))
    xh_ratio = float(np.median([info[("a", r)]["ref"] / info[("a", r + 1)]["ref"] for r in (0, 2, 4)]))
    metrics = {"xh": round(CAP * xh_ratio), "stroke": round(CAP * ratio)}
    pen_px = int(round(metrics["stroke"] * RS)) | 1
    print("stroke/cap", round(ratio, 4), "x/cap", round(xh_ratio, 3), metrics, "pen px", pen_px)

    # normalise + score every variant
    variants = {}
    for g in alpha + punct:
        norm = normalise(g, info, metrics, pen_px)
        g["norm"] = norm
        g["score"] = score(g, norm, pen_px) + 0.002 * (g["box"][3] - g["box"][1])  # tie: bigger source
        variants.setdefault(g["name"], []).append(g)
    for n, vs in variants.items():
        for g in vs:
            if g["row"] in REJECT.get(n, ()):
                g["score"] = -99
            if PREFER.get(n) == g["row"]:
                g["score"] += 100
        vs.sort(key=lambda g: -g["score"])
    variant_sheet(variants)
    for n, vs in sorted(variants.items()):
        print(n, [(f"r{g['row']}", round(g["score"], 2), g.get("ocr"), g.get("holes")) for g in vs])

    # ---------------- outlines
    SB = round(0.55 * metrics["stroke"])
    glyphs, adv = {}, {}

    def add(name, norm_or_raster, bottom=None, lsb=SB, rsb=SB):
        if isinstance(norm_or_raster, dict):
            r, bottom = norm_or_raster["raster"], norm_or_raster["bottom"]
        else:
            r = norm_or_raster
        ys, xs = np.nonzero(r)
        r = r[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
        if isinstance(norm_or_raster, dict):
            below = (norm_or_raster["raster"].shape[0] - 1 - ys.max()) / RS
            bottom = 0.0 if norm_or_raster.get("snap") else bottom + below
        cont = trace(r)
        pen = TTGlyphPen(None)
        draw(Cu2QuPen(ReverseContourPen(pen), max_err=5.0, reverse_direction=False), cont, lsb, bottom)
        glyphs[name] = pen.glyph()
        adv[name] = round(r.shape[1] / RS) + lsb + rsb
        return glyphs[name]

    letters = [c for c in LOWER + UPPER]
    alts = {}
    for ch in letters:
        good = [g for g in variants[ch] if g["score"] > -50] or variants[ch][:1]
        add(ch, good[0]["norm"])
        alts[ch] = []
        for k in (1, 2):
            nm = f"{ch}.alt{k}"
            if k < len(good):
                add(nm, good[k]["norm"])
            else:  # not enough readable variants: reuse one, as a composite (no extra outline)
                src = ch if k == 1 else f"{ch}.alt1"
                pen = TTGlyphPen(glyphs)
                pen.addComponent(src, (1, 0, 0, 1, 0, 0))
                glyphs[nm], adv[nm] = pen.glyph(), adv[src]
            alts[ch].append(nm)
    for ch in DIGITS + ".,!?'“”;:&@£()":
        add(gname(ch), variants[ch][0]["norm"])

    # dashes: the best written dash, stretched to three lengths
    dash = max(variants["—"] + variants["–"], key=lambda g: g["score"])
    for name, length in (("hyphen", 280), ("endash", 480), ("emdash", 900)):
        g0 = normalise(dash, info, metrics, pen_px)
        cur = (g0["raster"].shape[1] - 2 * g0["pad"]) / RS
        n = normalise(dash, info, metrics, pen_px, stretch=max(0.2, (length - metrics["stroke"]) / max(cur - metrics["stroke"], 1)))
        n["bottom"], n["snap"] = metrics["xh"] * 0.45 - metrics["stroke"] / 2 - n["pad"] / RS, False
        add(name, n, lsb=SB if name != "emdash" else 40, rsb=SB if name != "emdash" else 40)

    # straight quotes derived from the written single quote; ‘ is ’ turned 180°
    q = variants["'"][0]["norm"]
    sq, _ = straighten(q["raster"])
    ys, xs = np.nonzero(q["raster"])
    qtop = q["bottom"] + (q["raster"].shape[0] - ys.min()) / RS
    add("quotesingle", sq, bottom=qtop - sq.shape[0] / RS)
    pen = TTGlyphPen(glyphs)
    w1 = adv["quotesingle"]
    pen.addComponent("quotesingle", (1, 0, 0, 1, 0, 0))
    pen.addComponent("quotesingle", (1, 0, 0, 1, w1 - SB, 0))
    glyphs["quotedbl"], adv["quotedbl"] = pen.glyph(), 2 * w1 - SB
    qb = glyphs["quoteright"]
    qb.recalcBounds(glyphs)
    pen = TTGlyphPen(glyphs)
    pen.addComponent("quoteright", (-1, 0, 0, -1, adv["quoteright"], qb.yMin + qb.yMax))
    glyphs["quoteleft"], adv["quoteleft"] = pen.glyph(), adv["quoteright"]

    # tabular digits: centred composites on one width
    tab = max(adv[gname(d)] for d in DIGITS)
    for d in DIGITS:
        n = gname(d)
        pen = TTGlyphPen(glyphs)
        pen.addComponent(n, (1, 0, 0, 1, (tab - adv[n]) // 2, 0))
        glyphs[f"{n}.tnum"], adv[f"{n}.tnum"] = pen.glyph(), tab

    glyphs[".notdef"], adv[".notdef"] = TTGlyphPen(None).glyph(), 500
    for sp in ("space", "nbspace"):
        glyphs[sp], adv[sp] = TTGlyphPen(None).glyph(), round(0.6 * metrics["xh"] + SB)

    order = [".notdef", "space", "nbspace"] + [n for n in glyphs if n not in (".notdef", "space", "nbspace")]
    cmap = {UNI[n]: n for n in order if n in UNI}
    cmap.update({ord(n): n for n in order if len(n) == 1})
    for d in DIGITS:
        cmap[ord(d)] = gname(d)

    fb = FontBuilder(UPM, isTTF=True)
    fb.setupGlyphOrder(order)
    fb.setupCharacterMap(cmap)
    fb.setupGlyf({n: glyphs[n] for n in order})
    gl = fb.font["glyf"]
    lsb = {}
    for n in order:
        gl[n].recalcBounds(gl)
        lsb[n] = getattr(gl[n], "xMin", 0)
    fb.setupHorizontalMetrics({n: (adv[n], lsb[n]) for n in order})
    ymax = max(getattr(gl[n], "yMax", 0) for n in order)
    ymin = min(getattr(gl[n], "yMin", 0) for n in order)
    asc, desc = max(ymax, 900), min(ymin, -260)
    fb.setupHorizontalHeader(ascent=asc, descent=desc)
    fb.setupNameTable({"familyName": "Rantau Hand", "styleName": "Regular",
                       "uniqueFontIdentifier": "RantauHand-Regular-0.1", "fullName": "Rantau Hand",
                       "psName": "RantauHand-Regular", "version": "Version 0.100",
                       "copyright": "Rantau UK team handwriting, 2026"})
    fb.setupOS2(sTypoAscender=asc, sTypoDescender=desc, sTypoLineGap=0, usWinAscent=asc,
                usWinDescent=-desc, sxHeight=metrics["xh"], sCapHeight=CAP, fsSelection=0x40 | 0x80,
                achVendID="RNTU")
    fb.setupPost(keepGlyphNames=False)
    fb.font["head"].flags |= 1 << 3

    # ---------------- features
    base = " ".join(letters)
    a1 = " ".join(alts[c][0] for c in letters)
    a2 = " ".join(alts[c][1] for c in letters)
    kerns = kern_pairs(gl, adv, metrics, SB)
    kclass = lambda c: f"[{c} {c}.alt1 {c}.alt2]" if c in alts else gname(c)
    fea = f"""
languagesystem DFLT dflt;
languagesystem latn dflt;
@base = [{base}];
@alt1 = [{a1}];
@alt2 = [{a2}];
@digits = [{" ".join(gname(d) for d in DIGITS)}];
@tnum = [{" ".join(gname(d) + ".tnum" for d in DIGITS)}];
lookup toAlt1 {{ sub @base by @alt1; }} toAlt1;
lookup toAlt2 {{ sub @base by @alt2; }} toAlt2;
# rolling 3-cycle: each letter takes the next variant after its neighbour, so repeats never match
feature calt {{
    sub @alt1 @base' lookup toAlt2;
    sub @base @base' lookup toAlt1;
}} calt;
feature tnum {{ sub @digits by @tnum; }} tnum;
feature kern {{
{chr(10).join(f"    pos {kclass(a)} {kclass(b)} {v};" for (a, b), v in kerns.items())}
}} kern;
"""
    addOpenTypeFeaturesFromString(fb.font, fea)
    BUILD.mkdir(exist_ok=True)
    ttf = BUILD / "rantau-hand.ttf"
    fb.save(str(ttf))
    out = ROOT / "public/fonts/rantau-hand.woff2"
    out.parent.mkdir(parents=True, exist_ok=True)
    fb.font.flavor = "woff2"
    fb.font.save(str(out))
    print(out, out.stat().st_size, "bytes;", len(order), "glyphs;", len(kerns), "kern pairs")
    assert out.stat().st_size < 25_000, "woff2 over the 25 KB budget"
    assert len({adv[f"{gname(d)}.tnum"] for d in DIGITS}) == 1, "tabular digits must share one width"
    write_stroke_md(ratio, xh_ratio, metrics, cap_ratios)
    return out


def variant_sheet(variants):
    """Every normalised variant, default first, rejected ones struck through."""
    cell = 150
    names = list(LOWER + UPPER + DIGITS) + [n for n in variants if not n.isascii() or not n.isalnum()]
    cols = 4
    sheet = np.full(((len(names) + cols - 1) // cols * cell, cols * 5 * cell), 255, np.uint8)
    for i, n in enumerate(names):
        oy, ox = (i // cols) * cell, (i % cols) * 5 * cell
        cv2.putText(sheet, n if n.isascii() else gname(n)[:6], (ox + 8, oy + 40), cv2.FONT_HERSHEY_SIMPLEX, 0.9, 0, 2)
        for k, g in enumerate(variants.get(n, [])):
            r = g["norm"]["raster"]
            f = min((cell - 30) / r.shape[0], (cell - 20) / r.shape[1])
            im = cv2.resize((~r).astype(np.uint8) * 255, None, fx=f, fy=f, interpolation=cv2.INTER_AREA)
            x, y = ox + (k + 1) * cell, oy + 10
            sheet[y:y + im.shape[0], x:x + im.shape[1]] = np.minimum(sheet[y:y + im.shape[0], x:x + im.shape[1]], im)
            cv2.putText(sheet, f"r{g['row']}", (x, oy + cell - 6), cv2.FONT_HERSHEY_SIMPLEX, 0.45, 120, 1)
            if g["score"] < -50:
                cv2.line(sheet, (x, y), (x + cell - 20, y + cell - 40), 160, 3)
    cv2.imwrite(str(ROOT / "docs/design/handwriting/rantau-hand-variants.png"), sheet)


def profiles(glyph, gl, band):
    """Left/right ink extents per horizontal band, from the glyph's outline points."""
    coords, ends, _ = glyph.getCoordinates(gl)
    left, right = {}, {}
    pts = np.array(coords)
    # densify along each contour so straight segments count too
    start = 0
    dense = []
    for e in ends:
        c = pts[start:e + 1]
        for p, q in zip(c, np.roll(c, -1, 0)):
            for t in np.linspace(0, 1, 6, endpoint=False):
                dense.append(p + (q - p) * t)
        start = e + 1
    for x, y in dense:
        b = int(y // band)
        left[b] = min(left.get(b, 1e9), x)
        right[b] = max(right.get(b, -1e9), x)
    return left, right


def kern_pairs(gl, adv, metrics, SB):
    """Small optical kern table: tighten pairs whose facing shapes leave a big gap."""
    L = "AFKLPRTVWYrvwy"
    R = "AJOTVWYacdegosuvwy.,"
    band = 40
    ref = 2 * SB
    out = {}
    for a in L:
        for b in R:
            ga, gb = gl[gname(a)], gl[gname(b)]
            if not ga.numberOfContours or not gb.numberOfContours:
                continue
            _, ra = profiles(ga, gl, band)
            lb, _ = profiles(gb, gl, band)
            common = set(ra) & set(lb)
            if not common:
                continue
            gaps = sorted(adv[gname(a)] - ra[k] + lb[k] for k in common)
            g = np.mean(gaps[: max(1, len(gaps) // 3)])  # the closest third of the facing edge
            k = int(round(0.7 * (ref - g) / 10) * 10)
            if k <= -40:  # only pairs that visibly gape
                out[(a, b)] = max(k, -160)
    return out


def write_stroke_md(ratio, xh_ratio, metrics, samples):
    md = ROOT / "docs/design/stroke.md"
    md.write_text(f"""# Pen stroke: Rantau Hand

All art and the batik use the same pen as the type.

| | value |
|---|---|
| **stroke width / cap height** | **{ratio:.3f}** |
| x-height / cap height | {xh_ratio:.3f} |
| cap height in the font | {CAP} units (UPM {UPM}) |
| stroke in the font | {metrics['stroke']} units |
| x-height in the font | {metrics['xh']} units |

How to use it: for a drawing whose letters or figures stand `H` px tall at cap height,
draw with a round nib `{ratio:.3f} * H` px wide. At a 120 px heading (cap height about
{round(120 * CAP / UPM)} px) that is a {ratio * 120 * CAP / UPM:.1f} px line.

How it was measured: `scripts/font/build.py` takes every capital (except J and Q) from
`alphabet-2.jpg`, keeps the pen where it is at least half as red as that glyph's darkest ink
(full width at half maximum), and takes twice the median
distance-transform value along the skeleton as the pen width. That width divided by the
glyph's own height, median over {len(samples)} capitals, is the ratio above. The font is then
re-inked with one round nib of that width, so every glyph has exactly this stroke.
""")


if __name__ == "__main__":
    main(*sys.argv[1:3])
