"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { useScrollScene } from "@/lib/useScrollScene";
import { setChapterProgress, setIndustryAudience, type IndustryAudience } from "@/lib/scene3d/store";
import SampleBadge from "./home/SampleBadge";
import TradeIcon, { type TradeIconName } from "./industries/TradeIcon";

type Audience = IndustryAudience;

type Example = {
  trade: string;
  icon: TradeIconName;
  amount: string;
  scenario: string;
  outcome: string;
};

// SAMPLE scenarios — illustrative only, not real client results. Every
// card is labeled SAMPLE. Dollar/count figures are pulled out as the one
// gold "key number" per card (docs/design-research.md: gold stays
// restrained, used deliberately, not as decoration).
const EXAMPLES: Record<Audience, Example[]> = {
  contractors: [
    {
      trade: "Roofing",
      icon: "roofing",
      amount: "$18,400",
      scenario: "Storm-repair invoice sits 45 days past due.",
      outcome:
        "Kortex sends automated reminders and a firm-but-friendly follow-up sequence that recovers payment in 9 days.",
    },
    {
      trade: "Electrical",
      icon: "electrical",
      amount: "$6,200",
      scenario: "Commercial rewire invoice goes unanswered for 60 days.",
      outcome:
        "Kortex escalates tone across three touchpoints and secures a payment plan the client sticks to.",
    },
    {
      trade: "HVAC",
      icon: "hvac",
      amount: "$11,000",
      scenario: "Install invoice goes cold after the customer stops responding.",
      outcome:
        "Kortex flags the account, drafts a final notice, and gets it paid before it reaches collections.",
    },
    {
      trade: "Plumbing & General Contractors",
      icon: "plumbing",
      amount: "12 invoices",
      scenario: "Small invoices from finished jobs are scattered across job sites and forgotten.",
      outcome:
        "Kortex tracks every invoice in one place and nudges customers automatically until each one clears.",
    },
  ],
  medical: [
    {
      trade: "Med Spas",
      icon: "medspa",
      amount: "$2,400",
      scenario: "Unpaid balances across 14 patients after Botox and filler appointments.",
      outcome:
        "Kortex sends branded, tactful reminders and recovers 80% of the balance within 30 days.",
    },
    {
      trade: "Private Practices",
      icon: "practice",
      amount: "$9,800",
      scenario: "Patient co-pays and deductibles pile up every quarter.",
      outcome:
        "Kortex offers automated payment plans and follow-ups, recovering balances without staff phone time.",
    },
    {
      trade: "Aesthetic & Wellness Clinics",
      icon: "aesthetic",
      amount: "$3,150",
      scenario: "Patients ghost after a package of sessions instead of paying the remaining balance.",
      outcome:
        "Kortex keeps the conversation going with friendly, on-brand messaging until the balance is settled.",
    },
  ],
};

const TABS: {
  id: Audience;
  label: string;
  icon: TradeIconName;
  blurb: string;
}[] = [
  {
    id: "contractors",
    label: "For Contractors",
    icon: "contractors",
    blurb: "Roofing, electrical, HVAC, plumbing, and general contractors chasing payment on finished jobs.",
  },
  {
    id: "medical",
    label: "For Medical Businesses",
    icon: "medical",
    blurb: "Med spas and private practices chasing unpaid patient balances and co-pays.",
  },
];

export default function IndustryShowcase() {
  const [active, setActive] = useState<Audience>("contractors");
  // Which audience's grid *layout* is on screen. It trails `active` and only
  // catches up when the old cards have finished fading out, so the column
  // count never changes under cards that are still visible.
  const [layoutAudience, setLayoutAudience] = useState<Audience>("contractors");
  const introRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);

  // The 3D layer (scene3d/IndustryScene.tsx) crossfades its prop with the
  // toggle. Keyed on `active`, so it also runs on mount — a fresh visit
  // always starts from this component's own default.
  useEffect(() => setIndustryAudience(active), [active]);

  // The two audiences' grids differ in height (2x2 vs 3 across), so once
  // the layout swaps every ScrollTrigger from here down (this section's
  // in-view trigger, FinalCta's reveal) is measuring the old page. They
  // only re-measure on resize/load by themselves.
  const layoutSwapped = useRef(false);
  useEffect(() => {
    if (!layoutSwapped.current) {
      layoutSwapped.current = true;
      return;
    }
    ScrollTrigger.refresh();
  }, [layoutAudience]);

  // For the 3D prop: an in-view flag plus this trigger's progress, so the
  // fixed canvas can place it over the scrolling section (same pattern as
  // the homepage's BusinessCards/FinalCta). Covers exactly the span the
  // section is on screen.
  useScrollScene(sectionRef, (section) => {
    ScrollTrigger.create({
      trigger: section,
      start: "top bottom",
      end: "bottom top",
      onEnter: () => setChapterProgress("industries", 1),
      onEnterBack: () => setChapterProgress("industries", 1),
      onLeave: () => setChapterProgress("industries", 0),
      onLeaveBack: () => setChapterProgress("industries", 0),
      onUpdate: (self) => setChapterProgress("industriesScroll", self.progress),
    });
  });

  // Intro + audience toggle reveal on scroll-in. The example grid below is
  // left to its own Framer Motion crossfade (small, non-scroll UI
  // transition per CLAUDE.md's motion stack) since it's driven by tab
  // clicks, not scroll position.
  useScrollScene(introRef, (el) => {
    const q = gsap.utils.selector(el);
    const tl = gsap.timeline({
      scrollTrigger: { trigger: el, start: "top 75%" },
    });
    tl.from(q("[data-intro-text]"), { opacity: 0, y: 24, duration: 0.6, ease: "power3.out" }).from(
      q("[data-tab-card]"),
      { opacity: 0, y: 20, duration: 0.5, stagger: 0.12, ease: "power3.out" },
      "-=0.3"
    );
  });

  const activeTab = TABS.find((tab) => tab.id === active)!;

  return (
    // reducedMotion="user": under prefers-reduced-motion Framer drops the
    // transform/layout animations (glow slide, card y-offset) and keeps only
    // opacity, so the toggle swaps without spatial movement.
    <MotionConfig reducedMotion="user">
    <section id="industries" ref={sectionRef} className="relative overflow-hidden px-4 py-24 sm:px-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-24 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-accent/10 blur-3xl transition-colors duration-700"
      />

      <div className="relative mx-auto max-w-6xl">
        <div ref={introRef} className="mx-auto max-w-2xl text-center">
          <div data-intro-text>
            <h2 className="font-serif text-3xl tracking-tight sm:text-4xl">
              Two industries. One system that knows the difference.
            </h2>
            <p className="mt-4 text-muted">
              Whether you&apos;re running crews or running a practice, Kortex
              Recover adapts its tone and timing to your industry.
            </p>
            <p className="mt-2 text-xs text-muted/80">
              Sample scenarios for illustration, not client results.
            </p>
          </div>

          {/* Audience toggle as a real decision point: two selectable
              panels with an icon and a one-line description each, not a
              pair of plain tab labels. */}
          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            {TABS.map((tab) => {
              const isActive = tab.id === active;
              return (
                <button
                  key={tab.id}
                  data-tab-card
                  data-industry-tab={tab.id}
                  type="button"
                  onClick={() => setActive(tab.id)}
                  aria-pressed={isActive}
                  aria-controls="industry-examples"
                  className={`group relative flex min-h-11 flex-col items-stretch justify-start overflow-hidden rounded-2xl border px-6 py-6 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                    isActive
                      ? "border-accent/70 bg-surface-elevated shadow-[0_0_0_1px_rgba(155,108,240,0.15),0_0_28px_-10px_rgba(155,108,240,0.65)]"
                      : "border-border bg-surface/60 hover:border-accent/40"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="industry-tab-glow"
                      className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-accent/20 blur-2xl"
                      transition={{ type: "spring", stiffness: 200, damping: 26 }}
                    />
                  )}
                  <span className="relative flex items-center gap-3">
                    <span
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full border ${
                        isActive ? "border-accent/60 text-accent" : "border-border text-muted"
                      }`}
                    >
                      <TradeIcon name={tab.icon} className="h-7 w-7" />
                    </span>
                    <span className={`font-serif text-lg ${isActive ? "text-foreground" : "text-muted"}`}>
                      {tab.label}
                    </span>
                  </span>
                  <span className="relative mt-3 block text-sm text-muted">{tab.blurb}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div
          id="industry-examples"
          role="group"
          className={`mt-14 grid gap-6 sm:grid-cols-2 ${
            EXAMPLES[layoutAudience].length === 3 ? "lg:grid-cols-3" : "mx-auto max-w-4xl"
          }`}
          aria-label={`${activeTab.label} examples`}
        >
          <AnimatePresence mode="wait" onExitComplete={() => setLayoutAudience(active)}>
            {EXAMPLES[active].map((example, index) => (
              <motion.div
                key={`${active}-${example.trade}`}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.35, delay: index * 0.05 }}
                className="group relative overflow-hidden rounded-2xl border border-border bg-surface p-6 transition-colors hover:border-accent/40"
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent/60 to-transparent"
                />
                <div className="flex items-start justify-between gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border text-accent">
                    <TradeIcon name={example.icon} className="h-6 w-6" />
                  </span>
                  <SampleBadge />
                </div>
                <p className="mt-4 text-sm font-semibold uppercase tracking-wide text-muted">{example.trade}</p>
                <p className="mt-1 font-serif text-2xl text-gold">{example.amount}</p>
                <p className="mt-2 text-foreground">{example.scenario}</p>
                <p className="mt-3 text-sm text-muted">{example.outcome}</p>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </section>
    </MotionConfig>
  );
}
