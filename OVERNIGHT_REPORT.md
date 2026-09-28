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

## What's still open

- The ~233ms hero stall (step 2) and the two shader/pin-related dropped
  frames (steps 5 and 6) — none root-caused to a fix, all documented.
- 3D layer stages 2–8 (emails, calls/SMS, money flow, stats, business
  cards, final CTA, `/how-it-works`, `/industries`) from the brief's "3D
  layer" object list — not started. Stage 1 (hero + subagents) alone
  took most of a session; the architecture (`src/lib/scene3d/store.ts`,
  the capability gate, the resources-ref/dispose pattern) is reusable
  for the rest, and the stacking-context lesson from tonight (never add
  `z-0`/any stacking-context-creating class to a section that should let
  the persistent canvas show through) should save real time next pass.
- `/industries` hasn't had a dedicated design/code-review pass.
- The `3d-wip` branch is still pushed with the full debugging history,
  in case any of the ruled-out approaches are useful context later.
