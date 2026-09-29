"use client";

import { useRef, useState } from "react";
import { gsap } from "@/lib/gsap";
import { useScrollScene } from "@/lib/useScrollScene";
import { setChapterProgress } from "@/lib/scene3d/store";
import SampleToasts, { type SampleToast } from "@/components/SampleToasts";
import ChapterHeading from "./ChapterHeading";
import SampleBadge from "./SampleBadge";

// Chapter 3 — an overdue invoice, an email that writes itself, sends, and
// a payment link that comes back paid. SAMPLE data throughout.

const EMAIL_BODY =
  "Hi Rosa — hope the new roof is holding up well. A quick note that invoice #4821 for $6,700 is now past due. You can pay securely in a minute with the link below, or reply here if a payment plan would help.";

// Timeline progress at which each sample toast appears.
const TOASTS: (SampleToast & { at: number })[] = [
  { id: "sent", message: "Reminder sent to Rosa A.", at: 0.5 },
  { id: "opened", message: "Payment link opened", at: 0.68 },
  { id: "paid", message: "Invoice #4821 marked paid — $6,700", at: 0.86 },
];

function toastFor(progress: number) {
  let id: string | null = null;
  for (const t of TOASTS) if (progress >= t.at) id = t.id;
  return id;
}

export default function EmailChapter() {
  const sectionRef = useRef<HTMLElement>(null);
  // Markup shows the finished state (for reduced motion): last toast up.
  const [toastId, setToastId] = useState<string | null>("paid");

  useScrollScene(sectionRef, (section) => {
    const q = gsap.utils.selector(section);
    const words = q("[data-word]");

    gsap.set(q("[data-invoice]"), { opacity: 0, y: 24 });
    gsap.set(q("[data-email]"), { opacity: 0, y: 24 });
    gsap.set(words, { opacity: 0 });
    gsap.set(q("[data-status-sent], [data-pay-paid]"), { opacity: 0 });
    gsap.set(q("[data-status-draft], [data-pay-opened]"), { opacity: 1 });
    gsap.set(q("[data-pay]"), { opacity: 0, y: 24 });
    gsap.set(q("[data-send-beam]"), { scaleX: 0 });
    setToastId(null);

    let shown: string | null = null;
    const tl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: section,
        start: "top top",
        end: "+=170%",
        pin: true,
        scrub: true,
        onUpdate: (self) => {
          setChapterProgress("email", self.progress);
          // React state only changes when the toast actually changes —
          // never once per scroll tick.
          const next = self.isActive ? toastFor(self.progress) : null;
          if (next !== shown) {
            shown = next;
            setToastId(next);
          }
        },
        onToggle: (self) => {
          if (!self.isActive && shown !== null) {
            shown = null;
            setToastId(null);
          }
        },
      },
    });

    tl.to(q("[data-invoice]"), { opacity: 1, y: 0, duration: 0.5, ease: "power2.out" })
      .to(q("[data-email]"), { opacity: 1, y: 0, duration: 0.5, ease: "power2.out" }, 0.35)
      .to(words, { opacity: 1, duration: 0.05, stagger: 2.2 / words.length }, 0.8)
      // send
      .to(q("[data-status-draft]"), { opacity: 0, duration: 0.15 }, 3.1)
      .to(q("[data-status-sent]"), { opacity: 1, duration: 0.15 }, 3.15)
      .to(q("[data-send-beam]"), { scaleX: 1, duration: 0.5, ease: "power1.in" }, 3.2)
      // payment link comes back
      .to(q("[data-pay]"), { opacity: 1, y: 0, duration: 0.45, ease: "power2.out" }, 3.6)
      .to(q("[data-pay-opened]"), { opacity: 0, duration: 0.2 }, 4.4)
      .to(q("[data-pay-paid]"), { opacity: 1, duration: 0.2 }, 4.45)
      .to({}, { duration: 0.6 });
  });

  return (
    <section
      id="emails"
      data-chapter="emails"
      ref={sectionRef}
      className="relative flex min-h-[100svh] flex-col justify-center overflow-hidden px-4 pb-24 pt-24 sm:px-6 md:pb-16"
    >
      <div className="mx-auto grid w-full max-w-6xl items-center gap-6 md:grid-cols-[0.85fr_1.15fr] md:gap-14">
        <div className="flex flex-col gap-6 md:gap-10">
          <ChapterHeading
            index="02"
            eyebrow="Email agent"
            align="left"
            title="The reminder writes itself — in your voice."
            lede="Friendly first, firmer only if it has to be. Every email carries a payment link."
          />

          {/* Overdue invoice */}
          <div
            data-invoice
            className="rounded-2xl border border-border bg-surface p-4 sm:p-5"
          >
            <div className="flex items-center justify-between gap-3">
              <p className="font-mono text-xs uppercase tracking-widest text-muted">Invoice #4821</p>
              <SampleBadge />
            </div>
            <div className="mt-3 flex items-end justify-between gap-3">
              <div>
                <p className="text-sm text-muted">Roof replacement · Rosa A.</p>
                <p className="mt-1 font-serif text-3xl text-foreground">$6,700</p>
              </div>
              <span className="rounded-full border border-[#8a5a72]/50 bg-[#8a5a72]/10 px-3 py-1 font-mono text-[11px] uppercase tracking-widest text-[#d59ab8]">
                42 days overdue
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          {/* Email composing */}
          <div data-email className="overflow-hidden rounded-2xl border border-border bg-surface-elevated">
            <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
              <div className="min-w-0 text-xs text-muted">
                <p className="truncate">
                  <span className="text-muted/70">To</span> rosa.a@example.com
                </p>
                <p className="mt-0.5 truncate text-foreground">Invoice #4821 — a quick reminder</p>
              </div>
              <div className="relative h-6 w-[92px] shrink-0 font-mono text-[10px] uppercase tracking-widest">
                <span
                  data-status-draft
                  className="absolute inset-0 flex items-center justify-center rounded-full border border-border text-muted opacity-0"
                >
                  Drafting
                </span>
                <span
                  data-status-sent
                  className="absolute inset-0 flex items-center justify-center rounded-full border border-accent/60 bg-accent/15 text-accent"
                >
                  Sent 9:14
                </span>
              </div>
            </div>
            <p className="px-4 py-4 text-[15px] leading-relaxed text-foreground/90 sm:px-5 sm:py-5">
              {EMAIL_BODY.split(" ").map((word, i) => (
                <span key={i} data-word>
                  {word}{" "}
                </span>
              ))}
            </p>
            <div className="px-4 pb-4 sm:px-5 sm:pb-5">
              <span className="inline-flex rounded-full bg-accent px-4 py-1.5 text-xs font-semibold text-background">
                Pay invoice #4821
              </span>
            </div>
            <div className="h-px bg-border">
              <div data-send-beam className="h-px origin-left bg-gradient-to-r from-accent to-gold" />
            </div>
          </div>

          {/* Payment comes back */}
          <div
            data-pay
            className="flex items-center justify-between gap-3 rounded-2xl border border-gold/30 bg-surface px-4 py-3 sm:px-5"
          >
            <div className="relative h-5 flex-1 text-sm">
              <span data-pay-opened className="absolute inset-0 text-muted opacity-0">
                Payment link opened…
              </span>
              <span data-pay-paid className="absolute inset-0 text-foreground">
                Paid in full via payment link
              </span>
            </div>
            <span className="font-serif text-xl text-gold">$6,700</span>
            <SampleBadge />
          </div>
        </div>
      </div>

      <SampleToasts
        toasts={TOASTS}
        activeId={toastId}
        className="absolute inset-x-4 bottom-6 justify-center sm:inset-x-auto sm:left-6 sm:justify-start"
      />
    </section>
  );
}
