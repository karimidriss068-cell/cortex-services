# Kortex Recover

**A redesign is in progress on the `overnight-redesign` branch. Every
session and agent working in this repo must read
[docs/REDESIGN_BRIEF.md](docs/REDESIGN_BRIEF.md) first** — it's the
current source of truth for scope, page structure, and rules (sample-data
labeling, pricing claims, reduced motion, mobile width) and supersedes
anything below that conflicts with it.

Marketing website for **Kortex Recover** (brand spelled "Kortex" with a K,
always), an AI-powered tool that chases down overdue invoices on a
business's behalf — automated reminders, tone escalation, and payment-plan
negotiation, without the business having to make awkward collection calls.

## Target audiences

The site's messaging must work for two audiences at once:

1. **Contractors** — roofing, electrical, HVAC, plumbing, and general
   contractors chasing payment on completed jobs.
2. **Medical businesses** — med spas and private practices chasing unpaid
   patient balances and co-pays.

The hero speaks broadly to any business owed money on overdue invoices.
The industry-specific pitch lives in the toggle section
([src/components/IndustryShowcase.tsx](src/components/IndustryShowcase.tsx)),
which swaps in trade-specific scenarios for each audience.

## Design

Luxury dark-purple theme: near-black purple background, violet/amethyst
accents, a champagne-gold accent reserved for key numbers, thin
low-opacity borders, generous spacing. Playfair Display (serif) for
headings, Geist Sans for body copy — see theme tokens in
[src/app/globals.css](src/app/globals.css) and fonts in
[src/app/layout.tsx](src/app/layout.tsx).

The logo is a gradient glass-badge "K" monogram
([src/components/LogoMark.tsx](src/components/LogoMark.tsx)) with two
lockups built on top of it: a compact horizontal wordmark for the navbar
([src/components/Logo.tsx](src/components/Logo.tsx)) and the full stacked
lockup with the "AI Invoice Recovery" subtitle for the footer
([src/components/BrandLockup.tsx](src/components/BrandLockup.tsx)). The
badge mark is also the favicon ([src/app/icon.svg](src/app/icon.svg)) and
the loader ([src/components/Loader.tsx](src/components/Loader.tsx)).

## Conversion

Every section pushes toward booking a call. `BOOKING_URL` in
[src/lib/constants.ts](src/lib/constants.ts) is an internal route
(`/book`) used by the sticky navbar CTA, the hero CTA, the final CTA, and
the footer. The booking page itself
([src/app/book/page.tsx](src/app/book/page.tsx)) embeds a GoHighLevel
calendar iframe
([src/components/BookingWidget.tsx](src/components/BookingWidget.tsx)),
pointed at the `GHL_CALENDAR_ID` constant, inside the site's purple/gold
styling.

## Motion stack

GSAP + ScrollTrigger drive every scroll-tied animation; Lenis drives the
smooth scroll; Framer Motion is reserved for small, non-scroll UI
transitions (the loader, the industry-toggle tab crossfade, the toast
pop-in). All scroll effects check `prefers-reduced-motion` and skip or
flatten to a static state when it's set — never gate on it inside a
render path, only in `useEffect`.

- [src/lib/gsap.ts](src/lib/gsap.ts) — registers the ScrollTrigger plugin
  once; import `gsap`/`ScrollTrigger` from here, not directly from `gsap`.
- [src/components/SmoothScroll.tsx](src/components/SmoothScroll.tsx) —
  mounted once in [src/app/layout.tsx](src/app/layout.tsx), bridges Lenis's
  raf loop into GSAP's ticker and keeps ScrollTrigger in sync.
- [src/components/Loader.tsx](src/components/Loader.tsx) — under 1.5s,
  shows the K mark, then fades to reveal the homepage (Framer Motion).
- [src/components/Hero.tsx](src/components/Hero.tsx) — word-by-word
  headline reveal on mount, then a scroll-scrubbed dissolve (blur + fade +
  a gold glow) as the hero scrolls out.
- [src/components/MoneyWall.tsx](src/components/MoneyWall.tsx) — a
  horizontal marquee of placeholder dollar amounts that flips from
  "overdue" (muted red-violet) to "recovered" (gold) as the band scrolls
  through.
- [src/components/SampleToasts.tsx](src/components/SampleToasts.tsx) —
  toast cards that slide in at scroll markers tied to section ids
  (`stats-pin`, `how-it-works`, `industries`). Explicitly labeled "Sample"
  — this is illustrative, not real customer data.
- [src/components/PinnedStats.tsx](src/components/PinnedStats.tsx) — pins
  the stats panel and scrubs the count-up to scroll position.
- `HowItWorks` and `IndustryShowcase` use a plain GSAP `fromTo` +
  `ScrollTrigger` for their on-scroll reveals.

## Hero

[src/components/Hero.tsx](src/components/Hero.tsx) has a full-screen
background video with a dark purple overlay for readability. It plays a
seamless loop generated from `public/videos/hero-background.mp4` — not the
raw clip directly — via `npm run build:hero-loops`
([scripts/build-hero-loops.mjs](scripts/build-hero-loops.mjs), requires
`ffmpeg`); see [public/videos/README.md](public/videos/README.md) for what
that produces. `HERO_VIDEO_LOOP` in
[src/lib/constants.ts](src/lib/constants.ts) switches between the
crossfade and boomerang version. The `<source>` URLs (webm + mp4) are set
imperatively after mount so the video never blocks first paint.
[src/components/HeroCanvas.tsx](src/components/HeroCanvas.tsx) draws a
canvas particle fallback (drifting dollar glyphs) underneath it — particle
count drops on mobile and under `prefers-reduced-motion`, and the hero is
the only place in the site that runs a canvas loop.

## Tech stack

- Next.js (App Router) + TypeScript
- Tailwind CSS v4 (theme tokens in [src/app/globals.css](src/app/globals.css))
- GSAP + ScrollTrigger for scroll animation, Lenis for smooth scroll,
  Framer Motion for small UI transitions only (see "Motion stack" above)

## Structure

Homepage is intentionally short — [src/app/page.tsx](src/app/page.tsx)
composes: Loader, sticky Navbar, Hero, MoneyWall, PinnedStats,
HowItWorks, IndustryShowcase, FinalCta, Footer, plus the fixed
SampleToasts overlay. Don't add more homepage sections without discussing
scope first.

Stats in [src/components/PinnedStats.tsx](src/components/PinnedStats.tsx)
are explicitly marked PLACEHOLDER with a `TODO` comment on each — replace
with sourced figures before launch, and don't present them as real claims
in the meantime. Same goes for the dollar amounts in MoneyWall and the
messages in SampleToasts — decorative/illustrative only.
