"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { BOOKING_URL } from "@/lib/constants";

export default function FinalCta() {
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const card = cardRef.current;
    if (!card) return;

    if (reduceMotion) {
      gsap.set(card, { opacity: 1, y: 0 });
      return;
    }

    const tween = gsap.fromTo(
      card,
      { opacity: 0, y: 28 },
      {
        opacity: 1,
        y: 0,
        duration: 0.7,
        ease: "power3.out",
        scrollTrigger: { trigger: card, start: "top 80%" },
      }
    );

    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
    };
  }, []);

  return (
    <section id="book-a-call" className="relative overflow-hidden px-6 py-24">
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[480px] w-[480px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/10 blur-3xl" />

      <div
        ref={cardRef}
        className="relative mx-auto max-w-3xl rounded-3xl border border-border bg-gradient-to-br from-surface to-background px-8 py-16 text-center"
      >
        <h2 className="font-serif text-3xl tracking-tight sm:text-4xl">
          Ready to get paid for the work you already did?
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-muted">
          Tell us about your outstanding invoices and we&apos;ll show you
          exactly how much Kortex Recover could get back for your business.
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
