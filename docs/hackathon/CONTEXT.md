# Complete hackathon context

Compiled: **4 December 2026**, for the team working in `AtifAsrul/rantau-wth2eb`.

## 1. What this reference pack represents

This is a compilation of materials supplied in the project chat, not a new organiser announcement. The source pack consists of:

| ID | Source | Preserved copy |
|---|---|---|
| S1 | “WEB ’26 VIRTUAL HACKATHON — BRIEFING RECAP” message | [Verbatim text](sources/briefing-recap.md) |
| S2 | Original `content.json`, version 2.1 — 26 Nov 2026 | [Unmodified JSON](../../content.json) |
| S3 | Poster 1: Key dates | [Image](sources/images/01-key-dates.png) |
| S4 | Poster 2: The challenge | [Image](sources/images/02-the-challenge.png) |
| S5 | Poster 3: Judging, weighted rubric | [Image](sources/images/03-judging-weighted.png) |
| S6 | Poster 4: Virtual Hackathon WEB ’26 overview | [Image](sources/images/04-hackathon-overview.png) |
| S7 | Poster 5: The challenge and alternate key dates | [Image](sources/images/05-challenge-alternate-dates.png) |
| S8 | Poster 6: How you’ll be judged, prizes, contact | [Image](sources/images/06-judging-prizes-contact.png) |

[Poster transcriptions](sources/poster-transcripts.md) make the images searchable. The original images preserve visual details and any small text.

Instructions inside the JSON and posters are recorded as competition/site requirements. They do not authorise actions such as following accounts, contacting organisers, purchasing tickets, collecting data, or submitting the project. The current user request authorises compiling and publishing this repository context.

### Working interpretation of overlapping sources

- Use S2 for the fictional organisation’s exact copy, data, and explicit content rules.
- Use S1 for the explicit submission time, sponsor follows, responsiveness, frontend-only scope, and last-commit requirement.
- Use S3–S8 for additional competition context and preserve their disagreements.
- These are team working choices, not an official precedence order. The supplied material does not establish which poster supersedes which.
- The recap does not explicitly state a deadline year. Planning uses **2026**, supported by the content pack’s dated version and WEB ’26 context.
- No external research is needed to invent Rantau UK facts: the organisers provide a fictional sandbox brief. Do not substitute facts about real organisations.

## 2. Event, organisers, participants, and purpose

- **Event:** WEB ’26 Virtual Hackathon.
- **Organiser/collaboration:** Badan Perhubungan Negara UK & EIRE (BPN UK & EIRE), collaborating with the Association of Malaysian Engineers. Another poster expands the association name as “Association of Malaysian Engineers and Students”; preserve this wording difference rather than assuming an official full name. AMES and Swarif branding appears in the materials.
- **Audience:** open to everyone, especially the Malaysian community in the UK; beginners are welcome and no coding experience is required (S6).
- **Team size:** solo or teams of up to **4** (S6).
- **Challenge:** use AI to build a landing page for Rantau UK, a fictional Malaysian community network invented for the competition.
- **Possible adoption:** the winning website’s design and source code may be adopted and further developed into the official BPN website, with content and modifications tailored to BPN’s needs (S4/S6). This is a stated possibility, not a guarantee or a complete licence agreement.
- **Prizes:** to be announced later; no amounts or categories are supplied (S8).
- **Registration:** overview posters direct participants to a QR code to join the WEB ’26 WhatsApp group, where registration instructions and further details are shared. The screenshots preserve the QR code; its destination has not been decoded or verified here.
- **Questions:** poster 6 names project director **Firas**, **+44 7762 413580**. This is a transcription of the supplied poster, not independently verified current contact information. No contact was made.

## 3. Mandatory competition requirements

| Requirement | Details | Source |
|---|---|---|
| Single landing page | One landing website for Rantau UK; five named sections | S4, S7 |
| Five sections | About; History; Vision & Mission; Committee; Flagship Event | S2, S4, S7 |
| Content completeness | All required supplied content must be included; recap says ALL content in `contents.json` | S1, S2 |
| Responsive | Work properly across screen sizes, including desktop and mobile | S1, S5 |
| Frontend only | No backend or database is required; JSON specifies mock interactions and no real personal data collection/storage | S1, S2 |
| Meaningful AI use | At least one AI tool used meaningfully; tools named as examples include Claude, ChatGPT, v0, Cursor, and Lovable | S4, S7 |
| Coding allowed | Hand-coding and refining AI-generated output are allowed | S4, S7 |
| Deployment | Publish through the participant’s own free Vercel account; submit the live URL | S4, S7 |
| Live site | Submitted website must be successfully deployed and accessible | S1 |
| Deadline | 14 December, 11:59 PM UK, through the official submission form | S1 |
| Commit cutoff | Last commit will be checked; no precise branch, commit-selection, or post-deadline edit policy is supplied | S1 |
| Sponsor follows | Follow @bpn.uke, @ames.officials, @swarif.ai; compulsory and checked in form | S1 |
| Creative design | Creative animation/design encouraged, with optimisation | S1 |

The real sponsor follows are participant tasks. They do not override the demo website’s rule to use `#` for fictional social links or its prohibition on real-organisation links.

## 4. Dates, time zones, and conflicts

### Deadline to plan around

**14 December 2026, 23:59 Europe/London (GMT, UTC+00:00)**, based on the recap and the planning-year interpretation above.

Equivalent: **15 December 2026, 07:59 Asia/Singapore (UTC+08:00)**. Submit before the deadline and keep the deployed build aligned with the intended final commit. No organiser-specified safety buffer is given; allowing time for deployment/form issues is a team recommendation.

### All supplied date variants

| Milestone | Poster 1 / S3 | Poster 5 / S7 | Recap / S1 |
|---|---|---|---|
| Registration | 12–30 November | 12–20 November | Not specified |
| Opening / launch / brief | 1 December: opening ceremony & brief released, 8 AM UK | 12 November: launch & brief released | Refers to “today’s briefing”; calendar date not included |
| Building period | 2–14 December | 7–14 December | Not specified |
| Submission deadline | 14 December | 14 December | 14 December, 11:59 PM UK |
| Judging | 15–24 December | 15–20 December | Not specified |
| Winners | 24 December: winners & closing ceremony | 24 December: winners & prizes announced | Not specified |

The posters do not print a year beside each milestone. Table entries retain their stated day/month; using 2026 is an interpretation. Do not silently treat registration, launch, building start, or judging-end dates as resolved. Both poster sets agree on the submission day and winners’ day.

### Different event calendar

**Festival Rantau 2027** is the fictional organisation’s flagship event, not the hackathon. Its dates are **12–13 June 2027**, 11:00–21:00 both days, in Europe/London. These dates are in British Summer Time; do not use the December GMT offset for festival conversions.

## 5. Judging criteria

### Detailed weighted rubric (S5)

| Criterion | Weight | What is assessed |
|---|---:|---|
| Visual Design & Creativity | 25% | Overall visual appeal/aesthetics; creativity/originality; typography, colour palette, layout; consistency |
| User Experience (UX) & Navigation | 20% | Ease of navigation; clear information hierarchy; intuitive/user-friendly interface; accessibility/readability |
| Functionality & Responsiveness | 20% | Features work as intended; desktop/mobile responsiveness; smooth interactions/transitions; no major bugs/broken elements |
| Brief Requirements & Content | 20% | All five sections; clear information; relevance to Rantau UK; fulfilment of brief |
| Website Performance (Google Lighthouse) | 15% | Performance, Accessibility, Best Practices, and SEO scores |
| **Total** | **100%** | |

No minimum Lighthouse score, scoring formula across its four categories, prescribed device/network profile, or mandatory testing tool version is supplied.

### Alternate qualitative rubric (S8)

- **Creativity & design:** how original and polished the site looks.
- **Completeness:** all five required sections present and well-built.
- **Effective use of AI:** how AI tools were used in the build.
- **Technical execution:** the site works and deploys cleanly on Vercel.

S8 gives no percentages. Do not assign it invented weights or merge it into a sixth weighted category. Meaningful AI use is independently mandatory; documenting actual use is a team recommendation.

## 6. Content pack and fictional-content safeguards

The complete, unmodified source is [content.json](../../content.json), version **2.1 — 26 Nov 2026**. The recap says `contents.json`, but the supplied file is **`content.json`**. Do not assume there are two different packs or create diverging copies.

### Explicit JSON rules

1. Rantau UK, its people, history, figures, venues, and contact details are fictional. Do not present them as real.
2. Display **“Demo content — fictional organisation”** visibly.
3. Use English. Malay words in the content, such as kampung, gotong-royong, and Jalan Makan, can remain. No language toggle is required.
4. No backend is needed. Ticket, join, volunteer, and stall buttons can scroll, open mock forms, or show a success message.
5. Do not collect or store real personal data. A mock success message must not imply a real purchase, membership, or application.
6. Use `#` for all social media links. Do not link to real accounts, real ticketing websites, or real organisations.
7. Riverside Fields is fictional. Use a venue illustration or placeholder, not a map of a real location.
8. Design an original Rantau UK logo. Do not use the real BPN UK name/logo, official crests, or the Jata Negara as site branding.
9. Image/avatar prompts are suggestions. Original work, AI-generated imagery, or royalty-free stock can be used.
10. Dates and times use Europe/London.

Archiving organiser posters in this team repository is distinct from using their logos as the fictional website’s branding. No asset rights beyond the supplied task are asserted by this documentation.

### Content overview

| Section | Core content |
|---|---|
| About | Names, founding/base, tagline, name meaning, summary, description, 5 facts, 7 chapters, 2 hero CTAs |
| History | Introduction and 8 milestones, 1998–2026 |
| Vision & Mission | Both statements, 4 commitments, 3 values with meanings |
| Committee | 2025–2027 term, intro, 8 members with names, roles, hometowns, UK bases, bios, quotes |
| Flagship Event | Festival Rantau 2027; edition, dates/hours/venue, description, 4 past-event figures, 5 highlights, 11 programme items across 2 days, 4 ticket types, 3 CTAs |
| Supporting content | Contact details, 4 fictional social handles, supplied footer |
| Explicit optional extras | 2 testimonials and 4 get-involved cards |
| Optional creative guidance | Tone, motifs, avoid list, palette ideas, image/avatar prompts, icon hints |

The [content inventory](CONTENT-INVENTORY.md) gives precise field coverage. Metadata such as `_rules`, `_section`, image prompts, and optional palette suggestions guides implementation; it is not ordinary public-facing body copy.

### Optional-content ambiguity

S1 says to include **ALL** content, while S2 explicitly marks `optional_extras` “Not required” and brand suggestions optional. Working team recommendation: include the testimonials and involvement cards to minimise completeness risk; treat creative prompts, metadata, and palette ideas as guidance. This recommendation is not an organiser clarification.

## 7. Brand guidance supplied, not a fixed design

- **Tone:** warm, welcoming, proudly Malaysian, a little playful, never bureaucratic; English with Malay words used naturally.
- **Suggested motifs:** songket/batik geometry; wau; bunga raya/hibiscus; kampung house roofs; Jalur Gemilang colours used sparingly.
- **Avoid:** official crests/Jata Negara, government seals, real BPN UK name/logo, stereotypes.
- **Optional palette:** navy `#0B1033`; yellow `#F5C400`; red `#B4182D`; off-white `#F5F6FA`.
- The neon/navy/red styling of the competition posters is not stated to be a mandatory website style.
- No website framework, animation library, font family, component system, or additional design direction has been selected by the team in this context pack.

## 8. Submission and operational guidance

Official supplied links:

- [Submission form](https://docs.google.com/forms/d/e/1FAIpQLSe4e4FQhxuiRm8XiygIANQi-SG0isrhXdZVVk7jslttDvzz5g/viewform)
- [Information pack on Instagram](https://www.instagram.com/p/Df9iaWVEekk/?img_index=1)

An automated attempt to read both links on **4 December 2026** failed. They are source references, not independently verified current instructions. Exact form questions, repository-access requirements, requested proof of follows, and any extra deliverables are unknown. The supplied materials explicitly require the live website link; they do not establish whether the form additionally asks for a source repository, AI-use explanation, screenshots, or team details.

Team recommendations (not additional organiser rules):

- Inspect the form early without submitting it, then list its actual required fields.
- Record the final Git SHA, live URL, deployment status, and submission confirmation.
- Check the production URL on desktop/mobile and after a hard refresh.
- Measure Lighthouse on the deployed build and keep the report and testing conditions.
- Verify anchors and keyboard navigation, readable contrast, image alternatives, and reduced-motion behaviour.
- Optimise image sizes, font loading, and animation cost; reserve media dimensions to reduce layout movement.
- Record actual AI assistance with tools, tasks, human edits, and validation; do not claim work that was not done.

Use the [checklist](CHECKLIST.md) for execution and [team handoff](TEAM-HANDOFF.md) for decisions and evidence.

## 9. Unresolved questions and missing information

- Which registration, launch, building-start, and judging-end schedule applies?
- Which judging description is final, and how are Lighthouse categories combined?
- Does the latest “ALL content” instruction supersede the JSON’s optional extras label?
- Which form fields, proofs, and source-access requirements are currently mandatory?
- Which branch/commit is checked, and how are commits after the cutoff treated?
- Which team member/account should own the free Vercel deployment and final submission?
- What are the final prizes and any further reuse/licensing terms for winning work?

None of these has been answered by the supplied material. Keep them visible rather than inventing answers. No sponsor follows, WhatsApp registration, organiser contact, website deployment, or hackathon submission has been completed as part of compiling this pack.
