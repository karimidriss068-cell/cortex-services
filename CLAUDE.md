# Kortex Recover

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
badge mark is also the favicon ([src/app/icon.svg](src/app/icon.svg)).

## Conversion

Every section pushes toward booking a call. `BOOKING_URL` in
[src/lib/constants.ts](src/lib/constants.ts) is an internal route
(`/book`) used by the sticky navbar CTA, the hero CTA, the final CTA, and
the footer. The booking page itself
([src/app/book/page.tsx](src/app/book/page.tsx)) embeds a Cal.com scheduler
([src/components/BookingWidget.tsx](src/components/BookingWidget.tsx)),
themed to match the site, pointed at the `CAL_LINK` constant — set that
once you create a Cal.com account and event type.

## Motion

- [src/components/WordReveal.tsx](src/components/WordReveal.tsx) — headline
  and section-heading text animates in word by word (on mount for the hero,
  on scroll for section headings).
- [src/components/StatCounter.tsx](src/components/StatCounter.tsx) — numbers
  count up when scrolled into view.
- [src/components/Parallax.tsx](src/components/Parallax.tsx) — subtle
  parallax on decorative background glows.
- [src/components/FadeIn.tsx](src/components/FadeIn.tsx) — shared
  scroll-triggered fade/slide wrapper.
- All of the above respect `prefers-reduced-motion` via Framer Motion's
  `useReducedMotion`.

## Hero

[src/components/Hero.tsx](src/components/Hero.tsx) has a full-screen
background video slot (drop `hero-background.mp4` / `hero-poster.jpg` into
`public/videos/`, see the README there) with a dark purple overlay for
readability. Until a real video exists,
[src/components/HeroBackdrop.tsx](src/components/HeroBackdrop.tsx) renders a
code-based fallback: floating bills/coins and ticking dollar amounts.

## Tech stack

- Next.js (App Router) + TypeScript
- Tailwind CSS v4 (theme tokens in [src/app/globals.css](src/app/globals.css))
- Framer Motion for scroll animations, word reveals, count-ups, and parallax

## Structure

Homepage is intentionally short — [src/app/page.tsx](src/app/page.tsx)
composes exactly: Hero, Stats, How It Works, Industry toggle, Final CTA.
Don't add more homepage sections without discussing scope first.

Stats in [src/components/Stats.tsx](src/components/Stats.tsx) are explicitly
marked PLACEHOLDER with a `TODO` comment on each — replace with sourced
figures before launch, and don't present them as real claims in the
meantime.
