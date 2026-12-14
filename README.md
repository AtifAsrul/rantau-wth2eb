# WEB ’26 — Rantau UK team context

Shared reference pack for the WEB ’26 Virtual Hackathon. Compiled on **4 December 2026** from the briefing recap, six supplied poster screenshots, and the original content pack.

**Status (10 Dec 2026):** the site is built (Astro + GSAP/Lenis + three.js, v5 "paper and ink" design). `npm ci && npm run build` outputs a static site in `dist/`; `npm run check:content` confirms all 203 public `content.json` fields render. What's left is deploying it, testing it live and submitting. See **[SUBMISSION.md](docs/hackathon/SUBMISSION.md)**.

```bash
npm ci
npm run dev            # http://127.0.0.1:4321
npm run build          # static output in dist/
npm run check:content  # every content.json string is on the page
```

## Start here

1. Read the [complete hackathon context](docs/hackathon/CONTEXT.md).
2. Use [content.json](content.json) as the website copy source, version **2.1 — 26 Nov 2026**. Its original filename is singular; the recap calls it `contents.json`.
3. Use the [content inventory](docs/hackathon/CONTENT-INVENTORY.md) to avoid missing copy.
4. Work through the [build and submission checklist](docs/hackathon/CHECKLIST.md).
5. Consult the [source archive](docs/hackathon/sources/README.md) for the verbatim recap, poster transcriptions, and all six original screenshots.
6. Record build decisions and meaningful AI use in the [team handoff](docs/hackathon/TEAM-HANDOFF.md).

## Essential constraints

- Build one responsive, frontend-only landing page for **Rantau UK**, a **fictional** Malaysian community network.
- Include About, History, Vision & Mission, Committee, and Flagship Event, with all required supplied content.
- Show **“Demo content — fictional organisation”** visibly. Use original Rantau UK branding and mock interactions without collecting real personal data.
- Meaningful AI use is mandatory. Hand-coding and refining AI output are allowed.
- Deploy through your own **free Vercel account**, keep the submitted URL live, and submit through the official form.
- Deadline from the recap: **14 December, 11:59 PM UK**. With 2026 as the planning year, this is **15 December 2026, 7:59 AM Singapore**. The last commit will be checked.
- Follow **@bpn.uke**, **@ames.officials**, and **@swarif.ai**; the recap says this is compulsory and checked in the form.

The posters disagree on several other dates and describe judging in two levels of detail. These conflicts are preserved in the context guide. No unresolved interpretation is presented as an organiser-confirmed ruling.

## Official links supplied by the organiser

- [Submission form](https://docs.google.com/forms/d/e/1FAIpQLSe4e4FQhxuiRm8XiygIANQi-SG0isrhXdZVVk7jslttDvzz5g/viewform)
- [Instagram information pack](https://www.instagram.com/p/Df9iaWVEekk/?img_index=1)

Both links were retained from the user-supplied briefing. Automated reading was unsuccessful on 4 December 2026, so current form fields, post contents, and any later updates remain unverified. No form was submitted and no account-follow action was performed.

## Credits

- Icons: [Streamline](https://streamlinehq.com) Freehand set, CC BY 4.0.
- Footer crowd walk adapted from Skiper UI (skiper39 CrowdCanvas).
- Type: Instrument Serif and Instrument Sans.
