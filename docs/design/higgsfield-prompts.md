# Higgsfield prompts: the looping ink cast

These are the little looping characters that live inside the text, the way the figures do on moneyincheck.org. Each one is our own fictional character in a loose Malaysian newspaper-cartoon line. Nobody real is drawn, and nothing is copied or traced from any published cartoon.

The source of truth is `scripts/doodles/cast.json`. This page is a readable copy, so if you change a prompt, change it there.

## How each character is made

1. **The still:** Nano Banana 2 (`nano_banana_flash`), 1:1, 2k. Prompt = **Style** + the character's **Subject**.
2. **The loop:** Seedance 2.5 (`seedance_2_5`), `omni_reference` mode, 4 s, 720p, 1:1, no audio. The still goes in as both the **start and the end image**, so the clip comes back to its first pose and loops. Prompt = **Motion** + the character's **Action**.
3. **The cut:** `node scripts/doodles/make.mjs` does steps 1 and 2 and then runs ffmpeg:
   - converts the clip to 30 fps and crops it to a 360 px square;
   - turns near-white to pure white and re-inks the black to the page ink `#2a1c12`;
   - drops the last frame, which repeats the first;
   - writes `public/doodles/<name>.webm`, `.mp4` and `.png` (the poster).
4. **On the page:** `<Doodle name="…" />` shows it inline. It uses `mix-blend-mode: multiply`, so the white disappears into the paper. It plays only while on screen and shows the still under reduced motion. Until the files exist, it renders nothing.

Commands:

```bash
node scripts/doodles/make.mjs --dry-run      # print every prompt and command, spend nothing
node scripts/doodles/make.mjs                # the whole cast, about 30 credits each
node scripts/doodles/make.mjs pelajar kerja  # just these
node scripts/doodles/make.mjs --process-only # re-cut the raw clips after tweaking ffmpeg
```

If a still comes out wrong, delete `scripts/doodles/raw/<name>.png` and run that name again. Do the same with `<name>.mp4` for a bad loop.

## Style (put before every Subject)

> An original hand-drawn Malaysian kampung cartoon character, drawn the way 1970s-80s Malaysian newspaper cartoonists drew everyday people: a loose, confident brush-pen ink line that swells thick and thin, solid black masses for hair, a big round nose, small dot eyes, a wide easy grin, a big head on a small wiry body, bony elbows and knees, flapping clothes, a little fast hatching. Warm, funny and kind, never mocking. Pure black ink on pure white paper: no colour, no grey wash, no gradients, no paper texture, no shadow except one short scribbled ink line under the feet. Full body, centred, side or three-quarter view, small enough to leave wide white space on every side. No text, no lettering, no logo, no frame, no border, no background scenery.

## Motion (put before every Action)

> Static locked-off camera: no zoom, no pan, no camera shake. The drawing comes alive as traditional hand-drawn 2D animation, drawn on twos like a 1980s TV cartoon, with a slight line boil so it feels inked by hand. The character stays in the same spot (any walking is a walk cycle in place) and the background stays pure white the whole time. Black ink only, the same line weight throughout, no new objects, no colour, no text, no shading. It ends on exactly the starting pose so the clip loops seamlessly.

## The cast

### `pelajar`: About, inline after 'students,'

**Subject:** A skinny Malaysian university student in a puffy winter jacket two sizes too big, a backpack, and a beanie, walking while dragging a big wheeled suitcase that bumps behind him.

**Action:** He walks in place in a cheerful bouncy walk cycle, the suitcase wheels turning and the suitcase bumping, his jacket puffing with each step, one full stride cycle that repeats.

### `keluarga`: About, inline after 'families,'

**Subject:** A Malaysian mother in a loose baju kurung and a cardigan, walking and holding the hands of two small children, a little boy and a little girl, both in woolly hats, the boy carrying a toy kite.

**Action:** The three walk in place together: the mother's steady stride, the children's quick little hopping steps, the boy's kite bobbing on its string, one stride cycle that repeats.

### `kerja`: About, inline after 'professionals'

**Subject:** A young Malaysian professional in a shirt, tie and long coat, rushing with a briefcase in one hand and a takeaway coffee cup in the other, glasses sliding down his big nose.

**Action:** He hurries in place in a fast scurrying walk cycle, the briefcase swinging, the tie flapping over his shoulder, the coffee cup held level, one stride cycle that repeats.

### `gasing`: About, after the heading 'What is Rantau UK'

**Subject:** A barefoot kampung boy in a singlet and shorts, crouched mid-throw, a wooden spinning top (gasing) leaving his hand on its string, tongue out in concentration.

**Action:** He winds back, whips his arm forward and the top spins on the ground in front of him, wobbling, while he pumps his fist; then he winds back again into the starting crouch, one throw that repeats.

### `kompang`: Festival, beside the edition line

**Subject:** A cheerful Malaysian man in a baju Melayu and songkok holding up a kompang (a round hand drum) in one hand, mid-beat, eyes closed in rhythm.

**Action:** He beats the kompang in a steady rhythm, the drum skin and his hand bouncing, his head nodding and one foot tapping, a two-beat cycle that repeats.

### `satay`: Festival, beside the heading 'Programme'

**Subject:** A satay seller in a white vest and a towel over his shoulder, crouched at a long charcoal grill with a row of satay sticks, fanning the coals with a woven fan, curls of smoke rising.

**Action:** He fans the grill back and forth, the smoke curling up and drifting in loops, the satay sticks sizzling with tiny ink sparks, one fan cycle that repeats.

### `tehtarik`: Join, after the heading 'Come in, duduk dulu'

**Subject:** A mamak tea man in a white singlet and a checked sarong, pulling teh tarik: one mug held high above his head and one low, a long stream of tea arcing between them.

**Action:** He pulls the tea: the high mug rises higher, the stream stretches long, then he brings the mugs back together and pours again, the stream never breaking, one pull cycle that repeats.

### `hujan`: Footer, after the heading 'Say hello'

**Subject:** A new arrival from Malaysia in a thin jacket in British rain, holding an umbrella that is blowing inside out, a wheeled suitcase beside him, shivering but laughing.

**Action:** The wind flips the umbrella inside out and back again while slanted ink rain falls steadily and he shivers and laughs, one gust cycle that repeats.

## Checks before a loop goes on the page

- **The seam:** watch it loop 5 times. If you see a jump, run it again, or shorten `--duration` to 3.
- **The background:** it stays pure white, with no new scenery.
- **The ink:** the line weight matches the other characters, and there is no grey shading. Grey turns muddy under multiply.
- **File size:** the `.webm` should be under about 250 KB at 360 px. If not, raise the `-crf` in `make.mjs`.

## Cutting grid sheets and door films

Both scripts re-ink with the same filter as `process.py` (`REINK`, ink colour `INK` there), so change the ink in one place.

**Grid sheet → single drawings** (`scripts/doodles/grid.py`). Generate the sheet on pure white with clear white gutters between cells, then:

```bash
python3 scripts/doodles/grid.py sheet.png --cols 4 --rows 2 --names roti,beca,kuali,satay,boba,kafe,gym,tube
python3 scripts/doodles/grid.py sheet.png sheet.mp4 --cols 4 --rows 2 --names roti,beca,kuali,satay,boba,kafe,gym,tube
python3 scripts/doodles/grid.py crowd.png --sprites
```

- Stills go to `public/doodles/tiles/<name>.png` and `.jpg`, trimmed to the drawing.
- With the sheet's video, each cell is also cropped out of the clip and looped like `process.py`. The result is `public/doodles/<name>.mp4` and `.jpg`.
- `--sprites` (6 × 4 by default) repacks a crowd sheet into `public/doodles/crowd-sprites.png`. Every cell is the same size and every figure's feet sit on the cell's baseline. `crowd-sprites.json` gives `cols`, `rows`, `cellW`, `cellH` and `baseline`. Draw it on the canvas with `multiply`: the paper in it is white.
- The script stops with an error, saying where, when a gutter is missing near its expected place (a drawing crosses it, or the grid is not `cols × rows`) or when a cell is empty. Regenerate the sheet, or fix `--cols` and `--rows`.

**Door film → scroll-scrubbed video** (`scripts/doodles/door.py`):

```bash
python3 scripts/doodles/door.py door.mp4 pintu
```

- Writes `public/films/pintu.mp4` (16:9, at most 960 wide) and `pintu-tall.mp4` (a 4:5 centre crop for phones).
- Also writes posters `pintu.jpg` (first frame), `pintu-end.jpg` (last frame) and `pintu-tall.jpg`.
- Every frame is a keyframe, so setting `currentTime` from scroll lands at once. The files are bigger than normal video: about 380 KB for 3 s at 960 × 540 on the test clip.
