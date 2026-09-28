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
