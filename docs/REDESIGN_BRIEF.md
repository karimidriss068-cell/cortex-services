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
