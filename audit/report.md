# Audit report

Generated: 2026-09-28T13:53:22.588Z

Mode: **real** — headless (new headless mode) Chromium 153.0.8010.12, autoplay allowed, steady synthesized scroll (desktop: mouse wheel @ 1200px/s; mobile: touch @ 900px/s with 4x CPU throttling). Host: Apple M5, darwin 25.3.0.

Columns: frame intervals measured with requestAnimationFrame during the scroll. "Dropped" = frames longer than 1.5x the median (the display refresh interval). Cold = first scroll after load; warm = scrolling back up the same page.

Machine state: on battery, Low Power Mode **ON**. Idle frame interval before scrolling: 33.3ms (~30fps).

> **Warning — frame rate is capped at ~30fps on this run.** An idle page should tick at 60fps or faster; this one doesn't even before scrolling starts. macOS Low Power Mode is on, which caps frame delivery system-wide (no Chromium flag lifts it). Every frame below is quantized to that interval, so small hitches are hidden and "dropped" counts are understated. Re-run on AC power with Low Power Mode off before trusting these numbers.

### What this measurement can and cannot tell us

**Can:** main-thread frame cost while the page actually scrolls — script, style, layout and paint work done per frame by GSAP/ScrollTrigger/Lenis and React, measured by requestAnimationFrame intervals, with Long Animation Frame entries naming the scripts behind slow frames. It runs on the real GPU (the renderer string below should say Metal, not SwiftShader), with the hero video genuinely decoding and playing, and with a constant-speed scroll gesture that goes through Chromium's real input pipeline and Lenis. So regressions in our own animation code (per-frame repaints, layout thrash, React re-renders during scroll, expensive pins) show up here, and before/after comparisons of the same page on the same machine state are meaningful.

**Cannot:** it is not what a visitor sees on screen. Headless has no real display, so frames are paced by Chromium's internal timer rather than the monitor's vsync (no 120Hz ProMotion, no display-link hitches), and nothing is presented to a window server. Compositor-thread and GPU presentation stalls (e.g. a video frame or large blurred layer missing its present deadline) are largely invisible to requestAnimationFrame. CPU throttling approximates a slower phone's main thread but not its GPU, thermals or Safari's engine — iOS Safari is untested. And host power state leaks in: macOS Low Power Mode caps even headless frame delivery at 30fps. Treat a clean result here as "our code isn't the bottleneck", not "it's smooth on every device"; confirming the latter still needs a real-device check (Chrome DevTools Performance panel on a phone, or Safari Web Inspector).

## /

### desktop (1440px)

GPU renderer: `ANGLE (Apple, ANGLE Metal Renderer: Apple M5, Unspecified Version)`. Hero video: playing (`hero-loop-crossfade.webm`, t=2.9s at start).

| Pass | Frames | Median ms | p95 | p99 | Max | Dropped | >50ms |
|---|---|---|---|---|---|---|---|
| cold (down) | 120 | 33.3 | 33.4 | 33.4 | 233.2 | 1 (0.8%) | 1 |
| warm (up) | 125 | 33.3 | 33.4 | 33.4 | 33.5 | 0 (0.0%) | 0 |

**cold (down)** — scrolled to 4361/4369px, hero video kept playing during the pass.
- Dropped frames by section on screen: section 1 (worst 233ms)
- Frames over 50ms: 233ms @ y=259 (section)
- Long animation frames (>50ms, LoAF API): 1; ~0ms of them in style/layout. Top script time: none attributed

**warm (up)** — scrolled to 8/4369px, hero video kept playing during the pass.
- No dropped frames.

### mobile (390px) — touch, 4x CPU throttle

GPU renderer: `ANGLE (Apple, ANGLE Metal Renderer: Apple M5, Unspecified Version)`. Hero video: playing (`hero-loop-crossfade.webm`, t=3.4s at start).

| Pass | Frames | Median ms | p95 | p99 | Max | Dropped | >50ms |
|---|---|---|---|---|---|---|---|
| cold (down) | 198 | 33.3 | 33.4 | 33.4 | 33.5 | 0 (0.0%) | 0 |
| warm (up) | 197 | 33.3 | 33.4 | 33.5 | 33.5 | 0 (0.0%) | 0 |

**cold (down)** — scrolled to 5372/5372px, hero video kept playing during the pass.
- No dropped frames.

**warm (up)** — scrolled to 0/5372px, hero video kept playing during the pass.
- No dropped frames.

## /book

### desktop (1440px)

GPU renderer: `ANGLE (Apple, ANGLE Metal Renderer: Apple M5, Unspecified Version)`. Hero video: none on this page.

| Pass | Frames | Median ms | p95 | p99 | Max | Dropped | >50ms |
|---|---|---|---|---|---|---|---|
| cold (down) | 15 | 33.3 | 33.4 | 33.4 | 33.4 | 0 (0.0%) | 0 |
| warm (up) | 14 | 33.3 | 33.4 | 33.4 | 33.4 | 0 (0.0%) | 0 |

**cold (down)** — page doesn't scroll at this viewport (fits in one screen); frame times are idle frames.

**warm (up)** — page doesn't scroll at this viewport (fits in one screen); frame times are idle frames.

### mobile (390px) — touch, 4x CPU throttle

GPU renderer: `ANGLE (Apple, ANGLE Metal Renderer: Apple M5, Unspecified Version)`. Hero video: none on this page.

| Pass | Frames | Median ms | p95 | p99 | Max | Dropped | >50ms |
|---|---|---|---|---|---|---|---|
| cold (down) | 15 | 33.3 | 33.4 | 33.4 | 33.4 | 0 (0.0%) | 0 |
| warm (up) | 13 | 33.3 | 33.4 | 33.4 | 33.4 | 0 (0.0%) | 0 |

**cold (down)** — page doesn't scroll at this viewport (fits in one screen); frame times are idle frames.

**warm (up)** — page doesn't scroll at this viewport (fits in one screen); frame times are idle frames.
