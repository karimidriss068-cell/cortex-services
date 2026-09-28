"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";

const STEPS = [
  {
    title: "Connect your invoices",
    description:
      "Import overdue invoices from your accounting software or upload them directly. Kortex organizes everything in one dashboard.",
  },
  {
    title: "AI takes over the follow-up",
    description:
      "Kortex sends personalized reminders, escalates tone when needed, and negotiates payment plans — matching the voice of your business.",
  },
  {
    title: "You get paid",
    description:
      "Payments settle directly with your customer while you track every invoice's status in real time, with zero collection calls.",
  },
];

export default function HowItWorks() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const container = containerRef.current;
    if (!container) return;

    const cards = container.querySelectorAll<HTMLElement>("[data-step-card]");

    if (reduceMotion) {
      gsap.set(cards, { opacity: 1, y: 0 });
      return;
    }

    const tween = gsap.fromTo(
      cards,
      { opacity: 0, y: 32 },
      {
        opacity: 1,
        y: 0,
        duration: 0.6,
        ease: "power3.out",
        stagger: 0.15,
        scrollTrigger: { trigger: container, start: "top 75%" },
      }
    );

    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
    };
  }, []);

  return (
    <section id="how-it-works" className="px-6 py-24">
      <div className="mx-auto max-w-6xl">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-serif text-3xl tracking-tight sm:text-4xl">
            How Kortex Recover works
          </h2>
          <p className="mt-4 text-muted">
            No new software to learn, no awkward phone calls to make.
          </p>
        </div>

        <div ref={containerRef} className="mt-14 grid gap-8 sm:grid-cols-3">
          {STEPS.map((step, index) => (
            <div
              key={step.title}
              data-step-card
              className="rounded-2xl border border-border bg-surface p-6"
            >
              <span className="font-mono text-sm text-gold">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-4 font-serif text-lg">{step.title}</h3>
              <p className="mt-2 text-sm text-muted">{step.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
