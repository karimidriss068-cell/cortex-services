"use client";

import { useRef } from "react";
import { useScrollScene } from "@/lib/useScrollScene";
import { ScrollTrigger } from "@/lib/gsap";
import { setChapterProgress } from "@/lib/scene3d/store";
import ChapterHeading from "./home/ChapterHeading";
import SampleBadge from "./home/SampleBadge";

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

const format = (stat: (typeof STATS)[number], value: number) =>
  `${value.toFixed(stat.decimals)}${stat.suffix}`;

export default function PinnedStats() {
  const sectionRef = useRef<HTMLElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const numberRefs = useRef<Array<HTMLSpanElement | null>>([]);

  // Markup shows the final figures (reduced-motion state); the scene
  // rewinds them to zero and scrubs the count-up to scroll position.
  useScrollScene(sectionRef, (section) => {
    // Only touch the DOM when the displayed string actually changes — a
    // textContent write invalidates layout even when the text is identical,
    // and at scroll speed most ticks don't change the rounded value.
    const shown = STATS.map((stat) => format(stat, 0));
    STATS.forEach((_, i) => {
      const el = numberRefs.current[i];
      if (el) el.textContent = shown[i];
    });

    ScrollTrigger.create({
      trigger: section,
      start: "top top",
      end: "+=100%",
      pin: panelRef.current,
      scrub: true,
      onUpdate: (self) => {
        setChapterProgress("stats", self.progress);
        STATS.forEach((stat, i) => {
          const el = numberRefs.current[i];
          if (!el) return;
          const text = format(stat, stat.value * self.progress);
          if (text === shown[i]) return;
          shown[i] = text;
          el.textContent = text;
        });
      },
    });
  });

  return (
    <section id="stats" data-chapter="stats" ref={sectionRef} className="relative">
      <div ref={panelRef} data-stats-pin className="flex min-h-[100svh] items-center px-4 py-24 sm:px-6">
        <div className="mx-auto w-full max-w-6xl rounded-3xl border border-border bg-surface/60 px-5 py-12 sm:px-8 sm:py-16">
          <ChapterHeading
            index="05"
            eyebrow="By the numbers"
            title="What recovery could look like"
            lede="Placeholder figures while we source real ones. Every business gets its own estimate on the call."
          />
          <div className="mt-4 flex justify-center">
            <SampleBadge />
          </div>

          <div className="mt-10 grid gap-8 sm:mt-12 sm:grid-cols-3">
            {STATS.map((stat, i) => (
              <div key={stat.label} className="text-center">
                <p data-stat-figure className="font-serif text-4xl font-semibold tabular-nums text-gold sm:text-5xl">
                  <span
                    ref={(el) => {
                      numberRefs.current[i] = el;
                    }}
                  >
                    {format(stat, stat.value)}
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
