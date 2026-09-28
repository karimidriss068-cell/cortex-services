"use client";

import { useEffect, useRef } from "react";
import { ScrollTrigger } from "@/lib/gsap";

// PLACEHOLDER figures for layout/design purposes only — not real claims.
const STATS = [
  {
    // TODO: replace with a sourced recovery-rate figure before launch
    value: 93,
    decimals: 0,
    suffix: "%",
    label: "Recovery rate on invoices under 90 days",
  },
  {
    // TODO: replace with a sourced speed-vs-manual-followup figure before launch
    value: 3.2,
    decimals: 1,
    suffix: "x",
    label: "Faster than manual follow-up",
  },
  {
    // TODO: replace with a sourced hours-saved figure before launch
    value: 0,
    decimals: 0,
    suffix: " hrs",
    label: "Spent by your team on collection calls",
  },
];

export default function PinnedStats() {
  const sectionRef = useRef<HTMLElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const numberRefs = useRef<Array<HTMLSpanElement | null>>([]);

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const section = sectionRef.current;
    if (!section) return;

    if (reduceMotion) {
      STATS.forEach((stat, i) => {
        const el = numberRefs.current[i];
        if (el) el.textContent = `${stat.value.toFixed(stat.decimals)}${stat.suffix}`;
      });
      return;
    }

    // Only touch the DOM when the displayed string actually changes — a
    // textContent write invalidates layout even when the text is identical,
    // and at scroll speed most ticks don't change the rounded value.
    const shown = STATS.map((stat) => `0${stat.suffix}`);

    const pinTrigger = ScrollTrigger.create({
      trigger: section,
      start: "top top",
      end: "+=100%",
      pin: panelRef.current,
      scrub: true,
      onUpdate: (self) => {
        STATS.forEach((stat, i) => {
          const el = numberRefs.current[i];
          if (!el) return;
          const text = `${(stat.value * self.progress).toFixed(stat.decimals)}${stat.suffix}`;
          if (text === shown[i]) return;
          shown[i] = text;
          el.textContent = text;
        });
      },
    });

    return () => {
      pinTrigger.kill();
    };
  }, []);

  return (
    <section id="stats-pin" ref={sectionRef} className="relative">
      <div ref={panelRef} className="flex min-h-screen items-center px-6 py-24">
        <div className="mx-auto w-full max-w-6xl rounded-3xl border border-border bg-surface/60 px-8 py-16">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-serif text-3xl tracking-tight sm:text-4xl">
              Results that speak for themselves
            </h2>
            <p className="mt-4 text-sm text-muted">
              Placeholder figures for now — every business gets a tailored,
              sourced recovery estimate.
            </p>
          </div>

          <div className="mt-12 grid gap-8 sm:grid-cols-3">
            {STATS.map((stat, i) => (
              <div key={stat.label} className="text-center">
                <p className="font-serif text-4xl font-semibold tabular-nums text-gold sm:text-5xl">
                  <span
                    ref={(el) => {
                      numberRefs.current[i] = el;
                    }}
                  >
                    0{stat.suffix}
                  </span>
                </p>
                <p className="mt-2 text-sm text-muted">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
