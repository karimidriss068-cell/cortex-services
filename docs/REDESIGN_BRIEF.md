# Kortex Recover — Redesign Brief

**Goal:** Make cortex.services feel like an award-winning, futuristic luxury
site (deep purple-black, violet/amethyst glow, restrained champagne-gold
accents) that pushes visitors to book a call.

## Research first

Use WebFetch/WebSearch to study these and write `docs/design-research.md`
with specific techniques to use (techniques only, never copy layouts, code,
or assets): awwwards.com, awwwards.com/websites/scrolling/,
awwwards.com/websites/gsap-animation/, moto-card.com,
singularity.engl.design, mindrobotics.com, deepbook.tech,
realevate.agency.

## Scroll problem

Animations currently pause and stutter. Find and fix root causes. Check:
Lenis not synced with ScrollTrigger (`lenis.on('scroll', ScrollTrigger.update)`,
`gsap.ticker.add(lenis.raf)`, `lagSmoothing(0)`); expensive blur/filter
animation; canvas particles running while the video plays; too many pins
with no `ScrollTrigger.refresh()`; animating layout properties instead of
transform/opacity; Framer Motion and GSAP fighting over the same elements;
React re-renders during scroll; missing ScrollTrigger cleanup.

## Pages

### Home (`/`)

A short scroll-driven story with pinned, scrubbed chapters:

1. **Hero** — keep the video loop and headline dissolve.
2. **How the subagents work** — a central orchestrator node; as you scroll,
   subagent nodes (Invoice Monitor, Email Agent, Call Agent, SMS Agent,
   Payment Tracker) connect with glowing lines and light up in sequence.
3. **Emails** — an overdue invoice card, an email composes itself, sends,
   and a payment link comes back.
4. **Calls and SMS** — outbound call waveform and SMS bubbles appearing.
5. **Money flowing in over time** — a line/area chart draws on scroll
   while cash particles flow into a Recovered counter (Day 1 to Day 60).
6. **Stats** — pinned count-up.
7. **Built for Business** — EXACTLY 3 cards. Theme: we do the work and
   earn a share of what gets recovered. Do NOT claim "you only pay when
   you get paid" or "no upfront cost", because pricing includes a setup
   fee plus a percentage.
8. **Final CTA** to book.

### `/how-it-works`

Separate page, very futuristic (HUD look: thin neon lines, grid,
monospace labels, streaming log lines, side progress rail). One
full-screen scroll-scrubbed chapter per stage: connect CRM, monitor
overdue invoices, email agent, call agent, SMS agent, payment tracking
and reporting.

### `/industries`

Separate page for contractors and medical practices with tailored
examples.

### `/book` and `BOOKING_URL`

Do not change. Do not touch the GHL embed.

## Rules

- All demo numbers are clearly labeled SAMPLE.
- Stat figures are placeholders with `TODO` comments.
- No claims of real client results.
- Respect `prefers-reduced-motion`.
- Must look great at 390px wide.
- Keep pages fast.
- Keep the home page short.

## 3D layer

A persistent 3D layer sits behind the whole site, built with `three`,
`@react-three/fiber`, and `@react-three/drei`.

### Architecture

- **One `<Canvas>`, not one per section.** It's fixed behind all page
  content (`position: fixed`, `z-index` below content, `pointer-events:
  none`, `aria-hidden="true"`), mounted once near the root and shared by
  every page. Sections stay normal HTML on top of it.
- Loaded via `next/dynamic` with `ssr: false` so it never blocks first
  paint or server rendering.
- Scroll position (the same GSAP `ScrollTrigger` progress already driving
  each chapter) tells the 3D layer which objects are visible and how the
  camera moves — it doesn't run its own independent scroll listener.
- Objects are built procedurally from primitives (boxes, cylinders,
  toruses, extruded shapes) — no downloaded models unless GLB assets are
  added later. Never use brand logos, real company marks, or copyrighted
  characters.
- Look: dark glass + violet emissive materials, gold-accent highlights,
  matching the site's existing purple/gold theme tokens. Fake glow with
  emissive materials and a couple of point lights rather than bloom/other
  post-processing, especially on mobile.

### Objects by chapter

1. **Hero** — a floating stack of coins and invoice sheets that dissolve
   into particles as the hero scrolls away.
2. **Subagents (orchestrator)** — a glowing orchestrator orb with five
   orbiting agent objects (envelope, phone handset, chat bubble, receipt,
   gauge) linked by light beams that light up in sequence, mirroring the
   existing 2D diagram's timing.
3. **Emails** — an envelope that opens and sends a paper plane; the
   returning payment link glows.
4. **Calls & SMS** — a phone handset with expanding sound rings; message
   bubbles floating in.
5. **Money flowing in** — coins stream into a glass vault with a rising
   3D bar chart; the Recovered counter still reads off the same scroll
   progress driving the chart.
6. **Stats** — rotating rings around the pinned numbers.
7. **Built for Business (exactly 3 cards, unchanged count)** — one prop
   per card: hard hat, medical cross, coin stack, with a subtle
   pointer-tilt on hover/pointer move.
8. **Final CTA** — the K monogram as an extruded 3D shape with a slow,
   continuous rotation (paused under reduced motion / offscreen).
9. **`/how-it-works`** — wireframe HUD versions of the agent objects over
   a grid floor, matching that page's instrument-panel look.
10. **`/industries`** — a hard-hat scene for contractors, a medical-cross
    scene for medical businesses, swapped with the existing toggle.

### Performance budget (hard rules)

- Cap `devicePixelRatio` at 1.5 desktop / 1.25 mobile.
- `frameloop="demand"` — render only while scrolling or something is
  actually animating, never a free-running render loop.
- Instance repeated geometry (coins, particles). Keep triangle counts
  low. Dispose geometries/materials/textures on unmount.
- On mobile (<768px), coarse-pointer, or detected low-power devices: fewer
  objects, no shadows, no post-processing, simpler materials.
- If WebGL is unavailable, or `prefers-reduced-motion` is set, show a
  static pre-rendered fallback (CSS/SVG/PNG) and skip scroll-scrubbed 3D
  motion entirely — same contract as the existing 2D scroll chapters.
- Pause the canvas (`invalidate`/stop the loop) when the tab is hidden
  (`document.visibilityState`).
- Keep all 3D code in its own lazy-loaded chunk. Report its bundle size
  impact in `audit/report.md`.
- Re-run the headless audit before and after each stage and record frame
  times, same as every other scroll-performance change in this project —
  and say plainly, every time, that a headless measurement can't show
  real GPU behavior or an actual phone.

### Build order

Hero and the subagents chapter first, measured, committed, and pushed
before moving on; then the remaining chapters one at a time, same
measure/commit/push loop each time. Integrates with the existing GSAP +
Lenis setup — it does not replace it. Does not touch `/book`,
`BOOKING_URL`, or the GHL embed. Demo data stays labeled SAMPLE.
