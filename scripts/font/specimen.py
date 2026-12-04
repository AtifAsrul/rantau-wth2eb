"""Specimen PNG + OCR check, rendered by headless Chrome so calt/tnum/kern apply as on the site.

usage: .venv/bin/python specimen.py FONT.woff2
writes docs/design/handwriting/rantau-hand-specimen.png and build/ocr-sample.png, prints OCR accuracy
"""
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).parent
DOCS = HERE.parent.parent / "docs/design/handwriting"
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

PANGRAMS = ["The quick brown fox jumps over the lazy dog.", "Sphinx of black quartz, judge my vow!",
            "PACK MY BOX WITH FIVE DOZEN LIQUOR JUGS?"]
TESTS = ["nnonnoo HHOHHOO", "BALIIIK!", "1998 2026"]
EXTRA = "“Rantau” — it’s 9:41; £12 & tea @ home (2026) – ok?"
OCR_TEXT = """Every December the kettle goes on early and the
long table fills with plates of rice, curry and kuih.
Somebody always brings too much sambal, somebody else
forgets the ice, and the oldest uncle tells the same
story about the night bus from Kuala Lumpur to Ipoh.
We came here to study and to work, and we stayed for
the people who made a cold city feel a little like home."""


def shoot(html, png, w, h):
    page = HERE / "build" / (png.stem + ".html")
    page.write_text(html)
    subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--allow-file-access-from-files",
                    "--virtual-time-budget=4000", f"--window-size={w},{h}", f"--screenshot={png}",
                    page.as_uri()], check=True, capture_output=True)


def css(font):
    return f"""<style>@font-face{{font-family:R;src:url('{Path(font).resolve().as_uri()}') format('woff2');font-display:block}}
body{{margin:40px;background:#f3ead8;color:#3a2a1c;font-family:R}}
.tag{{font:11px ui-monospace,Menlo,monospace;color:#8a7560;margin:22px 0 4px}}
p{{margin:0;line-height:1.25}}</style>"""


def specimen(font):
    rows = []
    for px in (16, 24, 120):
        lines = (PANGRAMS + TESTS + [EXTRA]) if px < 120 else TESTS
        rows.append(f'<div class="tag">{px} px</div>')
        rows += [f'<p style="font-size:{px}px">{t}</p>' for t in lines]
    rows.append('<div class="tag">120 px, tabular figures (font-variant-numeric: tabular-nums)</div>')
    rows.append('<p style="font-size:120px;font-variant-numeric:tabular-nums">1998 2026</p>')
    out = DOCS / "rantau-hand-specimen.png"
    shoot(f"<!doctype html><meta charset=utf-8>{css(font)}<body>{''.join(rows)}", out, 1600, 1500)
    return out


def lev(a, b):
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        cur = [i]
        for j, cb in enumerate(b, 1):
            cur.append(min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (ca != cb)))
        prev = cur
    return prev[-1]


def ocr(font, px=40, feat="normal"):
    png = HERE / "build" / "ocr-sample.png"
    body = "".join(f"<p>{l}</p>" for l in OCR_TEXT.splitlines())
    shoot(f"<!doctype html><meta charset=utf-8>{css(font)}<style>body{{background:#fff;color:#000;font-size:{px}px;font-feature-settings:{feat}}}"
          f"</style><body>{body}", png, 1500, 70 * px // 4 * 4)
    got = subprocess.run(["tesseract", str(png), "stdout", "--psm", "6"], capture_output=True, text=True).stdout
    norm = lambda s: " ".join(s.split())
    truth, read = norm(OCR_TEXT), norm(got)
    acc = 1 - lev(truth, read) / len(truth)
    return acc, read


if __name__ == "__main__":
    f = sys.argv[1]
    print(specimen(f))
    acc, read = ocr(f)
    print(f"OCR character accuracy: {acc:.1%}\n--- tesseract read:\n{read}")
