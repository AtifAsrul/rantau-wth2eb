# Pen stroke: Rantau Hand

All art and the batik use the same pen as the type.

| | value |
|---|---|
| **stroke width / cap height** | **0.107** |
| x-height / cap height | 0.641 |
| cap height in the font | 700 units (UPM 1000) |
| stroke in the font | 75 units |
| x-height in the font | 449 units |

How to use it: for a drawing whose letters or figures stand `H` px tall at cap height,
draw with a round nib `0.107 * H` px wide. At a 120 px heading (cap height about
84 px) that is a 9.0 px line.

How it was measured: `scripts/font/build.py` takes every capital (except J and Q) from
`alphabet-2.jpg`, keeps the pen where it is at least half as red as that glyph's darkest ink
(full width at half maximum), and takes twice the median
distance-transform value along the skeleton as the pen width. That width divided by the
glyph's own height, median over 72 capitals, is the ratio above. The font is then
re-inked with one round nib of that width, so every glyph has exactly this stroke.
