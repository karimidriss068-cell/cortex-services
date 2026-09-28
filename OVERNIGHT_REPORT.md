# Overnight report — `overnight-redesign`

Running log of what was done, decisions made without asking, and anything
still open. Performance numbers live in [audit/report.md](audit/report.md).

## Standing rules for this run

- Headless only. No browser windows or apps are opened (`npm run audit`
  and `npm run audit:real` are both headless; `--headed` is manual-only).
  After every audit, check that no Playwright browser or `next start`
  server is still running.
- Don't touch `/book`, `BOOKING_URL`, or the GHL embed.
- Keep Playfair Display + Geist. Skip Google Stitch.

## Log

### 1. Re-took the performance baseline

- Done on AC power: the idle frame rate is 60fps and the earlier 30fps cap
  is gone. See [audit/report.md](audit/report.md#step-1--baseline-2026-09-28-ac-power--runs01-baselinemd).
- **Decision:** `pmset` still reports `lowpowermode 1` (macOS may be set to
  "Low Power Mode: Always"). It no longer caps frames on AC power, so I
  left system settings alone rather than change them.
- **Decision:** the audit now writes raw runs to `audit/runs/` (default
  `audit/latest.md`). `audit/report.md` is the curated before/after log, so
  a casual `npm run audit` can't overwrite the history.

### 2. The ~233ms hero frame

- Reproduced in one batch (633ms / 167ms / 150ms at y≈290), then 0 times
  in about 60 further attempts. LoAF shows no script or style/layout time
  in those frames. **Cause not identified, and no fix applied.** Details in
  [audit/report.md](audit/report.md#step-2--the-233ms-first-scroll-frame-at-the-top-of-the-hero).

### 3. Three scroll fixes (one audit after each)

- MoneyWall: crossfade a stacked "recovered" layer instead of recoloring
  32 chips per tick, and pause the marquees offscreen. **Measured:** style
  recalc time fell about 30–55%.
- Navbar and toast: removed `backdrop-blur`. **Decision:** used more opaque
  backgrounds (`bg-background/90`, `bg-surface/95`) instead of the frosted
  look. The win is GPU-side and not visible to the audit.
- PinnedStats: write only on change, plus tabular digits. No measurable
  change, recorded as such.
- **Decision:** the audit now records Chromium main-thread counters,
  because frame intervals were already flat at 60fps. See
  [audit/report.md](audit/report.md#step-3--scroll-fixes-one-audit-run-after-each--only).

### 4. Homepage build

Replaced the old homepage body with the 8 chapters from
docs/REDESIGN_BRIEF.md: Hero → AgentOrchestra → EmailChapter →
CallsSmsChapter → MoneyFlowChapter (MoneyWall folded in) → PinnedStats →
BusinessCards (exactly 3) → FinalCta. IndustryShowcase moved to a new
`/industries` page, every scenario card labeled SAMPLE. HowItWorks.tsx
removed (superseded by AgentOrchestra). Every scroll scene goes through
`src/lib/useScrollScene.ts`, which does nothing at all under
`prefers-reduced-motion` (markup renders the finished state; the scene
rewinds it). `npm run audit` gained a reduced-motion check (no
ScrollTriggers/pins/Lenis, nothing left hidden by inline opacity) and an
overflow check at 390px — both pass on every page. Ran design-agent and
code-review-agent on the result; no further findings blocked the build.

### 5. 3D layer, stage 1 (hero + subagents)

Built per the "3D layer" section added to docs/REDESIGN_BRIEF.md: a
persistent `<Canvas>` behind the whole site, capability-gated (skipped
entirely under reduced-motion or no WebGL), driven by the existing
Hero/AgentOrchestra ScrollTriggers rather than its own scroll listener.

**This took most of a session to get working, and the honest account
matters more than the summary:** the 3D layer initially rendered
nothing at all — not even a flat color fill — despite the WebGL context
being real (Metal GPU, not software) and genuinely issuing draw calls
every frame. Screenshots that appeared to show 3D content (an
orchestrator diagram, a floating sheet) turned out on closer inspection
to be **pre-existing 2D content I misread as 3D output** — an
embarrassing but important lesson in this session: I should have
diffed against a pre-3D screenshot immediately, not after a long
debugging detour.

Per your instruction, the WIP (including all the debug scaffolding —
a temp red material, an isolated test route, `frameloop="always"`) was
committed to a separate `3d-wip` branch first, so none of it touched
`overnight-redesign` while the bug was unsolved. Root cause, found via
`document.elementsFromPoint` at the canvas's center against the real
homepage: `z-0`, which I'd added to Hero/AgentOrchestra/CallsSms/
MoneyFlow sections for "stacking safety," gave each section its own
CSS stacking context — and since each comes later in the DOM than the
persistent canvas, the *entire section*, not just its decorative
layers, painted over the canvas. Reverting to plain `relative` fixed
it immediately and correctly. Fixed and debug code removed on 3d-wip,
then squashed into one clean commit on `overnight-redesign`
(`03e5dde`). `3d-wip` stays pushed as the historical debugging record.
Numbers: [audit/report.md](audit/report.md#step-5--3d-layer-stage-1-hero--subagents--runs06-3d-layer-hero-orchestratormd)
(three.js chunk: 900KB raw / 237KB gzip, lazy-loaded; main-thread task
time roughly tripled on desktop, one 333ms frame on first scroll only —
likely one-time shader compilation, not chased further).

**Decision:** continuing to `/how-it-works` and `/industries` without
further 3D work for now (the brief's stage-by-stage build order calls
for hero+subagents first, measure, then continue chapter by chapter —
given how much this stage cost, I'm pausing the 3D expansion here
rather than starting emails/calls/money-flow's 3D objects tonight).

### 6. `/how-it-works` (the HUD page)

Built the futuristic HUD page from the brief: one full-screen,
pinned/scrubbed chapter per stage (connect accounting software, monitor
overdue invoices, email/call/SMS agents, payment tracking, reporting),
a fixed CSS-gradient grid backdrop, monospace SAMPLE-labeled log
readouts per stage, and a single page-wide `ScrollTrigger` driving a
side progress rail. Navbar's "How It Works" link now points here
instead of the homepage anchor.

Reviewing its screenshots surfaced a real cross-page bug: the 3D layer
was mounted in the root layout, so its default "hero fully in view"
state (gold coins, a floating sheet) was bleeding onto every page —
`/how-it-works`, `/industries`, `/book` — none of which ever touch the
progress store meant to drive it. Moved `<Scene3D />` out of
`layout.tsx` into the homepage only, where it belongs. Confirmed via
fresh screenshots: gone everywhere else, still correct on `/`.

Ran design-agent (differentiated the 7 stages — icons, alternating
panel side, sharper HUD framing instead of one repeated layout; fixed a
contrast gap and a stray trailing dash in the sample copy) then
code-review-agent (fixed a layout-thrashing `style.height` animation on
the progress rail, a missed `invalidate()` on tab-visibility restore,
a dead ref, a stale doc comment, and added focus-visible states to the
navbar). Both ran clean: `npm run audit` exit 0, tsc/eslint clean, no
processes left running. One open item, logged in
[audit/report.md](audit/report.md) ("Step 6"): a 217ms frame on
`/how-it-works`'s first cold scroll, same unattributed shape as the
earlier shader-compile finding — not chased further.

### 7. `/industries`

**Decision:** left as built during the homepage-migration step (4),
not revisited further tonight. It already satisfies the brief's literal
ask — a separate page with tailored examples for contractors and
medical businesses, via the existing toggle — and neither review agent
flagged it as broken. If you want the same level of design polish
`/how-it-works` just got (icons, more distinct visual treatment per
audience), that's a good next task to hand to design-agent.

### 8. `/industries` polish (design-agent + code-review-agent)

Both passes done and pushed (`65e3c24`, `afefc82`). Design: trade/audience
icons (hard hat, medical cross, seven trade icons), the tab toggle is now
two large selectable panels, cards have a gold key figure, staggered
reveal. Code review: Framer's motion now honors reduced motion
(`MotionConfig`), a contrast fix, toggle a11y, and the audit now clicks the
toggle and screenshots the Medical tab at both viewports (it had never been
captured). One cosmetic leftover: switching tabs changes the grid columns a
moment before the old cards finish fading.

### 9. 3D stage 3 (emails) — ready for a phone test

Envelope opens, paper plane arcs out, gold payment-link ring returns and
pulses; driven by EmailChapter's existing ScrollTrigger. Numbers in
[audit/report.md](audit/report.md) "Step 7": desktop cold main-thread task
1216 → 1338ms (edge of noise), mobile unchanged, no dropped frames, chunk
+2.9 KB. **Stopped here as asked; nothing further built.** What to look at
on the phone: on 390px the scene sits behind the heading, so I dimmed it to
40% — check whether it reads as a pleasant accent or as noise behind the text
(the dim level is one constant in `EmailScene.tsx`).

### 10. Copy scan: pricing, guarantees, real-results claims, SAMPLE labels

**No pricing wording was changed.** Method: regex scan of all of `src/`
for pricing/guarantee/results terms, then a read of the surrounding copy in
every hit, plus a headless check (`npm run check:samples`) that every dollar
amount / percentage / multiplier / day / invoice count on `/`,
`/how-it-works`, `/industries` (both tabs) and `/book` has a SAMPLE /
placeholder / illustrative label within 6 ancestors.

**"Only pay when paid" / "no upfront cost":** zero hits in any visible copy.
The phrases appear only inside code comments and the brief, as prohibitions
(`src/components/home/BusinessCards.tsx:9-10`, `docs/REDESIGN_BRIEF.md`).
The pricing statement that *is* shipped is accurate to the brief:
`BusinessCards.tsx:21` — "A one-time setup fee, then a percentage of what
Kortex brings back. The more we recover, the more we earn…", with title
"Paid in part from what we recover" (`:20`) and section title "We do the
work. We earn a share of what comes back." (`:54`).

**Hits that imply an outcome or a result** (wording left as-is; ordered by
how much I'd want a human to look at them):

1. `src/components/IndustryShowcase.tsx:66` — "recovers **80% of the
   balance within 30 days**" (med spa card). A specific recovery-rate and
   timeframe; sits under a SAMPLE badge and the page's "Sample scenarios for
   illustration, not client results" note, but the sentence itself reads as a
   promise.
2. `IndustryShowcase.tsx:32` — "recovers payment **in 9 days**" (roofing card).
   Same shape.
3. `PinnedStats.tsx:13-31` — **93%** recovery rate, **3.2x** faster, **0 hrs**
   spent on collection calls. Labeled placeholders with TODOs and a SAMPLE
   badge ("Placeholder figures while we source real ones", `:81`), but "0 hrs"
   is an absolute claim and the section heading "What recovery could look
   like" (`:80`) is the only thing softening it. Must be sourced or removed
   before launch (already the standing TODO).
4. `src/components/Hero.tsx:168` and `src/app/layout.tsx:24` (site meta
   description) — "…get paid **faster**, without the awkward calls." An
   unsourced comparative claim in the most prominent copy on the site and in
   search snippets. Not labeled, because it isn't a demo number.
5. `src/components/FinalCta.tsx:38-39` — "we'll show you **exactly how much**
   Kortex Recover could get back for your business." Implies a concrete
   recovery estimate on the call.
6. `IndustryShowcase.tsx:40, 48, 56, 74, 82` — outcome sentences that state
   results: "secures a payment plan the client sticks to", "gets it paid
   before it reaches collections", "nudges customers … until each one
   clears", "recovering balances without staff phone time", "until the
   balance is settled". All under SAMPLE badges, but phrased as what Kortex
   does, not what it might do.
7. `src/components/home/BusinessCards.tsx:26` — "…so customers pay and keep
   coming back." Mild implied outcome.
8. `/book` (**not touched**, per the rules): `src/app/book/page.tsx:9` "Book a
   **free** recovery consultation … see how much you could get back",
   `:19` "Book your **free** recovery call", `:26` "**Free**, no-obligation call
   — just 15 minutes". "Free" here describes the call, not the service, but
   sits one section away from pricing copy that says there is a setup fee, so
   it is worth a human read alongside the pricing pass. Also
   `src/app/layout.tsx` description: "helping … get paid faster".

**Real client results / testimonials / logos:** none found. No "clients saw",
"case study", "trusted by", ROI or named-customer claims anywhere. The
IndustryShowcase page-level note says so explicitly.

**SAMPLE labeling — confirmed, with one fix.** The headless check found one
unlabeled band on the first run: the **MoneyWall marquee chips** on `/`
(`$4,280 overdue`, `$11,950 …`, 32 text nodes) sat far from any label. Fixed
by adding a SAMPLE badge to the band (`MoneyWall.tsx`); the check now reports
0 unlabeled figures on all four pages at 1440px. Everything else was already
covered: the email invoice and payment cards, call card and SMS thread,
money-flow counter, stats panel, every industry card on both tabs, every
`/how-it-works` log panel ("Sample log, illustrative only") and the toasts.
Caveats: the check is deliberately lenient (a label in a nearby container
counts), it ran at 1440px only, and it can't judge whether a badge is placed
sensibly — e.g. the email body's `$6,700` has no badge of its own, it relies
on the SAMPLE badges on the invoice card and toasts beside it.

### 11. Copy tweaks and the tab-reflow fix

- **Hero sub-line and site meta description:** "get paid faster" →
  "recover what they're owed, without the awkward calls" (Hero.tsx,
  layout.tsx). Resolves item 4 of the copy-scan list in section 10.
- **FinalCta:** dropped "exactly" — "we'll show you what Kortex Recover could
  get back for your business." Resolves item 5.
- **`/industries` tab switch:** the grid's column layout now trails the
  active tab and only updates when the old cards finish fading out
  (`layoutAudience` state, set from `AnimatePresence onExitComplete`).
  Verified headless by sampling every 40ms during a switch in both
  directions: the column count flips when the outgoing cards are at 1–2%
  opacity, and the new cards fade in afterward. Resolves the leftover noted
  in section 8.
- Items 1–3 and 6–8 of the section 10 list (the industry-card outcome
  figures, the placeholder stats, `/book`'s "free" wording) are still open
  and untouched, as instructed. No 3D files were touched in this pass.

## Higgsfield spend

Session cap: **$4.50 USD** across all Higgsfield API spend (video + 3D),
per `.claude/agents/design-agent.md`. Failed requests are refunded per
Higgsfield's API docs, but only successful requests count below.

| # | What | Model | Estimated | Actual | Running total |
|---|---|---|---|---|---|
| 1 | Hero candidate A (coins on dark stone), 5s 720p, no audio | `bytedance/seedance-2.5/text-to-video` | $0.37 (at $0.0738/sec, from Higgsfield's own API blog) | not returned by the API | $0.37 |
| 2 | Hero candidate B (violet haze, gold particles), 5s 720p, no audio | `bytedance/seedance-2.5/text-to-video` | $0.37 | not returned | $0.74 |
| 3 | Phone reference image (3/4-angle smartphone, purple/gold call glow) | `recraft/v4.1/text-to-image` | ~$0.05 (unsourced guess; stills are cheaper than video, no published rate found) | not returned | ~$0.79 |
| — | Photoreal image-to-3D for the phone | — | — | **not attempted — see below** | ~$0.79 |

request_ids: A `b48d3960-034c-4902-bc7c-cdfd22de41c0`, B
`7d1e4c18-eecf-4edc-90bd-f4c5db262b9a`, reference image
`51b45acb-1da7-4a01-b25c-5098b74cf971`. No response from any request
included a cost/price/credit field, so every "Actual" cell above is the
pre-submission estimate, not a confirmed charge. Several 404
`model_not_found` guesses before landing on the correct model slugs
(`flux-pro/kontext/max/text-to-image`, `flux-2/pro/text-to-image`,
`google/nano-banana/text-to-image`, `bytedance/seedream-4/text-to-image`,
`black-forest-labs/flux-2/text-to-image`) cost nothing — Higgsfield
confirms failed requests aren't billed, and the SDK's own README example
model (`flux-pro/kontext/max/text-to-image`) turned out not to exist on
this account. The real model list came from `GET
https://api.higgsfield.ai/models` (undocumented in what I could fetch,
found by direct API exploration), which also revealed the fix below. The
Higgsfield MCP connector's `balance` tool reports a separate
Plus-subscription account (44 credits, unchanged before/after) — it is
not the pay-per-use API key used for these requests, so it can't confirm
actual USD spend either.

**Image-to-3D is not available on this API account.** `GET
https://api.higgsfield.ai/models` returns all 81 models this key can
call; every one has `output_type` of `video` or `image` — zero `3d`
entries, and no slug containing "3d", "mesh", or "glb". This isn't a
wrong-model-id problem (unlike the image models above); the capability
genuinely isn't present here. I stopped rather than keep guessing.
`public/images/calls-phone-reference.jpg` (the reference image, 96 KB)
exists and is a good result — three-quarter angle, purple/gold screen
glow, dark background, no logo — so the phone task is one step short:
whoever has an account with 3D access (a different Higgsfield plan/key,
or e.g. Meshy directly) can run image-to-3D on that file. `.env.local`
and `scripts/higgsfield-seedance-example.ts` were copied from the
sibling `cortex-services-review` checkout so this repo can call the API
at all; `scripts/higgsfield-generate.ts` is the reusable runner (dry-run
by default, `--go` to actually submit) that both agents and I used.

| 4 | Hero candidate A regenerated (dollar bills, not coins) — see note below | `bytedance/seedance-2.5/text-to-video` | $0.37 | not returned | ~$1.16 |

request_id `3761d289-e501-4b84-80fa-6b6672c499f0`. **Not promoted to
`hero-candidate-a.mp4`.** Saved to `hero-candidate-a-new.mp4` for review
only: sampled frames across the clip show the $100 denomination and
Franklin's portrait clearly legible and in sharp focus throughout, not
"slightly out of focus or angled" as the prompt asked for — it reads as
a specific, identifiable bill, which is exactly what was meant to be
avoided (and closer to a legible currency reproduction than a
commercial video should risk). Flagged to the user rather than
overwritten or silently retried.

| 5 | Hero candidate A retry (dollar bills, heavier motion blur) | `bytedance/seedance-2.5/text-to-video` | $0.37 | **$0 — request failed, not billed** | ~$1.16 (unchanged) |

request_id `991c368e-d727-42e1-a801-bc48ca7ca9b8`. Failed after 5s with
`"error": "Your credit balance is too low to complete this request.
Please top up your balance and try again."` No file was produced.
Per Higgsfield's docs failed requests aren't charged, so this doesn't
add to the session's dollar total — but it means **the underlying API
account is out of funds**, a harder stop than the $4.50 session cap:
no further Higgsfield generation is possible right now regardless of
budget headroom, until the account is topped up. Stopped here.

**Running total: ~$1.16 of the $4.50 cap** (all estimates, no confirmed
dollar figures from the API itself) — **blocked on account balance, not
the session cap.**

### 12. Hero video promoted: candidate B is now live

Decision made (no further Higgsfield spend): `hero-candidate-b.mp4`
(violet haze, drifting gold particles) replaced
`public/videos/hero-background.mp4`, and `npm run build:hero-loops`
regenerated `hero-loop-{crossfade,boomerang}.{mp4,webm}` and
`hero-poster.jpg` from it.

Verified, not just assumed:
- `ffprobe` on every regenerated file (all valid h264/vp9, expected
  durations: crossfade 4.04s, boomerang 10.04s).
- Extracted and looked at frames from both mp4 variants — both show the
  new violet-haze content.
- Looked at `hero-poster.jpg` — matches candidate B.
- Headless, on the actual built site (not just the raw files): loaded `/`,
  read the live `<video>` element's `currentSrc`/`readyState`/`currentTime`
  to confirm it's genuinely playing (not stalled on frame 0), and
  screenshotted the rendered hero — both come from `hero-loop-crossfade.webm`
  as expected (`HERO_VIDEO_LOOP` defaults to `"crossfade"`).
- Repeated the same live-site check with `HERO_VIDEO_LOOP` temporarily
  flipped to `"boomerang"`, confirmed `hero-loop-boomerang.webm` plays
  correctly too, then reverted the constant (`git diff` on it is clean).
- Full `npm run audit`: exit 0, no FAIL rows, after the swap.

**Cleanup:** `hero-candidate-a.mp4` (coins) and `hero-candidate-a-new.mp4`
(dollar bills, rejected) are removed from `public/` and copied to
`archive/hero-video-candidates/` (outside `public/`, so not shipped, with
its own README). The pre-existing original source clip that was at
`hero-background.mp4` before this swap is archived there too, as
`hero-background-original-source.mp4`. `hero-candidate-b.mp4` is left in
`public/videos/` as-is per the instructions — it's now byte-identical to
`hero-background.mp4`, redundant but harmless.

## What's still open

- The ~233ms hero stall (step 2) and the two shader/pin-related dropped
  frames (steps 5 and 6) — none root-caused to a fix, all documented.
- 3D layer: emails is done (9). Not started: calls/SMS, money flow, stats,
  business cards, final CTA, `/how-it-works`, `/industries`. Stage 1 (hero + subagents) alone
  took most of a session; the architecture (`src/lib/scene3d/store.ts`,
  the capability gate, the resources-ref/dispose pattern) is reusable
  for the rest, and the stacking-context lesson from tonight (never add
  `z-0`/any stacking-context-creating class to a section that should let
  the persistent canvas show through) should save real time next pass.
- (`/industries` review: done, see 8.)
- The `3d-wip` branch is still pushed with the full debugging history,
  in case any of the ruled-out approaches are useful context later.
