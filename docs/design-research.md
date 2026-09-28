# Design research

Techniques distilled from studying award-winning/futuristic sites named in
[REDESIGN_BRIEF.md](REDESIGN_BRIEF.md). This is a list of **techniques to
use**, not a description of any site's layout, copy, or assets to copy.

Caveat on method: awwwards.com, moto-card.com, singularity.engl.design,
mindrobotics.com, deepbook.tech, and realevate.agency were fetched as
static HTML/text (WebFetch converts to markdown before analysis), which
under-represents anything that's purely JS/canvas/WebGL-driven — the
fetches mostly surfaced color/type/layout impressions, not motion detail.
That gap was filled with targeted web searches on the specific techniques
this redesign needs (GSAP ScrollTrigger scrollytelling, SVG node-diagram
animation, HUD/FUI styling, dark-luxury trends). Sources are listed at the
bottom.

## Scroll-driven storytelling (for the Home page chapters)

- **Pin + scrub, not pin + play**: wire a GSAP timeline to a
  `ScrollTrigger` with `pin: true` and `scrub: true` so the scrollbar
  itself is the timeline's playhead — no autoplay racing ahead of or
  lagging behind the user's scroll. This is the core mechanic for every
  Home chapter (subagent diagram, emails, calls/SMS, money chart, stats).
- **Scroll-snap for chapter boundaries**: use CSS scroll-snap (or
  ScrollTrigger's own snap config) so a chapter transition doesn't leave
  the user stranded half inside one chapter and half inside the next.
- **`ScrollTrigger.refresh()` after layout-affecting async content**:
  fonts, images, and video metadata that load after initial mount can
  shift heights — refresh once they're ready rather than trusting
  first-paint measurements (already wired in `SmoothScroll.tsx` for
  fonts; extend the same pattern to chapter-specific async content, e.g.
  chart data or diagram SVG sizing, as those chapters are built).
- **transform/opacity only for anything scrubbed every frame**; reserve
  expensive properties (`filter`, `backdrop-filter`, layout properties)
  for discrete state changes, or quantize them so they update far less
  often than once per scroll pixel (see the Hero dissolve fix in
  `Hero.tsx` for the pattern already in place).
- **Horizontal scroll sections** are a common device for gallery-like
  content, but the brief calls for a *short* home page — reserve
  horizontal scroll for a single chapter at most (e.g. the calls/SMS
  chapter could pan across a few message bubbles) rather than the whole
  page, to avoid fighting the vertical scrollytelling rhythm.

## GSAP-specific techniques worth using here

- **DrawSVGPlugin** (stroke-draw-on-scroll) for: the connecting lines in
  the subagent orchestrator diagram (chapter 2), and the line/area chart
  in the money-flow chapter (chapter 5) drawing itself in as the user
  scrolls.
- **MotionPathPlugin** for: cash "particles" flowing along a path from
  the chart into the Recovered counter (chapter 5) — cheaper and more
  controllable than re-deriving positions by hand every frame.
- **Stagger** for: the subagent nodes lighting up in sequence (chapter
  2), SMS bubbles appearing one after another (chapter 4), the exactly-3
  "Built for Business" cards revealing (chapter 7).
- **Timeline sequencing** (one GSAP timeline per chapter, scrubbed by its
  own ScrollTrigger) keeps each chapter self-contained and independently
  killable/cleanable — avoids one giant unmanageable global timeline.
- Skip magnetic-cursor / custom-cursor effects — cute on portfolio sites,
  irrelevant on 390px mobile (the brief's hard requirement), and not
  worth the added input-listener overhead for a page that should "keep
  the home page short" and fast.

## Dark-luxury palette technique (already largely in place)

- Cinematic dark mode in 2026 award work leans on **rich near-black
  backgrounds + luminous, muted accent glow + tightly controlled
  contrast** rather than flat pure black — matches the existing
  `--background`/`--surface`/`--accent`/`--gold` tokens in
  `globals.css`; keep using them rather than introducing new ad hoc
  colors per chapter.
- **Glassmorphism, used sparingly**: `backdrop-filter: blur()` panels
  with a translucent surface and a thin, low-opacity border read as
  "premium" — this already matches the site's `border-border`/`bg-surface`
  card treatment. Reserve it for panels/cards, not for anything animated
  every frame (backdrop-filter is expensive to repaint continuously).
- **Gold stays restrained**: 2026 trend commentary keeps circling back to
  "luminous accents, used deliberately" — reinforces the brief's existing
  rule that gold is for key numbers only, not decoration.

## Futuristic HUD look (for `/how-it-works`)

- **Grid/scanline backgrounds via CSS gradients**, not images: repeating
  `linear-gradient()`/`conic-gradient()` overlays at low opacity produce
  the "radar grid" / targeting-line look natively and cheaply (no asset,
  scales to any viewport).
- **Monospace labels + small-caps/uppercase tracking** for stage names,
  timestamps, and status text — reinforces the "instrument panel" feel;
  pairs with the site's existing `font-mono` (Geist Mono) token.
- **Streaming log lines**: a small scroll- or time-driven list of
  monospace lines appending/scrolling upward (e.g. `"[12:04:01] invoice
  #4821 flagged overdue"`) sells the HUD concept cheaply — plain DOM text
  animation, no canvas needed. Must be clearly SAMPLE per the brief.
- **Side progress rail**: a fixed-position vertical rail with tick marks
  or a filling line, mapped to overall scroll progress across the page's
  stages (one `ScrollTrigger` on the whole page driving a rail-fill
  transform is enough — don't need per-stage rails).
- **Thin neon-line borders** (1px, high-saturation accent color, low
  opacity glow via `box-shadow` or `drop-shadow`) on HUD panels instead of
  solid fills — keeps the look sharp/technical rather than soft/luxury,
  a deliberate contrast with the Home page's softer glow treatment.
- Accessibility note from the same research: pair any glow/holographic
  panel with a solid dark backdrop and enough contrast (4.5:1 minimum)
  for the monospace text sitting on top of it — the neon-on-black
  aesthetic can easily fail contrast if the glow color is used as text
  color directly.

## Applying this to the actual chapters

| Chapter | Primary technique |
|---|---|
| Hero (keep existing) | word reveal + scrub dissolve (already built) |
| Subagent orchestrator diagram | DrawSVGPlugin lines + staggered node light-up |
| Emails | timeline sequencing (card → typing/composing → send → reply) |
| Calls/SMS | stagger for SMS bubbles; simple waveform via animated SVG/CSS bars, not real audio |
| Money flowing in | DrawSVGPlugin for the chart line/area + MotionPathPlugin for particles + scrub-driven counter (reuse the direct-DOM-write counter pattern from `PinnedStats.tsx`, not React state) |
| Stats | already built (`PinnedStats.tsx`) — pin + scrub count-up |
| Built for Business | exactly 3 cards, stagger reveal, no scroll pin needed (short, doesn't need its own scrubbed chapter) |
| `/how-it-works` stages | one full-screen scrubbed chapter per stage, HUD panel styling per above |

## Sources

- [Scrollytelling Trends 2026 — Svilenković](https://svilenkovic.com/3d/scrollytelling-trends-2026)
- [gsap-skills/skills/gsap-scrolltrigger/SKILL.md · greensock/gsap-skills](https://github.com/greensock/gsap-skills/blob/main/skills/gsap-scrolltrigger/SKILL.md)
- [Scroll-Driven Storytelling: A Developer's Guide (2026)](https://scrollytelling.ai/scroll-driven-storytelling/)
- [Creating Scroll-Driven SVG Map Animations with GSAP | Codrops](https://tympanus.net/codrops/2026/05/21/creating-scroll-driven-svg-map-animations-with-gsap/)
- [Scroll-Driven SVG Graph Animation with GSAP | Codrops](https://tympanus.net/Tutorials/ScrollGraph/)
- [3 CSS Sci-Fi Style Examples for Space-Tech HUD UI](https://freefrontend.com/css-sci-fi-style/)
- [Dark Glassmorphism: The Aesthetic That Will Define UI in 2026](https://medium.com/@developer_89726/dark-glassmorphism-the-aesthetic-that-will-define-ui-in-2026-93aa4153088f)
- [10 Web Design Trends Dominating Award Galleries in 2026](https://www.topcssgallery.com/blog/web-design-trends-dominating-award-galleries/)
- [awwwards.com](https://www.awwwards.com/) (category structure: scrolling, animation, 3D, interaction design)
- [awwwards.com/websites/scrolling/](https://www.awwwards.com/websites/scrolling/)
- [awwwards.com/websites/gsap-animation/](https://www.awwwards.com/websites/gsap-animation/)
- [moto-card.com](https://moto-card.com/) (dark minimalist luxury, restrained accent lighting, generous whitespace)
- [singularity.engl.design](https://singularity.engl.design/) (loader/progress-percentage pattern)
- [mindrobotics.com](https://mindrobotics.com/) (staggered image+text scroll narrative)
- [deepbook.tech](https://deepbook.tech/) (modular stat/metric card blocks)
- [realevate.agency](https://realevate.agency/) (card-based collection grid, auto-rotating counters)
