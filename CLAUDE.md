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

## Tech stack

- Next.js (App Router) + TypeScript
- Tailwind CSS v4 (theme tokens in [src/app/globals.css](src/app/globals.css))
- Framer Motion for scroll-triggered animations (see
  [src/components/FadeIn.tsx](src/components/FadeIn.tsx) for the shared
  wrapper)

## Structure

- [src/app/page.tsx](src/app/page.tsx) — composes all landing page sections
- [src/components/Hero.tsx](src/components/Hero.tsx) — hero with a
  background video placeholder (drop `hero-background.mp4` into
  `public/videos/`, see the README there)
- [src/components/IndustryShowcase.tsx](src/components/IndustryShowcase.tsx) —
  contractors vs. medical businesses toggle
- [src/components/HowItWorks.tsx](src/components/HowItWorks.tsx),
  [src/components/Results.tsx](src/components/Results.tsx),
  [src/components/FinalCta.tsx](src/components/FinalCta.tsx) — supporting
  sections

Copy, stats, and example scenarios throughout the site are placeholder
content meant to be refined with real numbers and testimonials.
