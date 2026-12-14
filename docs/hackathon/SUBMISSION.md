# Ship it: deploy, test and submit

Written **10 December 2026**. Deadline: **14 December 2026, 23:59 UK** (= 15 Dec, 07:59 Singapore). The last commit is checked, so the deployed build and the final commit must match.

Everything below needs a person: your Vercel login, your GitHub push rights, your Instagram follows and the Google Form. None of it has been done for you.

## 1. Get the final code onto `main`

The finished site lives on branch **`v5-build`** (worktree `.claude/worktrees/elated-ellis-be8189`). `origin/main` currently stops at PR #2 (`6e25529`); the latest polish and the release fixes are one commit ahead of that on `v5-build`.

```bash
cd "~/Desktop/WEB 26'/.claude/worktrees/elated-ellis-be8189"
npm ci
npm run build && npm run check:content   # expect 203/203 content fields present
npm run preview                          # http://127.0.0.1:4321 — click through it once
git push origin v5-build                 # then open PR v5-build → main on GitHub and merge
```

Note: the top-level `WEB 26'` checkout is on an older branch (`v5`, the v4 site) with uncommitted doodle-pipeline work (`public/walkers/`, `scripts/doodles/cutout.py`). Don't deploy from there.

## 2. Deploy on Vercel (free Hobby account, your own)

1. vercel.com → **Add New → Project** → import `AtifAsrul/rantau-wth2eb`.
2. Framework preset: **Astro** (already pinned in `vercel.json`). Build `astro build`, output `dist`. No environment variables.
3. **Project name: `rantau-uk`** so the URL is `https://rantau-uk.vercel.app`. That address is hard-coded in `astro.config.mjs` (`site`), `public/robots.txt` and `public/sitemap.xml` for the canonical/SEO tags. If that name is taken, change those three places to your real URL, commit, and redeploy.
4. Production branch: `main`. Every push to `main` redeploys.
5. Settings → Deployment Protection: make sure **Vercel Authentication is off for Production**, otherwise judges get a login wall.

## 3. Test the live URL (not localhost)

- [ ] Open in a private window on desktop Chrome, Safari, and a phone. Hard refresh once.
- [ ] Doodles show as ink drawings with **no navy or white squares** in both Chrome and Safari (this was the fix in the release commit; check it).
- [ ] Menu → every section link lands. Hero buttons reach Festival and Join.
- [ ] Each mock dialog (tickets, volunteer, stall, join) opens, closes with Esc, and ends on its "demo, nothing saved" message.
- [ ] Committee: open a person, step next/previous, close.
- [ ] "Demo content — fictional organisation" is visible.
- [ ] macOS: System Settings → Accessibility → Display → Reduce motion ON, reload: the page still reads top to bottom with no intro.
- [ ] **Lighthouse** (Chrome DevTools → Lighthouse, Mobile, Navigation, all four categories) on the production URL in an incognito window. Save the report (⋮ → Save as HTML) into `docs/hackathon/lighthouse/` and record the scores in TEAM-HANDOFF. Run it 2–3 times; the first-visit intro and the 3D world are the parts most likely to cost Performance.

## 4. Submit

- [ ] Follow **@bpn.uke**, **@ames.officials**, **@swarif.ai** on Instagram (compulsory, checked in the form).
- [ ] Open the [submission form](https://docs.google.com/forms/d/e/1FAIpQLSe4e4FQhxuiRm8XiygIANQi-SG0isrhXdZVVk7jslttDvzz5g/viewform), list its actual fields first, then fill it with the live URL (and the GitHub repo if it asks).
- [ ] If it asks how AI was used, the AI-use record in [TEAM-HANDOFF](TEAM-HANDOFF.md) is the honest summary to adapt.
- [ ] Screenshot the confirmation. Record the final SHA, URL and time in TEAM-HANDOFF.
- [ ] Aim to submit by **13 December** so a Vercel or form hiccup doesn't eat the last night.
- [ ] Don't push to `main` after 23:59 UK on 14 Dec.

## Draft "how we used AI" answer (edit to fit the form)

> We built Rantau UK with Claude (Claude Code / Cowork) as the main pair-programmer across five design iterations (v1→v5): it scaffolded the Astro site from `content.json`, wrote the GSAP/Lenis scroll choreography and the three.js gasing, tingkat and wau kite scenes, and ran our checks (a script that asserts all 203 content fields render, axe accessibility checks, responsive screenshots). The doodle cast was generated as stills with Higgsfield, animated as loops with Seedance, then re-inked and made transparent with our own ffmpeg pipeline. We directed every design decision (paper-and-ink Lat-inspired look, the kite logo, the section mechanics), reviewed each build in the browser and rewrote what didn't feel right.

Check each claim against what you actually did before pasting it; trim anything that isn't true for your team.
