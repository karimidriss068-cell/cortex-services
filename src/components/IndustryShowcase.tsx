"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { gsap } from "@/lib/gsap";
import SampleBadge from "./home/SampleBadge";

type Audience = "contractors" | "medical";

type Example = {
  trade: string;
  scenario: string;
  outcome: string;
};

// SAMPLE scenarios — illustrative only, not real client results. Every
// card is labeled SAMPLE on the page.
const EXAMPLES: Record<Audience, Example[]> = {
  contractors: [
    {
      trade: "Roofing",
      scenario: "$18,400 storm-repair invoice sits 45 days past due.",
      outcome:
        "Kortex sends automated reminders and a firm-but-friendly follow-up sequence that recovers payment in 9 days.",
    },
    {
      trade: "Electrical",
      scenario: "$6,200 commercial rewire invoice goes unanswered for 60 days.",
      outcome:
        "Kortex escalates tone across three touchpoints and secures a payment plan the client sticks to.",
    },
    {
      trade: "HVAC",
      scenario: "$11,000 install invoice goes cold after the customer stops responding.",
      outcome:
        "Kortex flags the account, drafts a final notice, and gets it paid before it reaches collections.",
    },
    {
      trade: "Plumbing & General Contractors",
      scenario: "A dozen small invoices from finished jobs are scattered across job sites and forgotten.",
      outcome:
        "Kortex tracks every invoice in one place and nudges customers automatically until each one clears.",
    },
  ],
  medical: [
    {
      trade: "Med Spas",
      scenario: "$2,400 in unpaid balances across 14 patients after Botox and filler appointments.",
      outcome:
        "Kortex sends branded, tactful reminders and recovers 80% of the balance within 30 days.",
    },
    {
      trade: "Private Practices",
      scenario: "$9,800 in unpaid patient co-pays and deductibles pile up every quarter.",
      outcome:
        "Kortex offers automated payment plans and follow-ups, recovering balances without staff phone time.",
    },
    {
      trade: "Aesthetic & Wellness Clinics",
      scenario: "Patients ghost after a package of sessions instead of paying the remaining balance.",
      outcome:
        "Kortex keeps the conversation going with friendly, on-brand messaging until the balance is settled.",
    },
  ],
};

const TABS: { id: Audience; label: string }[] = [
  { id: "contractors", label: "For Contractors" },
  { id: "medical", label: "For Medical Businesses" },
];

export default function IndustryShowcase() {
  const [active, setActive] = useState<Audience>("contractors");
  const headerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const header = headerRef.current;
    if (!header) return;

    if (reduceMotion) {
      gsap.set(header, { opacity: 1, y: 0 });
      return;
    }

    const tween = gsap.fromTo(
      header,
      { opacity: 0, y: 24 },
      {
        opacity: 1,
        y: 0,
        duration: 0.6,
        ease: "power3.out",
        scrollTrigger: { trigger: header, start: "top 75%" },
      }
    );

    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
    };
  }, []);

  return (
    <section id="industries" className="px-4 py-24 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div ref={headerRef} className="mx-auto max-w-2xl text-center">
          <h2 className="font-serif text-3xl tracking-tight sm:text-4xl">
            Built for businesses that do the work and wait to get paid
          </h2>
          <p className="mt-4 text-muted">
            Whether you&apos;re running crews or running a practice, Kortex
            Recover adapts its tone and timing to your industry.
          </p>
          <p className="mt-2 text-xs text-muted/80">
            Sample scenarios for illustration, not client results.
          </p>

          <div className="mt-10 flex justify-center">
            <div className="inline-flex rounded-full border border-border bg-surface p-1">
              {TABS.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActive(tab.id)}
                  className={`rounded-full px-5 py-2 text-sm font-medium transition-colors ${
                    active === tab.id
                      ? "bg-accent text-background"
                      : "text-muted hover:text-foreground"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="wait">
            {EXAMPLES[active].map((example, index) => (
              <motion.div
                key={`${active}-${example.trade}`}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.35, delay: index * 0.05 }}
                className="rounded-2xl border border-border bg-surface p-6"
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-accent">{example.trade}</p>
                  <SampleBadge />
                </div>
                <p className="mt-3 text-foreground">{example.scenario}</p>
                <p className="mt-3 text-sm text-muted">{example.outcome}</p>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
