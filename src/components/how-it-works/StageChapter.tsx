"use client";

import { useRef } from "react";
import { gsap } from "@/lib/gsap";
import { useScrollScene } from "@/lib/useScrollScene";

export type Stage = {
  id: string;
  index: string;
  title: string;
  description: string;
  logLines: string[];
};

// One full-screen, pinned, scrubbed HUD chapter per stage
// (docs/REDESIGN_BRIEF.md /how-it-works spec). Thin neon-line panel,
// monospace uppercase labels, a streaming log readout — all SAMPLE data,
// clearly labeled. Markup renders the finished state (every log line
// present, status COMPLETE) so prefers-reduced-motion gets a readable,
// static page; the scene rewinds it and scrubs the reveal.
export default function StageChapter({ stage, total }: { stage: Stage; total: number }) {
  const sectionRef = useRef<HTMLElement>(null);

  useScrollScene(sectionRef, (section) => {
    const q = gsap.utils.selector(section);
    const lines = q("[data-log-line]");
    const statusInit = q("[data-status-init]");
    const statusActive = q("[data-status-active]");
    const statusDone = q("[data-status-done]");

    gsap.set(lines, { opacity: 0, y: 8 });
    gsap.set(statusInit, { opacity: 1 });
    gsap.set([statusActive, statusDone], { opacity: 0 });
    gsap.set(q("[data-panel]"), { opacity: 0, y: 24 });
    gsap.set(q("[data-scan]"), { scaleX: 0 });

    const tl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: section,
        start: "top top",
        end: "+=140%",
        pin: true,
        scrub: true,
      },
    });

    tl.to(q("[data-panel]"), { opacity: 1, y: 0, duration: 0.4, ease: "power2.out" })
      .to(q("[data-scan]"), { scaleX: 1, duration: 0.3 }, 0.1)
      .to(statusInit, { opacity: 0, duration: 0.1 }, 0.3)
      .to(statusActive, { opacity: 1, duration: 0.1 }, 0.32)
      .to(lines, { opacity: 1, y: 0, duration: 0.15, stagger: 1.6 / Math.max(lines.length, 1) }, 0.5)
      .to(statusActive, { opacity: 0, duration: 0.1 }, 2.1)
      .to(statusDone, { opacity: 1, duration: 0.1 }, 2.15)
      .to({}, { duration: 0.4 });
  });

  return (
    <section
      id={stage.id}
      data-chapter={stage.id}
      ref={sectionRef}
      className="relative flex min-h-[100svh] flex-col justify-center overflow-hidden border-t border-border/40 px-4 py-20 sm:px-6"
    >
      <div className="mx-auto grid w-full max-w-5xl items-center gap-8 md:grid-cols-[1fr_1.1fr] md:gap-16">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-accent">
            Stage {stage.index} / {String(total).padStart(2, "0")}
          </p>
          <h2 className="mt-3 font-serif text-2xl leading-tight tracking-tight sm:text-3xl md:text-4xl">
            {stage.title}
          </h2>
          <p className="mt-4 max-w-md text-sm text-muted sm:text-base">{stage.description}</p>
        </div>

        <div
          data-panel
          className="relative overflow-hidden rounded-lg border border-accent/40 bg-surface/70 shadow-[0_0_1px_1px_rgba(155,108,240,0.15),0_0_30px_-12px_rgba(155,108,240,0.5)]"
        >
          <div className="flex items-center justify-between border-b border-accent/30 px-4 py-2.5">
            <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-accent">
              {stage.id.replace(/-/g, "_")}.log
            </span>
            <span className="relative h-4 w-24 font-mono text-[10px] uppercase tracking-widest">
              <span data-status-init className="absolute inset-0 text-right text-muted">
                Initializing
              </span>
              <span data-status-active className="absolute inset-0 text-right text-gold">
                Active
              </span>
              <span data-status-done className="absolute inset-0 text-right text-accent">
                Complete
              </span>
            </span>
          </div>
          <div className="h-px bg-border">
            <div data-scan className="h-px origin-left bg-gradient-to-r from-accent to-gold" />
          </div>
          <div className="flex flex-col gap-2 px-4 py-4">
            {stage.logLines.map((line, i) => (
              <p key={i} data-log-line className="font-mono text-xs leading-relaxed text-foreground/85 sm:text-[13px]">
                <span className="text-muted">[{String(10 + i * 3).padStart(2, "0")}:{String((i * 17) % 60).padStart(2, "0")}]</span>{" "}
                {line}
              </p>
            ))}
            <p className="mt-1 font-mono text-[10px] uppercase tracking-widest text-muted/70">— Sample log, illustrative only</p>
          </div>
        </div>
      </div>
    </section>
  );
}
