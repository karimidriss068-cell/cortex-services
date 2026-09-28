"use client";

import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";

// PLACEHOLDER dollar amounts for the visual drift effect only — not real data.
const AMOUNTS = [
  "$4,280",
  "$11,950",
  "$2,430",
  "$18,400",
  "$6,700",
  "$9,150",
  "$3,860",
  "$14,200",
];

function Chips({ recovered }: { recovered: boolean }) {
  const items = [...AMOUNTS, ...AMOUNTS];
  return (
    <>
      {items.map((amount, i) => (
        <span
          key={i}
          className={`whitespace-nowrap rounded-full border px-5 py-2 font-mono text-sm ${
            recovered ? "border-gold/35 text-gold" : "border-border text-[#8a5a72]"
          }`}
        >
          {amount}{" "}
          <span className="ml-1 text-xs uppercase tracking-widest">
            {recovered ? "recovered" : "overdue"}
          </span>
        </span>
      ))}
    </>
  );
}

// Each row renders the "overdue" chips with an identical "recovered" copy
// stacked exactly on top. The scroll-driven flip is then a crossfade of
// that one layer's opacity (compositor-only), instead of re-coloring every
// chip on every scroll tick (style recalc + repaint of the whole band).
function MarqueeRow({ reverse = false }: { reverse?: boolean }) {
  return (
    <div className="flex overflow-hidden">
      <div data-marquee={reverse ? "reverse" : "forward"} className="relative flex shrink-0">
        <div className="flex shrink-0 gap-6 pr-6">
          <Chips recovered={false} />
        </div>
        <div
          data-recovered-layer
          aria-hidden="true"
          className="absolute inset-0 flex shrink-0 gap-6 pr-6 opacity-0 will-change-[opacity]"
        >
          <Chips recovered />
        </div>
      </div>
    </div>
  );
}

export default function MoneyWall() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const container = containerRef.current;
    if (!container) return;

    const layers = container.querySelectorAll<HTMLElement>("[data-recovered-layer]");

    if (reduceMotion) {
      gsap.set(layers, { opacity: 1 });
      return;
    }

    const rows = container.querySelectorAll<HTMLElement>("[data-marquee]");
    const marquees = Array.from(rows, (row) =>
      row.dataset.marquee === "reverse"
        ? gsap.fromTo(row, { xPercent: -50 }, { xPercent: 0, duration: 56, ease: "none", repeat: -1, paused: true })
        : gsap.to(row, { xPercent: -50, duration: 46, ease: "none", repeat: -1, paused: true })
    );

    // Only run the marquees while the band is on screen.
    const visibility = ScrollTrigger.create({
      trigger: container,
      start: "top bottom",
      end: "bottom top",
      onToggle: (self) => marquees.forEach((m) => (self.isActive ? m.play() : m.pause())),
    });

    const flip = gsap.fromTo(
      layers,
      { opacity: 0 },
      {
        opacity: 1,
        ease: "none",
        scrollTrigger: { trigger: container, start: "top 75%", end: "bottom 25%", scrub: true },
      }
    );

    return () => {
      visibility.kill();
      flip.scrollTrigger?.kill();
      flip.kill();
      marquees.forEach((m) => m.kill());
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative overflow-hidden border-y border-border/60 bg-surface/30 py-10"
    >
      <div className="flex flex-col gap-6 [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]">
        <MarqueeRow />
        <MarqueeRow reverse />
      </div>
    </div>
  );
}
