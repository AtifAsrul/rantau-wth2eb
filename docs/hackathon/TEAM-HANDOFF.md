# Team handoff and decisions

Initial context compilation: **4 December 2026**. Update this file as the team makes decisions. Do not mark actions completed without evidence.

## Current state (updated 10 December 2026)

- **Site built.** Astro 7 static site, GSAP ScrollTrigger + Lenis scrolling, three.js scenes (gasing, tingkat, wau kite), animated ink doodle cast, v5 "paper and ink" design. Branch `v5-build`; PR #2 merged an earlier v5 state to `main`.
- **Content:** `npm run check:content` reports 203/203 public `content.json` fields in the built page, including optional extras (testimonials and get-involved cards).
- **Safeguards in the build:** visible "Demo content — fictional organisation" label; social links are `#`; contacts use `.example` addresses; all four forms are mock dialogs that say nothing is saved; the venue is drawn, not mapped; original kite logo.
- **Static accessibility pass (10 Dec):** axe-core on the built HTML found no violations (contrast checked separately: `--pencil` #5A5F7A is 6.1:1 on paper). One h1, ordered h2/h3 outline, no broken in-page anchors; every target (`#festival`, `#join`, `#tickets`, `#volunteer`, `#stalls`) exists.
- **Not yet done:** Vercel deployment, live-URL testing, Lighthouse on production, sponsor follows, form submission. Step-by-step in [SUBMISSION.md](SUBMISSION.md).
- The supplied form and Instagram link could not be read automatically; their current contents remain unverified.

## Decisions to record

| Topic | Current status / working approach | Owner / evidence |
|---|---|---|
| Source copy | Preserve `content.json` v2.1 unchanged; use its singular filename | Archived source |
| Deadline | Plan for 14 Dec 2026, 23:59 UK; 2026 is a documented inference | Briefing recap + content-pack year |
| Conflicting dates | Keep all variants; obtain clarification if operationally relevant | Unassigned |
| Optional extras | Included: both testimonials and all 4 get-involved cards | `check:content` 203/203 |
| Framework/build tools | Astro 7 (static), GSAP + Lenis, three.js, anime.js; deploy config in `vercel.json` | `package.json` |
| Design direction | v5 "paper and ink": cool paper, navy ink, songket red, Instrument Serif/Sans, hand-drawn Lat-inspired original cast, wau kite logo | `docs/superpowers/specs/`, `src/styles/tokens.css` |
| Team roster | Not supplied; poster permits up to 4 people | Unassigned |
| Vercel account owner | Not selected | Unassigned |
| Production URL / final SHA | Not available | Unassigned |
| Submission owner / confirmation | Not assigned / not submitted | Unassigned |
| Actual form requirements | Not yet verified | Unassigned |

## AI-use record

Meaningful AI use in the website build is mandatory. The following initial entry documents only the work actually done for this reference pack; it does not establish that the website-build requirement has been fulfilled.

| Date | Tool | Actual use | Human review / validation |
|---|---|---|---|
| 4 Dec 2026 | Codex | Compiled supplied recap, content pack, and poster material into team documentation; identified conflicts; prepared repository publication | JSON/source identity and documentation checks performed during compilation; team review still recommended |
| 4 Dec 2026 | Claude (Claude Code) | Design spec and first full Astro build of all five sections from `content.json` (`840b1ea`) | Content-completeness script; reviewed in browser |
| 7 Dec 2026 | Claude (Claude Code) | v2–v4 redesigns: hand-drawn rebuild, three.js gasing and tingkat scenes, continuous-scroll editorial layout (`32116fa`…`a6c7653`) | Responsive screenshots at 390/768/1440 px and reduced-motion captures (`verify-out/`) |
| 7–10 Dec 2026 | Higgsfield, Seedance + own ffmpeg pipeline | Doodle cast stills generated, animated into loops, then re-inked and made transparent (`scripts/doodles/`) | Team to confirm: who reviewed which loops |
| 10 Dec 2026 | Claude (Claude Code) | v5 restyle: kite logo and hero, committee deck, festival hub cards, programme tabs, 3D wau kite, Type Garden form typing, transparent doodles (`eb51aa5`…`f00fcd8`) | Merged via PR #2 after review |
| 10 Dec 2026 | Claude (Cowork) | Release pass: consolidated last uncommitted v5 polish; fixed Chrome picking the HEVC doodle files (would show solid squares); region role on key facts; OG/robots/sitemap; `vercel.json` caching and security headers; `.vercelignore`; this handoff and `SUBMISSION.md` | Build clean, 203/203 content, axe on built HTML: 0 violations. Not browser-tested in that session: test live per SUBMISSION.md |

Add build entries here, including the actual tool name, task, resulting files or assets, human changes, and validation. Do not invent prompts, outputs, tests, scores, or tool use.

## Release evidence to fill in

| Evidence | Value |
|---|---|
| Final commit SHA | Pending |
| Vercel deployment / production URL | Pending |
| Deployment account owner | Pending |
| Content review | Pending |
| Desktop/mobile verification | Pending |
| Lighthouse report and conditions | Pending |
| Form submission time and confirmation | Pending |
| Sponsor-follow confirmation | Pending |
