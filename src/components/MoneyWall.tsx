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

function MarqueeRow({ reverse = false, speed = 46 }: { reverse?: boolean; speed?: number }) {
  const rowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const row = rowRef.current;
    if (reduceMotion || !row) return;

    const tween = reverse
      ? gsap.fromTo(row, { xPercent: -50 }, { xPercent: 0, duration: speed, ease: "linear", repeat: -1 })
      : gsap.to(row, { xPercent: -50, duration: speed, ease: "linear", repeat: -1 });

    return () => {
      tween.kill();
    };
  }, [reverse, speed]);

  const items = [...AMOUNTS, ...AMOUNTS];

  return (
    <div className="flex overflow-hidden">
      <div ref={rowRef} className="flex shrink-0 gap-6 pr-6">
        {items.map((amount, i) => (
          <span
            key={i}
            className="money-wall-chip whitespace-nowrap rounded-full border px-5 py-2 font-mono text-sm"
            style={{ color: "var(--wall-color, var(--muted))", borderColor: "var(--wall-border, var(--border))" }}
          >
            {amount}{" "}
            <span className="money-wall-label ml-1 text-xs uppercase tracking-widest">
              overdue
            </span>
          </span>
        ))}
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

    if (reduceMotion) {
      container.style.setProperty("--wall-color", "#d9b872");
      const labels = container.querySelectorAll<HTMLElement>(".money-wall-label");
      labels.forEach((label) => {
        label.textContent = "recovered";
      });
      return;
    }

    const labels = container.querySelectorAll<HTMLElement>(".money-wall-label");
    let isRecovered = false;

    const trigger = ScrollTrigger.create({
      trigger: container,
      start: "top bottom",
      end: "bottom top",
      scrub: true,
      onUpdate: (self) => {
        const p = self.progress;
        container.style.setProperty(
          "--wall-color",
          gsap.utils.interpolate("#8a5a72", "#d9b872", p)
        );
        container.style.setProperty(
          "--wall-border",
          p > 0.5 ? "rgba(217,184,114,0.35)" : "rgba(155,108,240,0.18)"
        );

        const recovered = p > 0.5;
        if (recovered !== isRecovered) {
          isRecovered = recovered;
          labels.forEach((label) => {
            label.textContent = recovered ? "recovered" : "overdue";
          });
        }
      },
    });

    return () => {
      trigger.kill();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative overflow-hidden border-y border-border/60 bg-surface/30 py-10"
    >
      <div className="flex flex-col gap-6 [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]">
        <MarqueeRow speed={46} />
        <MarqueeRow reverse speed={56} />
      </div>
    </div>
  );
}
