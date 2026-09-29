"use client";

import { useRef } from "react";
import { gsap } from "@/lib/gsap";
import { useScrollScene } from "@/lib/useScrollScene";
import { setChapterProgress } from "@/lib/scene3d/store";

export type Stage = {
  id: string;
  index: string;
  title: string;
  description: string;
  logLines: string[];
  icon: StageIconName;
};

export type StageIconName =
  | "connect"
  | "monitor"
  | "email"
  | "call"
  | "sms"
  | "payment"
  | "reporting";

// Thin line-art HUD glyphs, one per stage, so the seven chapters read as
// distinct instrument readouts rather than one component repeated with
// different copy (docs/design-research.md, "Futuristic HUD look").
function StageIcon({ name, className }: { name: StageIconName; className?: string }) {
  const common = {
    className,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.4,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  switch (name) {
    case "connect":
      return (
        <svg {...common}>
          <path d="M8 12h8" />
          <path d="M9.5 6.5 7 4 4 7l2.5 2.5" />
          <path d="M14.5 17.5 17 20l3-3-2.5-2.5" />
        </svg>
      );
    case "monitor":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.5" />
          <circle cx="12" cy="12" r="2" />
          <path d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2" />
        </svg>
      );
    case "email":
      return (
        <svg {...common}>
          <rect x="3.5" y="5.5" width="17" height="13" rx="1.5" />
          <path d="M4 7l8 6 8-6" />
        </svg>
      );
    case "call":
      return (
        <svg {...common}>
          <path d="M5 4.5c1.2 0 2.4.3 2.7 1.2l.9 2.5c.2.6 0 1.3-.5 1.7l-1.4 1.2a11 11 0 0 0 5.2 5.2l1.2-1.4c.4-.5 1.1-.7 1.7-.5l2.5.9c.9.3 1.2 1.5 1.2 2.7 0 1.6-1.3 2.9-2.9 2.6C9.6 19.9 4.1 14.4 3.4 8.4 3.1 6.8 4.4 4.5 5 4.5z" />
        </svg>
      );
    case "sms":
      return (
        <svg {...common}>
          <path d="M4 5.5h16v10H9l-3.5 3v-3H4z" />
          <path d="M7.5 9.5h9M7.5 12.5h5.5" />
        </svg>
      );
    case "payment":
      return (
        <svg {...common}>
          <rect x="3" y="6" width="18" height="12" rx="1.5" />
          <path d="M3 10h18" />
          <path d="M7 14.5h4" />
        </svg>
      );
    case "reporting":
      return (
        <svg {...common}>
          <path d="M4 20V10M10 20V6M16 20v-8M20 20V4" />
        </svg>
      );
    default:
      return null;
  }
}

// One full-screen, pinned, scrubbed HUD chapter per stage
// (docs/REDESIGN_BRIEF.md /how-it-works spec). Thin neon-line panel,
// monospace uppercase labels, a streaming log readout — all SAMPLE data,
// clearly labeled. Markup renders the finished state (every log line
// present, status COMPLETE) so prefers-reduced-motion gets a readable,
// static page; the scene rewinds it and scrubs the reveal.
export default function StageChapter({ stage, total }: { stage: Stage; total: number }) {
  const sectionRef = useRef<HTMLElement>(null);
  const stageNumber = parseInt(stage.index, 10) - 1; // "01" -> 0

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
        // For the 3D layer (scene3d/HowItWorksScene.tsx). Only a trigger
        // whose progress is changing fires this, so the last writer is the
        // stage actually pinned/scrubbing.
        onUpdate: (self) => {
          setChapterProgress("howItWorksStage", stageNumber);
          setChapterProgress("howItWorksProgress", self.progress);
        },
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

  // Alternate which side the panel sits on so seven back-to-back chapters
  // that share one component don't read as the exact same slide repeated
  // seven times (docs/design-research.md flags repetition risk for a
  // shared-component sequence). Mobile stays single-column regardless.
  const reversed = total > 0 && stageNumber % 2 === 1;

  return (
    <section
      id={stage.id}
      data-chapter={stage.id}
      data-hiw-stage={stageNumber}
      ref={sectionRef}
      className="relative flex min-h-[100svh] flex-col justify-center overflow-hidden border-t border-border/40 px-4 py-20 sm:px-6"
    >
      <div className="mx-auto grid w-full max-w-5xl items-center gap-8 md:grid-cols-[1fr_1.1fr] md:gap-16">
        <div className={reversed ? "md:order-2" : undefined}>
          <p className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.3em] text-accent">
            <StageIcon name={stage.icon} className="h-4 w-4 text-gold" />
            Stage {stage.index} / {String(total).padStart(2, "0")}
          </p>
          <h2 className="mt-3 font-serif text-2xl leading-tight tracking-tight sm:text-3xl md:text-4xl">
            {stage.title}
          </h2>
          <p className="mt-4 max-w-md text-sm text-muted sm:text-base">{stage.description}</p>
        </div>

        <div
          data-panel
          className={`relative overflow-hidden rounded-sm border border-accent/50 bg-surface/80 shadow-[0_0_0_1px_rgba(155,108,240,0.12),0_0_22px_-8px_rgba(155,108,240,0.75)] ${
            reversed ? "md:order-1" : ""
          }`}
        >
          {/* HUD corner brackets — the "targeting frame" cue that keeps this
              panel reading as instrument-panel rather than the softer
              rounded glass cards used on the homepage. */}
          <span aria-hidden="true" className="pointer-events-none absolute -left-px -top-px h-3 w-3 border-l border-t border-gold/70" />
          <span aria-hidden="true" className="pointer-events-none absolute -right-px -top-px h-3 w-3 border-r border-t border-gold/70" />
          <span aria-hidden="true" className="pointer-events-none absolute -left-px -bottom-px h-3 w-3 border-b border-l border-gold/70" />
          <span aria-hidden="true" className="pointer-events-none absolute -right-px -bottom-px h-3 w-3 border-b border-r border-gold/70" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.06]"
            style={{
              backgroundImage: "repeating-linear-gradient(0deg, #fff 0px, #fff 1px, transparent 1px, transparent 3px)",
            }}
          />
          <div className="flex items-center justify-between border-b border-accent/30 px-4 py-2.5">
            <span className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.25em] text-accent">
              <StageIcon name={stage.icon} className="h-3.5 w-3.5" />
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
            <p className="mt-1 font-mono text-[10px] uppercase tracking-widest text-muted">— Sample log, illustrative only</p>
          </div>
        </div>
      </div>
    </section>
  );
}
