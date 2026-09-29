"use client";

import { useEffect, useRef } from "react";
import { subscribeActiveStage } from "@/lib/howItWorks/activeStage";

// A fixed vertical rail with one tick per stage, lit up to the stage the
// sticky mockup is showing (lib/howItWorks/activeStage.ts) so the two never
// disagree. Driven by the active stage rather than raw page progress: the
// sequence no longer spans the page evenly (header, then seven stages, then
// the CTA). Transform-only fill (compositor-friendly); the easing between
// stages drops out under prefers-reduced-motion.
export default function ProgressRail({ stages }: { stages: { id: string }[] }) {
  const fillRef = useRef<HTMLDivElement>(null);
  const tickRefs = useRef<Array<HTMLSpanElement | null>>([]);

  useEffect(
    () =>
      subscribeActiveStage((active) => {
        if (fillRef.current) fillRef.current.style.transform = `scaleY(${active / Math.max(1, stages.length - 1)})`;
        tickRefs.current.forEach((tick, i) => {
          tick?.classList.toggle("bg-gold", i <= active);
          tick?.classList.toggle("bg-border", i > active);
        });
      }),
    [stages.length],
  );

  return (
    <div
      className="pointer-events-none fixed right-4 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-center gap-0 sm:right-6 lg:flex"
      aria-hidden="true"
    >
      <div className="relative h-64 w-px bg-border">
        <div
          ref={fillRef}
          className="absolute left-0 top-0 h-full w-px origin-top bg-gold transition-transform duration-300 motion-reduce:transition-none"
          style={{ transform: "scaleY(0)" }}
        />
      </div>
      <div className="absolute flex h-64 flex-col justify-between py-0.5">
        {stages.map((stage, i) => (
          <span
            key={stage.id}
            ref={(el) => {
              tickRefs.current[i] = el;
            }}
            className={`h-1.5 w-1.5 -translate-x-[3px] rounded-full ${i === 0 ? "bg-gold" : "bg-border"}`}
          />
        ))}
      </div>
    </div>
  );
}
