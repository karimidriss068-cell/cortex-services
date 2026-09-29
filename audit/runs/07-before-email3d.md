# Audit report

Generated: 2026-09-28T18:15:30.371Z

## Bundle size

All JS in `.next/static/chunks` (Turbopack names chunks by content hash, so chunk-by-chunk tracking isn't stable across builds — these are whole-directory totals): **1854.2 KB raw / 547.4 KB gzip.**

Chunk(s) containing three.js (found by the `"REVISION"` marker string — bundler-agnostic, unlike chunk names): 1 file(s), **900.2 KB raw / 237.3 KB gzip.** This is the persistent 3D layer (src/components/scene3d/) — it's loaded via `next/dynamic(ssr:false)` and only fetched by a client whose capability check passes (see src/lib/scene3d/capabilities.ts), so a reduced-motion or no-WebGL visitor downloads none of it.

Mode: **real** — headless (new headless mode) Chromium 153.0.8010.12, autoplay allowed, steady synthesized scroll (desktop: mouse wheel @ 1200px/s; mobile: touch @ 900px/s with 4x CPU throttling). Host: Apple M5, darwin 25.3.0.

Columns: frame intervals measured with requestAnimationFrame during the scroll. "Dropped" = frames longer than 1.5x the median (the display refresh interval). Cold = first scroll after load; warm = scrolling back up the same page. The last four columns are Chromium's own main-thread counters (CDP Performance.getMetrics) accumulated during the pass — the sensitive signal when frame intervals are already flat.

Machine state: on battery, Low Power Mode off. Idle frame interval before scrolling: 16.7ms (~60fps).

### What this measurement can and cannot tell us

**Can:** main-thread frame cost while the page actually scrolls — script, style, layout and paint work done per frame by GSAP/ScrollTrigger/Lenis and React, measured by requestAnimationFrame intervals, with Long Animation Frame entries naming the scripts behind slow frames. It runs on the real GPU (the renderer string below should say Metal, not SwiftShader), with the hero video genuinely decoding and playing, and with a constant-speed scroll gesture that goes through Chromium's real input pipeline and Lenis. So regressions in our own animation code (per-frame repaints, layout thrash, React re-renders during scroll, expensive pins) show up here, and before/after comparisons of the same page on the same machine state are meaningful.

**Cannot:** it is not what a visitor sees on screen. Headless has no real display, so frames are paced by Chromium's internal timer rather than the monitor's vsync (no 120Hz ProMotion, no display-link hitches), and nothing is presented to a window server. Compositor-thread and GPU presentation stalls (e.g. a video frame or large blurred layer missing its present deadline) are largely invisible to requestAnimationFrame. CPU throttling approximates a slower phone's main thread but not its GPU, thermals or Safari's engine — iOS Safari is untested. And host power state leaks in: macOS Low Power Mode caps even headless frame delivery at 30fps. Treat a clean result here as "our code isn't the bottleneck", not "it's smooth on every device"; confirming the latter still needs a real-device check (Chrome DevTools Performance panel on a phone, or Safari Web Inspector).

## /

### desktop (1440px)

GPU renderer: `ANGLE (Apple, ANGLE Metal Renderer: Apple M5, Unspecified Version)`. Hero video: playing (`hero-loop-crossfade.webm`, t=3.0s at start).

| Pass | Frames | Median ms | p95 | p99 | Max | Dropped | >50ms | Main-thread task ms | Script ms | Style ms / count | Layout ms / count |
|---|---|---|---|---|---|---|---|---|---|---|---|
| cold (down) | 682 | 16.7 | 16.7 | 16.8 | 16.8 | 0 (0.0%) | 0 | 1216 | 346 | 84 / 710 | 38 / 204 |
| warm (up) | 675 | 16.7 | 16.7 | 16.8 | 16.8 | 0 (0.0%) | 0 | 909 | 230 | 47 / 585 | 26 / 171 |

**cold (down)** — scrolled to 12953/12960px, hero video kept playing during the pass.
- No dropped frames.

**warm (up)** — scrolled to 9/12960px, hero video kept playing during the pass.
- No dropped frames.

### mobile (390px) — touch, 4x CPU throttle

GPU renderer: `ANGLE (Apple, ANGLE Metal Renderer: Apple M5, Unspecified Version)`. Hero video: playing (`hero-loop-crossfade.webm`, t=3.0s at start).

| Pass | Frames | Median ms | p95 | p99 | Max | Dropped | >50ms | Main-thread task ms | Script ms | Style ms / count | Layout ms / count |
|---|---|---|---|---|---|---|---|---|---|---|---|
| cold (down) | 883 | 16.7 | 16.7 | 16.8 | 16.8 | 0 (0.0%) | 0 | 1030 | 207 | 70 / 865 | 56 / 241 |
| warm (up) | 880 | 16.7 | 16.7 | 16.8 | 50.0 | 1 (0.1%) | 0 | 793 | 139 | 61 / 690 | 33 / 201 |

**cold (down)** — scrolled to 12716/12718px, hero video kept playing during the pass.
- No dropped frames.

**warm (up)** — scrolled to 1/12718px, hero video kept playing during the pass.
- Dropped frames by section on screen: calls-sms 1 (worst 50ms)
