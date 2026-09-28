# Scroll performance log

Curated before/after record for the redesign. Each measurement links to its
raw run in [runs/](runs/). All runs use `npm run audit:real`: headless
Chromium (new headless mode, real Metal GPU — not SwiftShader), autoplay
allowed with the hero video verified playing, a constant-speed scroll
gesture synthesized through CDP (so it goes through Lenis), and frame
intervals measured with `requestAnimationFrame`. Desktop is 1440×900
mouse-wheel at 1200px/s; mobile is 390×844 touch at 900px/s with 4× CPU
throttling. "Dropped" = frames longer than 1.5× the median refresh interval.
Cold = first scroll after load; warm = scrolling back up.

## What these numbers can and cannot tell us

**Can:** show main-thread cost from our own animation code while the page
scrolls: script, style, layout and paint work per frame from
GSAP/ScrollTrigger, Lenis and React, with Long Animation Frame (LoAF)
entries naming the scripts behind slow frames. Before/after comparisons of
the same page on the same machine state are meaningful.

**Cannot:** show what a visitor actually sees. Headless has no display, so
frames are paced by Chromium's internal 60Hz timer, not the monitor's vsync
(no 120Hz ProMotion). Compositor/GPU presentation stalls are mostly
invisible to `requestAnimationFrame`. CPU throttling approximates a phone's
main thread but not its GPU, thermals or Safari engine, and iOS Safari is
untested. Host power state also leaks in: see the 30fps note under Step 1.
A clean result here means "our code isn't the bottleneck", not "smooth on
every device". Confirming the latter needs a real-device check.

## Step 1 — Baseline (2026-09-28, AC power) — [runs/01-baseline.md](runs/01-baseline.md)

The earlier 30fps cap is gone. The Mac is on AC power, and the idle frame
interval before scrolling is **16.7ms (60fps)**; the previous run (on
battery) idled at 33.3ms. Note: `pmset` still reports the `lowpowermode`
flag as 1. On AC power macOS doesn't throttle frame delivery, so the flag
no longer matters here, but the report prints it for the record.

| Page @ viewport | Pass | Frames | Median | p95 | p99 | Max | Dropped | >50ms |
|---|---|---|---|---|---|---|---|---|
| `/` desktop | cold | 248 | 16.7 | 16.7 | 16.8 | 16.8 | 0 | 0 |
| `/` desktop | warm | 246 | 16.7 | 16.7 | 16.8 | 16.8 | 0 | 0 |
| `/` mobile | cold | 393 | 16.7 | 16.7 | 16.8 | 33.3 | 1 (hero) | 0 |
| `/` mobile | warm | 392 | 16.7 | 16.7 | 16.8 | 16.8 | 0 | 0 |
| `/book` desktop | cold/warm | 27/25 | 16.6/16.7 | 16.8/16.7 | — | 16.8 | 0 | 0 |
| `/book` mobile | cold/warm | 29/25 | 16.7 | 16.7 | — | 16.8 | 0 | 0 |

`/book` fits in one screen at both widths, so its frames are idle frames.

The replaced run (Low Power Mode on battery, capped at 30fps) had `/`
desktop cold at median 33.3ms, max 233.2ms, 1 frame over 50ms. Those
numbers are superseded and kept only in git history.

## Step 2 — The ~233ms first-scroll frame at the top of the hero

**Result: reproduced once, then never again. Cause not identified. No fix
applied.**

What was tried (a throwaway repro script: headless, same launch flags as
the audit, fresh browser context per load, first scroll gesture of 900px
from the top):

| Setup | Loads | Frames > 25ms |
|---|---|---|
| Scroll 2.5s after `networkidle` (audit timing), desktop | 10 | 0 |
| Scroll 300ms after `networkidle`, desktop, first batch | 6 | **2 loads**: 633ms + 167ms, and 150ms, at y≈285–293 |
| Scroll 1.0s / 1.6s after `networkidle`, desktop | 12 | 0 |
| Mobile (4× throttle), scroll at 1.0s / 2.5s | 12 | one 33ms frame each time (a single dropped frame, not a stall) |
| Fresh browser *process* per load, scroll at 300ms, with each suspect disabled in turn: none / headline blur / hero video / particle canvas | 24 | 0 |
| Original 300ms setup repeated, 4 batches | 16 | 0 |
| Same, with a Chrome performance trace recording | 9 | 0 |

What the one reproduction showed: the slow frames were in the same place
as the original 233ms frame (y≈260–290, top of the hero), and only in the
first two loads after the server and browser started. LoAF attributed
**no script time and no style/layout time** to them. The whole frame was
spent before rendering even began, in work that wasn't our JavaScript. So
it wasn't GSAP, ScrollTrigger, Lenis, the canvas loop or a React render.
That fits a host- or browser-level stall (process start-up,
GPU/decoder initialization, or the OS descheduling the renderer on a
machine that had just been plugged in at 10% battery). But the evidence
isn't strong enough to pick one, and turning off each page-level suspect
(blur, video, canvas) didn't change anything, because the baseline itself
stopped reproducing.

I didn't ship a speculative fix. If it shows up again in a later audit run,
the report will now carry the LoAF details for it.

## Step 3 — Scroll fixes (one audit run after each, `/` only)

The Step 1 frame intervals were already flat at 60fps with 0 dropped frames
on desktop, so they can't show these fixes. The audit now also records
Chromium's own main-thread counters for each pass (CDP
`Performance.getMetrics`): total task time, style recalc time/count, and
layout time/count. I took the baseline twice to see the noise, which is
about 5–15% between identical runs.

Style recalc ms / count per pass:

| Run | desktop cold | desktop warm | mobile cold | mobile warm |
|---|---|---|---|---|
| Baseline A — [02](runs/02-baseline-metrics.md) | 82 / 555 | 66 / 492 | 149 / 758 | 137 / 697 |
| Baseline B — [02b](runs/02b-baseline-metrics-repeat.md) | 84 / 553 | 75 / 495 | 172 / 759 | 129 / 697 |
| + MoneyWall fix — [03](runs/03-fix-moneywall.md) | **60 / 452** | **38 / 298** | **90 / 555** | **60 / 364** |
| + backdrop-blur fix — [04](runs/04-fix-backdrop-blur.md) | 56 / 454 | 35 / 297 | 73 / 556 | 42 / 365 |
| + PinnedStats fix — [05](runs/05-fix-pinnedstats.md) | 57 / 457 | 32 / 296 | 79 / 557 | 64 / 364 |

Total main-thread task ms per pass:

| Run | desktop cold | desktop warm | mobile cold | mobile warm |
|---|---|---|---|---|
| Baseline A / B | 411 / 426 | 386 / 412 | 698 / 739 | 601 / 601 |
| + MoneyWall | 383 | 319 | 571 | 418 |
| + backdrop-blur | 353 | 284 | 494 | 340 |
| + PinnedStats | 361 | 267 | 499 | 462 |

Frame intervals in every run stayed at median 16.7ms with 0 frames over
50ms (mobile had a single 33ms frame in run 03).

What each fix did:

1. **MoneyWall per-frame color writes: a clear, measured win.** Every scroll
   tick used to set an interpolated `--wall-color` on the band, which
   restyled and repainted all 32 chips. Now a gold "recovered" copy of each
   row is stacked on the overdue row and only its opacity is scrubbed. The
   marquees also pause while the band is offscreen. Style recalc count fell
   about 20–47% and style time fell about 30–55% across all four passes,
   well outside the noise.
2. **backdrop-blur on the sticky navbar and toast: justified by the code,
   not measured.** Task time fell a bit further, but that's within the
   noise. `backdrop-filter` on a surface fixed over moving content costs
   mostly GPU compositing time, which none of these counters capture.
3. **PinnedStats rewriting its numbers every tick: no measurable change.**
   It now writes only when the displayed string changes, and the digits
   use tabular figures so widths don't shift. The numbers above are
   unchanged within noise: the pinned count-up wasn't a significant share
   of the page's cost. I kept it because it's correct and costs nothing.
   The mobile-warm uptick in run 05 (64 vs 42) is noise; the counts are
   identical.

## Step 5 — 3D layer, stage 1 (hero + subagents) — [runs/06-3d-layer-hero-orchestrator.md](runs/06-3d-layer-hero-orchestrator.md)

Persistent `<Canvas>` (three + @react-three/fiber + @react-three/drei) added
behind the whole page: HeroCoins (a coin stack + invoice sheets that dissolve
into particles) and OrchestratorOrb (a glowing orb + 5 orbiting agents +
beams) for the hero and subagents chapters, per the "3D layer" section of
docs/REDESIGN_BRIEF.md. Full details, including a rendering bug that cost
most of this session (found and fixed), are in `OVERNIGHT_REPORT.md`.

Bundle size (from `npm run audit`'s headless build): the three.js chunk is
**900 KB raw / 237 KB gzip**, lazy-loaded via `next/dynamic(ssr:false)` and
only fetched when a client's capability check passes — a reduced-motion or
no-WebGL visitor downloads none of it.

Frame intervals on `/`, desktop, before vs. after adding the 3D layer:

| | Main-thread task ms | Style ms/count | Layout ms/count | Dropped |
|---|---|---|---|---|
| Before (2D only) — [04](runs/04-fix-backdrop-blur.md) | 353 | 56 / 454 | 14 / 62 | 0 |
| After (+3D) — [06](runs/06-3d-layer-hero-orchestrator.md) | 1137 | 75 / 687 | 37 / 191 | 1 (333ms) |

Main-thread cost roughly tripled, as expected for a real WebGL scene with
lighting and materials. One dropped frame (333ms, in the emails chapter, no
script/style/layout time attributed by LoAF) appeared on the first cold
scroll only, not on the warm pass — the likely cause is one-time WebGL
shader compilation the first time a given material actually comes into
view, which real browsers typically hide by pre-warming shaders or spreading
the cost; not chased further this session given the time already spent on
the rendering bug itself. Mobile (lite tier: fewer coins/particles, capped
DPR) showed two small 33ms frames on cold scroll only, nothing on warm.

Per the usual caveat: this is headless, so it shows our own code's
main-thread cost, not what a real device's GPU/compositor/thermals would
do — real-device profiling is still worth doing before launch, especially
for the shader-compile stall above.

## Step 6 — Code review: 3D layer + `/how-it-works` (2026-09-28, AC power)

First code-review pass on the persistent 3D layer (src/lib/scene3d/,
src/components/scene3d/) and the new `/how-it-works` HUD page. `tsc
--noEmit` and `eslint src` were clean before and after. Bundle size
unchanged (three.js chunk still 900.2 KB raw / 237.3 KB gzip, lazy via
`next/dynamic(ssr:false)`).

Fixed (none perf-regressing, one perf-hardening):
- `ProgressRail.tsx` animated the fill bar via `style.height`, a
  layout-triggering property — the brief explicitly calls this out as a
  common jank cause. Switched to `transform: scaleY()` with
  `transform-origin: top` (compositor-only). Low real-world impact here
  (a 1px-wide, out-of-flow, fixed element with no layout siblings) but
  worth fixing on principle and consistency with the rest of the site.
- `SceneCanvasInner.tsx`'s `VisibilityGate` set `frameloop` back to
  `"demand"` on tab-return but never called `invalidate()`, so the canvas
  could sit on a stale frame after a bfcache restore until the next scroll
  tick. Added one `invalidate()` call on visibility restore.
- Dead `instRef` in `HeroCoins.tsx` (assigned, never read) removed.
- Stale doc comment in `Scene3D.tsx` claiming it's mounted in the root
  layout (it's homepage-only, deliberately, per the earlier "leaked hero
  progress onto every page" fix) corrected to match `src/app/page.tsx`.
- Missing `focus-visible` styles on `Navbar.tsx`'s nav links, logo link and
  booking CTA (relied on browser-default outline, which doesn't read
  cleanly against the dark theme) — added themed focus rings.

Verified, not changed: `HeroCoins`/`OrchestratorOrb` only read
`getProgress()`, never create their own ScrollTrigger/scroll listener;
`useScrollScene` creates zero tweens/ScrollTriggers under
`prefers-reduced-motion` (confirmed by `npm run audit`'s reduced-motion
table: 0 ScrollTriggers/pins on both `/` and `/how-it-works`, desktop and
mobile); `computeSceneCapability()` disables under reduced-motion and
no-WebGL, is a real client-only check (the `useEffect`+`useState` instead
of a lazy initializer is required — a lazy initializer would run the
WebGL probe during the client's hydration render itself, before it's
diffed against the server's always-disabled output, producing a
mismatch); DPR is capped and applied (1.5 desktop / 1.25 mobile, passed
through to `<Canvas dpr={dpr}>`); disposal of all `new THREE.X()`
geometries/materials in `HeroCoins`/`OrchestratorOrb` is complete and
fires via the resources-ref pattern; the `invalidate()`-from-`useFrame`
pattern in both components is gated on `chapterOpacity`/`solidOpacity`/
`settling` and stops once a chapter is fully off-screen and finished
easing — it does not free-run when a chapter's progress is stuck exactly
at a boundary (opacity is genuinely 0 there by construction); the
continuous animation while a chapter *is* on screen (orb pulse, coin bob)
matches the brief's own sanctioned pattern (e.g. the Final CTA's
"continuous rotation… paused under reduced motion/offscreen").

Frame intervals, before vs. after this review's fixes (headless,
`--skip-build`, same machine state):

| | / desktop cold dropped | / mobile cold dropped | /how-it-works desktop cold dropped |
|---|---|---|---|
| Before this pass | 0 | 2 (max 166.6ms) | not yet built when Step 5 ran |
| After this pass | 0 | 0 | 1 (max 216.7ms) |

The `/ mobile` cold-dropped-frame count moving from 2 to 0 between the two
audit runs in this session is very likely run-to-run noise (nothing in
this pass's fixes touches the hero/orchestrator per-frame cost) rather
than a real effect of the `ProgressRail`/`VisibilityGate` changes, which
don't run on `/` at all.

New finding, not fixed: `/how-it-works` desktop cold shows one 217ms
dropped frame in the first ("connect") stage, with no script/style/layout
time attributed by the LoAF API — consistent with the same category of
one-time, cold-only cost already documented in Step 5 for the 3D layer's
shader compilation (there: 333ms in the emails chapter). Here the more
likely cause is GSAP ScrollTrigger's pin engaging for the first time
(inserting a pin-spacer forces a one-time layout/paint), since all seven
`StageChapter` pins are built on mount but each only pays its
engage-the-pin cost the first time the user scrolls into it. It appears on
cold scroll only (not warm), affects one frame out of ~810, and follows
the same "real, but not chased further this session" precedent set in
Step 5. Next step if picked up: profile with Chrome DevTools' Performance
panel (not headless) on the `connect` section's pin boundary specifically,
and consider whether staggering `ScrollTrigger.create` calls (e.g. via
`ScrollTrigger.batch` or building each stage's trigger lazily as the
previous one nears its end) spreads that one-time cost instead of paying
it at the exact moment of first pin engagement.

## 2026-09-28 /industries code review

- `npm run audit` exits 0; new step clicks the `button[aria-pressed="false"]` toggle on /industries and screenshots `industries-<viewport>-medical-{a,b,c}.png` with the same overflow check. No overflow on either tab at 1440px or 390px.
- `npm run audit:real --pages=/industries` (headless, 60fps idle): desktop cold 0 dropped / max 16.8ms, task 80ms, style 11ms/46, layout 0ms/2. Mobile (4x CPU) cold 1 dropped / max 33.3ms, task 77ms, style 8ms/47, layout 0ms/2. No frames over 50ms.
- Fixes: inactive toggle blurb contrast (muted/70 was ~4.1:1, now full muted 6.98-7.4:1), focus-visible outline on toggles, `<p>` inside `<button>` replaced with span, aria-controls/role=group on the examples region, Framer wrapped in MotionConfig reducedMotion="user".

## Step 7 — 3D stage 3 (emails: envelope + paper plane) — before [07](runs/07-before-email3d.md), after [08](runs/08-after-email3d.md)

New `EmailScene` (src/components/scene3d/EmailScene.tsx): a glass envelope
whose flap opens, a paper plane that arcs out across the top of the screen,
and a gold payment-link ring that returns and pulses. Driven by
`getProgress("email")`, written by EmailChapter's existing pinned
ScrollTrigger. Every value is a pure function of progress (no easing state),
so a scroll jump past the chapter can't strand anything mid-fade; the only
self-invalidating loop is the payment-link pulse, and only while it is
visible. On phones the scene is dimmed to 40% because it sits behind the
heading text. Lite tier (mobile/coarse pointer) drops the point light and
uses lower-poly geometry.

`/`, headless, real GPU (AC power), same machine state:

| | Desktop cold task ms | Style ms/count | Layout ms/count | Dropped | Mobile cold task ms | Dropped |
|---|---|---|---|---|---|---|
| Before | 1216 | 84 / 710 | 38 / 204 | 0 | 1030 | 0 (warm: 1 × 50ms) |
| After | 1338 | 97 / 709 | 38 / 206 | 0 | 1030 | 0 (warm: 0) |

Desktop main-thread task is about 10% higher, which is at the edge of
run-to-run noise (baselines repeat within roughly 5–15%); style and layout
counts are unchanged, so the added cost is script/render work for the extra
meshes. Mobile is unchanged. No dropped frames in either viewport, cold or
warm. Bundle: the three.js chunk didn't grow meaningfully (the scene is a
few KB of our own code on top of the existing lazy chunk).

Caveats, as always: headless can't show real GPU or phone behavior. The
envelope, plane and ring are drawn on the real GPU in this run, but frame
pacing here is a 60Hz timer, not a phone's compositor. The scene has only
been eyeballed in headless screenshots at 1440px and 390px; it needs a look
on a real phone (dimming level, whether the envelope behind the heading
reads as a nice accent or as noise).
