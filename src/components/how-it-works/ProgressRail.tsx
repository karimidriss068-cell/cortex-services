"use client";

import { useRef } from "react";
import { useScrollScene } from "@/lib/useScrollScene";
import { ScrollTrigger } from "@/lib/gsap";

// A single fixed vertical rail mapped to overall page scroll progress —
// one ScrollTrigger for the whole page, not one per stage
// (docs/design-research.md, "Side progress rail").
export default function ProgressRail({ stages }: { stages: { id: string }[] }) {
  const railRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);
  const tickRefs = useRef<Array<HTMLSpanElement | null>>([]);

  useScrollScene(railRef, () => {
    const fill = fillRef.current;
    if (!fill) return;

    ScrollTrigger.create({
      trigger: document.body,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      onUpdate: (self) => {
        // transform (compositor-only) instead of height (layout-triggering)
        // — see the "Scroll problem" section of docs/REDESIGN_BRIEF.md.
        fill.style.transform = `scaleY(${self.progress})`;
        const active = Math.min(stages.length - 1, Math.floor(self.progress * stages.length));
        tickRefs.current.forEach((tick, i) => {
          tick?.classList.toggle("bg-gold", i <= active);
          tick?.classList.toggle("bg-border", i > active);
        });
      },
    });
  });

  return (
    <div
      ref={railRef}
      className="pointer-events-none fixed right-4 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-center gap-0 sm:right-6 lg:flex"
      aria-hidden="true"
    >
      <div className="relative h-64 w-px bg-border">
        <div
          ref={fillRef}
          className="absolute left-0 top-0 h-full w-px origin-top bg-gold"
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
            className="h-1.5 w-1.5 -translate-x-[3px] rounded-full bg-border"
          />
        ))}
      </div>
    </div>
  );
}
