"use client";

import Link from "next/link";
import { useRef } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { useScrollScene } from "@/lib/useScrollScene";
import { setChapterProgress } from "@/lib/scene3d/store";
import { BOOKING_URL } from "@/lib/constants";

export default function FinalCta() {
  const sectionRef = useRef<HTMLElement>(null);

  useScrollScene(sectionRef, (section) => {
    gsap.fromTo(
      section.querySelector("[data-cta-card]"),
      { opacity: 0, y: 28 },
      {
        opacity: 1,
        y: 0,
        duration: 0.7,
        ease: "power3.out",
        scrollTrigger: { trigger: section, start: "top 75%" },
      }
    );

    // For the 3D K (scene3d/FinalCtaScene.tsx): an in-view flag plus this
    // trigger's progress, so the fixed canvas can place the K over the
    // scrolling section (same pattern as BusinessCards.tsx). Starts 100px
    // below the viewport because the K sits above the card and pokes ~50px
    // above the section's top — so it's never cut off while still on screen.
    ScrollTrigger.create({
      trigger: section,
      start: "top bottom+=100",
      end: "bottom 10%",
      onEnter: () => setChapterProgress("finalCta", 1),
      onEnterBack: () => setChapterProgress("finalCta", 1),
      onLeave: () => setChapterProgress("finalCta", 0),
      onLeaveBack: () => setChapterProgress("finalCta", 0),
      onUpdate: (self) => setChapterProgress("finalCtaScroll", self.progress),
    });
  });

  return (
    <section id="book-a-call" data-chapter="final-cta" ref={sectionRef} className="relative overflow-hidden px-4 py-24 sm:px-6">
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[480px] w-[480px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/10 blur-3xl" />

      <div
        data-cta-card
        data-final-cta-card
        className="relative mx-auto max-w-3xl rounded-3xl border border-border bg-gradient-to-br from-surface to-background px-8 py-16 text-center"
      >
        <h2 className="font-serif text-3xl tracking-tight sm:text-4xl">
          Ready to get paid for the work you already did?
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-muted">
          Tell us about your outstanding invoices and we&apos;ll show you
          what Kortex Recover could get back for your business.
        </p>
        <Link
          href={BOOKING_URL}
          className="mt-8 inline-block rounded-full bg-accent px-8 py-3 text-sm font-semibold text-background shadow-[0_0_30px_rgba(155,108,240,0.35)] transition-opacity hover:opacity-90"
        >
          Book a Call
        </Link>
      </div>
    </section>
  );
}
