# Rantau UK landing page: design and build plan

## Context

WEB '26 hackathon. We have to build one responsive, frontend-only landing page for **Rantau UK**, a fictional Malaysian diaspora network. It needs five sections: About, History, Vision & Mission, Committee and Flagship Event. All copy comes from `content.json` v2.1. The site deploys to the team's own free Vercel account. The deadline is **14 Dec 2026, 23:59 UK**, and the last commit is checked.

The repo (`AtifAsrul/rantau-wth2eb`, local at `/Users/spicy/Desktop/WEB 26'`) has only docs and `content.json` so far. There is no site code yet.

Judging weights: Visual 25, UX 20, Function/responsive 20, Content completeness 20, Lighthouse 15. The site must show "Demo content — fictional organisation" where people can see it. Social links go to `#`. Venue: illustration only, no real map. Original logo. Mock forms, no stored data.

**Intent.** Keep it close to home. The look is warm paper with minimalist ink drawings in a Lat-*inspired* style. The cast is our own, so no Lat character or page is copied. The site should make overseas Malaysian students say "woah, cool".

## Deeper pass (same scope, deeper method)
1. **What a top studio would add.**
   - **One pen for everything.** Measure a single stroke-width ratio and use it across the font, the traced art and the batik, so they read as one hand.
   - **A vertical slice first.** Build the hero, the Mak menu and the History scroll to finished quality, and measure them with Lighthouse, before going wide.
   - **One motion grammar.** One easing family and one duration scale for every animation.
   - **Spacing QA on the font.** Use standard test strings (`nnonnoo HHOHHOO`) to check letter spacing.
2. **The rawest material.**
   - The handwriting photos (images 12–15), not a stock "hand" font.
   - Every string leaf in `content.json`.
   - The live **daddyyankee.com** page (its DOM and scroll setup), not the screenshot.
   - The museum batik scans listed in the research sheet, for petal counts and border geometry.
   - The Lat scans, read only as a study of line weight and fills.
3. **Methods and tools.**
   - **Font:** OpenCV (perspective fix, red-channel threshold, distance transform to measure the median stroke), then potrace, then fontTools (`calt` alternates, `tnum` digits, kerning), then woff2.
   - **History reference:** open the live page in the browser pane and run `ScrollTrigger.getAll()` to read its pin lengths, scrub values and easing.
   - **Site:** Astro islands, GSAP ScrollTrigger + Lenis, animemake `views.js` + `look.mjs`, and the Type Garden engine ported to Malaysian batik motifs.
4. **What proves it, besides us.**
   - **OCR readability:** tesseract reads a page of sample text set in Rantau Hand. The target is at least 95% of characters correct, which is a direct measure of "scribbly but readable".
   - `check-content.mjs` reports 100% of content fields present.
   - axe finds 0 violations.
   - Lighthouse runs on the Vercel URL.
   - Playwright screenshots at 390, 768 and 1440 px.
   - A Malaysian teammate reads the batik as Malaysian within 5 seconds.

**Rewritten prompt:**
> Build the Rantau UK page from the raw `content.json`, in the locked direction below.
> 1. Make "Rantau Hand" from our handwriting photos. It passes when tesseract reads ≥95% of sample text correctly.
> 2. Copy the History year scroll from the live daddyyankee.com setup (GSAP + Lenis), with photos that turn into ink.
> 3. Keep one stroke-width ratio across the font, the art and the batik.
> 4. Ship a vertical slice first: hero, Mak menu and History.
> 5. Prove it with the content check, axe, screenshots at three widths, and Lighthouse on Vercel.

## Decisions locked in the grilling (4 Dec)

| Topic | Decision |
|---|---|
| Stack | **Astro + React islands**. Static HTML by default; only the interactive pieces ship JS. Deploys to Vercel |
| Menu | **Mak calling the kids home**: she shouts "BALIIIK!" from the kampung-house steps. Each menu item is where a kid is hiding (= a section) |
| Display font | **"Rantau Hand", built from the team's own handwriting sheet** (photos supplied 4 Dec: 3 rows of lowercase, 3 rows of uppercase = 3 variants per letter). Scribbly **but readable**. Used for display, menu and the History year. See "Font pipeline" |
| History motion | **daddyyankee.com-style year scroll**: GSAP ScrollTrigger + Lenis smooth scroll, a giant year that counts up as you scroll, and a vertical line where each milestone's sepia "photo" redraws itself into ink |
| Body font | Bookish serif (Newsreader), subset and self-hosted |
| Palette | **60/30/10 mono**. 60% cream/light beige, 30% darker cream gradient, 2–10% black/dark-brown ink. No other hues anywhere, batik included |
| Batik | Lives in **Vision & Mission**. The 3 values grow as batik on scroll, then there is a "type your hometown" panel with a PNG keepsake. Mono palette, **Malaysian floral motifs only**, each one named as it grows |
| Drawings | Generated with an AI image tool in one locked ink style, traced to SVG (vtracer), then fixed by hand. This counts as our "meaningful AI use" and gets logged |
| 3D props (animemake) | Gasing (About), Wau bulan (History), Kompang (Committee), Tingkat (Festival), Teh tarik cups (Join). All five share **one** WebGL canvas |
| Footer | CrowdCanvas of **anak rantau in the UK**: students with umbrellas, makciks with tiffins, uncles in kain pelikat and puffer jackets, a kid with a wau, a suitcase |
| Hero | Mak on the steps, the tagline in our hand font, both CTAs. Her shout is the menu trigger |
| Logo | Hand-lettered "rantau" wordmark with a tiny wau bulan. The wau alone is the favicon |

## Page map (every field in `content.json` is rendered as HTML text, never only inside canvas or WebGL)

1. **Demo strip** fixed at the top: "Demo content — fictional organisation". Header: logo and the Mak menu button.
2. **Hero `#top`**: Mak SVG, tagline, `hero_cta_primary` → `#festival`, `hero_cta_secondary` → `#join`.
3. **About `#about`**: name, full_name, full_name_malay, founded, based_in, name_meaning, summary, description, 5 key_facts. The 7 chapters orbit the gasing; a plain list is always present in the DOM.
4. **History `#history`**: intro and 8 milestones (1998–2026) as a year scroll (see "History year scroll"). The wau flies along the vertical line.
5. **Vision & Mission `#vision`**: vision, mission, 4 commitments, 3 values with their meanings. Then the batik garden and the hometown field.
6. **Committee `#committee`**: term, intro, 8 cards (ink avatar, name, role, hometown, UK base, bio, quote). All cards are always visible; hitting the kompang only spotlights the next card.
7. **Festival `#festival`**: name, edition, tagline, dates, hours, venue illustration, description, 4 last_year figures. The 5 highlights are tingkat tiers. Programme: 2 day tabs, 11 items. `#tickets` holds 4 ticket types and a mock dialog. 3 CTAs, with `#volunteer` and `#stalls` anchors.
8. **Join `#join`**: 2 testimonials, 4 get-involved cards, teh tarik cups, and a mock join dialog. The success copy says "demo, nothing saved".
9. **Contact and footer**: emails, helpline, address, social handles as text linking to `#`, and the footer text over the CrowdCanvas.

## Architecture (in the repo root)

```
src/
  pages/index.astro          single page; imports content.json directly (single source of truth)
  components/*.astro         one static component per section; zero JS
  islands/MakMenu.tsx        menu (React, client:load; tiny)
  islands/BatikGarden.tsx    canvas 2D batik engine (client:visible)
  islands/Props3D.tsx        animemake views.js stage, five slots (client:idle + IntersectionObserver)
  islands/CrowdCanvas.tsx    footer crowd (client:visible)
  islands/MockDialog.tsx     tickets/join/volunteer/stall dialogs (native <dialog>)
  batik/  rng.ts geom.ts motifs.ts layout.ts render.ts   (ported from Type Garden)
  vendor/animemake/          copy of ~/.claude/skills/animemake/kit (engine, shapes, views, spring) plus five *.anime.js specs
  styles/tokens.css          palette, type scale, paper texture
public/fonts, public/art/*.svg, public/art/crowd-sheet.webp
scripts/check-content.mjs    content-coverage test
docs/design/illustration-bible.md
```

### Mak menu (`MakMenu.tsx`)
- A real `<button aria-expanded aria-controls>` wraps the Mak SVG.
- On open: her mouth opens, a speech-bubble "BALIIIK!" appears in the hand font, and the dropdown drops as a scribbled paper panel. Items read like "Ahmad's at… **About!**", "…at **History!**" and link to the section anchors.
- Esc closes, focus is trapped while open and returns to the button on close, and a link click closes the menu.
- Reduced motion: no shout animation; the panel just appears.
- The header has a mini Mak; the hero has the large one, and both open the same menu.

### History year scroll (`islands/HistoryScroll.tsx`, client:visible)
Reference: daddyyankee.com. A huge condensed year sits on the left; a thin vertical rule on the right holds a framed photo; a small italic era label ("Foundations") sits beside the year. Inspect the live site in the browser pane before building, to match its pin and counter timing.
- Lenis drives smooth scroll for the whole page and is synced to the GSAP ticker (`lenis.on('scroll', ScrollTrigger.update)`, `gsap.ticker.add(t => lenis.raf(t*1000))`, `lagSmoothing(0)`). It is created by the first island that needs it and shared through a tiny `src/scroll.ts`.
- The History section is pinned for about 8 × 100vh. A ScrollTrigger timeline with `scrub` tweens a `{year}` proxy between milestone years (1998 → … → 2026, eased, with a short hold on each milestone). Each update writes `Math.round(year)` into the giant numeral in **Rantau Hand** (digits are needed, see below). Brown ink on cream.
- Right side: a vertical scribbled rule, drawn with `strokeDashoffset` on scrub. At each milestone a **photo that turns into ink** slides onto the rule, inside a taped, hand-drawn frame (our mono version of the reference's red border). The milestone title and body appear in the serif.
  - **Art per milestone (8 pairs, aligned):** first an AI-generated period "photo" of the fictional moment (e.g. 1998: six students at a CRT, writing the first email), toned sepia and brown. Then its ink twin, made from *that same image*: line extraction → potrace → hand fix, so the lines sit exactly on the photo.
  - **Transition on scrub:** as the year lands, the ink paths draw on over the photo (`strokeDashoffset`). The photo then dissolves out through a grainy paper-noise mask (CSS `mask-image` of a baked noise PNG, threshold stepped by scrub), leaving pure ink on cream. Scrolling back reverses it.
  - **Honesty:** each frame has a small hand-font caption, "illustration — fictional archive". No real people's likenesses and no real places, because the organisation is fictional and the photos must not read as real records.
  - **Weight:** photo AVIF about 30 KB each at 2×, loaded about 1.5 screens ahead. Ink is inline SVG. Reduced motion shows the ink version only.
- Era label: a small hand-font word beside the year, changing per milestone group.
- **Content stays in the DOM**: all 8 milestones are real `<li>`s with the year as text. The counter is decoration (`aria-hidden`). Screen readers and the content check read the list.
- **Reduced motion or no JS**: no Lenis, no pin. Plain stacked milestones, each with its static year.
- **Mobile**: shorter pin (about 5 × 100vh), year above the rule, `clamp()` sizing so the numeral never overflows 390 px.
- **Cost**: GSAP core + ScrollTrigger (~45 KB gz) + Lenis (~5 KB gz), loaded by this island only, after first paint. Because GSAP is now on the page, CrowdCanvas keeps the user's original GSAP walk code instead of a hand-written tween.

### Font pipeline ("Rantau Hand", from the team's handwriting)
Source: the 3 phone photos of the red-pen alphabet sheet (session images 12–14; 13 is the best lit), copied into `docs/design/handwriting/`. Tools already on this Mac: **potrace** and **fontTools 4.68**. Add numpy, Pillow and opencv-python-headless in a project venv.
1. **Flatten**: perspective-correct the sheet from its paper corners (OpenCV `getPerspectiveTransform`), remove the blue cast and shadow (divide by a heavily blurred copy), then threshold the red channel to clean black-on-white.
2. **Segment**: find connected components, group dots with their stems (i, j), and assign each component to its row and letter in reading order. The 6 rows give 3 variants of every a–z and A–Z. A contact sheet of labelled crops is written for a human check.
3. **Pick for readability**: Claude scores each variant (closed counters, consistent slant, no crossed-out strokes such as row-1 `x`) and picks the clearest as the default glyph. The other two become alternates.
4. **Trace**: potrace each crop to a vector outline and normalise to one baseline, x-height, cap height and stroke weight (a slight dilate or erode, so the thinner rows match).
5. **Build**: fontTools `FontBuilder` makes the font. A `calt` feature cycles the 3 variants so repeated letters in a word don't look stamped, which keeps it scribbly but even. Add auto side-bearings and a small kerning table for the worst pairs (e.g. `Te`, `AV`, `ry`).
6. **Ship**: subset to the glyphs we use and output a WOFF2 (target under 25 KB). Preload it with `font-display: swap`. Readability test: the menu, the tagline and all 8 milestone titles rendered at 16, 24 and 120 px, checked on the contact sheet.

**Digits and punctuation sheet received** (session image 15):
- Digits: 2 rows of 0–9, with "10" as an extra pair that is ignored.
- Punctuation: 3 rows of `. , ! ? ' “ ” — – ; : & @ £ ( )`.
- Skip the scribbled-out cluster in punctuation row 1.
- Tell the en and em dash apart by length when normalising.
- Build the straight `'` and `"` from the single and double quote marks.
- The year numeral uses the clearest variant of each digit, tuned for size at 120 px and above. Digits get **tabular widths** (`tnum`), so the counter doesn't jitter as it ticks.

### Batik garden (`src/batik/`)
- Port from the Type Garden source the user pasted: `rng` (mulberry32), `bez`, `vine`, `curl`, `weave` (over/under layers), `strokeRange`, `jit` boil, and its spring/ease helpers.
- Replace rose, leaf and butterfly with Malaysian motifs taken from the research sheet:
  - **bunga raya**: 5-petal radial flower
  - **bunga kekwa**: many thin radial petals
  - **bunga labu**: 3 petals plus a tendril
  - **sulur kacang**: tendril curls (from `curl`)
  - **awan larat**: one continuous scrolling vine
  - **pucuk rebung**: double row of triangles on the kepala border
  - **canting dots** along the stems, and optional **retak** crackle as a faint texture
  - No wayang, parang, garuda or human/animal figures.
- Layout follows a sarong panel: kepala (about ⅓, flanked by pucuk rebung), badan, tepi border. Use batik-lukis scale: large, simple, brush-like.
- Colours come only from the cream/brown tokens. A small mono label names each motif as it blooms.
- Each value word seeds its own panel. The hometown field reuses Type Garden's input diff: typing grows, Backspace withers. "Save PNG" exports the panel. Nothing is stored or sent.
- The loop pauses when the canvas is off screen or idle (lesson: an idle loop cost 20 Lighthouse points). Reduced motion draws the final frame once.

### 3D props (`Props3D.tsx`, animemake `views.js`)
- One fixed canvas with five slots, each with its own `<button>` and text fallback:
  - gasing: flick to spin
  - wau: banks with scroll
  - kompang: `kick` plus hit-flash
  - tingkat: tiers `set` apart
  - teh tarik: drag
- Three.js is imported only by this island and loaded on idle. Each view is built when its slot comes within ~1.5 screens. The render loop stops when the springs are at rest.
- Each prop gets a spec written per the animemake skill (`references/modelling.md`), checked with `look.mjs`, palette = paper/cream/ink.

### CrowdCanvas (`CrowdCanvas.tsx`)
- Adapt the user's snippet as written, with GSAP (already loaded for History). Render with a `gsap.ticker` callback that is added only while the footer is visible.
- The sprite sheet is our own ink anak-rantau grid (about 10 × 4).
- The loop runs only while the footer is visible. Under reduced motion the crowd is a static frame.

### Illustration pipeline
1. Write `illustration-bible.md`: line weight, solid ink fills, crosshatch density, big round heads, wobble limits, and the brown-ink-on-cream colours. Include an explicit "do not copy Lat characters or panels" rule.
2. Generate each piece with an image skill (higgsfield-generate or kie-models) from the bible prompt: Mak (3 poses), hero house steps, avatars ×8, venue, crowd sheet, timeline vignettes.
3. vtracer binary trace → SVGO → hand fix. Boil = 3 baked jitter variants cycled with CSS `steps()` at about 8 fps.

## Performance budget (Lighthouse is 15%)
- Mobile LCP under 2.5 s, CLS about 0 (every slot gets an `aspect-ratio`), TBT under 200 ms.
- JS needed for first paint under 30 KB gz (menu only). three.js and the animemake bundle (~130 KB gz) load on idle only.
- Fonts: 2 files, subset, `font-display: swap`, display face preloaded. Art: SVG inline or `<img>` with width and height set.

## Verification
- `node scripts/check-content.mjs`: walks every string leaf of `content.json`, skipping metadata (`_rules`, `_section`, `_note`, prompts, `brand_suggestions`, hrefs), and asserts it appears in the text of `dist/index.html`. It must print 100%.
- Playwright screenshots at 390 / 768 / 1440 px, plus reduced motion; check for no horizontal overflow.
- `@axe-core/playwright`: zero violations. Keyboard pass through the menu, dialogs, day tabs and the batik field.
- `look.mjs` contact sheet for each animemake prop.
- Lighthouse (measuring-with-lighthouse skill) on `astro preview` behind a gzip server, then again on the Vercel URL. Record the conditions in TEAM-HANDOFF.
- Human check: a Malaysian teammate reads the batik as Malaysian within 5 seconds.

## Order of work
1. Scaffold Astro, add `.gitignore` (.DS_Store), and build all sections as plain semantic HTML from `content.json`. The coverage script must pass on day 1.
2. Tokens, paper texture, type, responsive layout. Run an unslop pass on the static page.
3. Illustration bible, then generate and trace the art. In parallel: build the "Rantau Hand" font from the handwriting photos.
4. Mak menu, then the History year scroll (Lenis + GSAP).
5. Batik garden.
6. animemake props.
7. CrowdCanvas footer.
8. Performance and accessibility pass, Lighthouse, deploy to Vercel, update the AI-use log in `TEAM-HANDOFF.md`.

Steps 3, 5, 6 and 7 are independent once step 1 exists, so they can run in parallel.

## After approval
Per the brainstorming skill: save this as `docs/superpowers/specs/2026-12-04-rantau-landing-design.md`, then use writing-plans to produce the task-level plan. Git uses SSH only. I commit or push only when asked.

## Open, for the team (not mine to decide)
- Whose Vercel account hosts the site and who submits the form.
- Whether optional extras count as required (we include them anyway).
