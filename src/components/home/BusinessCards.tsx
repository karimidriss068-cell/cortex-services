"use client";

import { type PointerEvent, useRef } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { useScrollScene } from "@/lib/useScrollScene";
import { setCardPointer, setChapterProgress } from "@/lib/scene3d/store";
import ChapterHeading from "./ChapterHeading";

// Chapter 6 — Built for Business. EXACTLY 3 cards (brief). Theme: we do the
// work and earn a share of what gets recovered. Pricing is a setup fee plus
// a percentage — never claim "only pay when you get paid" or "no upfront
// cost".
const CARDS = [
  {
    kicker: "We do the work",
    title: "The chasing is off your plate",
    body: "Kortex runs every reminder, call, and text for you. You see where each invoice stands without making a single collection call.",
  },
  {
    kicker: "We share the upside",
    title: "Paid in part from what we recover",
    body: "A one-time setup fee, then a percentage of what Kortex brings back. The more we recover, the more we earn, so we're on the same side.",
  },
  {
    kicker: "Your customers stay yours",
    title: "Firm, never harsh",
    body: "Messages sound like your business, escalate only as needed, and offer payment plans, so customers pay and keep coming back.",
  },
] as const;

export default function BusinessCards() {
  const sectionRef = useRef<HTMLElement>(null);

  // Not pinned — a short section; the cards just stagger in once.
  useScrollScene(sectionRef, (section) => {
    gsap.fromTo(
      section.querySelectorAll("[data-card]"),
      { opacity: 0, y: 32 },
      {
        opacity: 1,
        y: 0,
        duration: 0.7,
        ease: "power3.out",
        stagger: 0.12,
        scrollTrigger: { trigger: section, start: "top 70%" },
      }
    );

    // For the 3D props (scene3d/BusinessCardsScene.tsx): an in-view flag,
    // plus this trigger's progress so the fixed canvas can place the props
    // over the scrolling cards. Separate from the one-shot fade-in above.
    ScrollTrigger.create({
      trigger: section,
      start: "top 90%",
      end: "bottom 10%",
      onEnter: () => setChapterProgress("business", 1),
      onEnterBack: () => setChapterProgress("business", 1),
      onLeave: () => setChapterProgress("business", 0),
      onLeaveBack: () => setChapterProgress("business", 0),
      onUpdate: (self) => setChapterProgress("businessScroll", self.progress),
    });
  });

  // Pointer-tilt for the 3D props. Mouse/pen only: on touch there's no
  // hover, and a finger dragging to scroll would just jerk the prop around.
  const onPointerMove = (i: number) => (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType === "touch") return;
    const r = e.currentTarget.getBoundingClientRect();
    setCardPointer(
      i,
      gsap.utils.clamp(-1, 1, ((e.clientX - r.left) / r.width) * 2 - 1),
      gsap.utils.clamp(-1, 1, ((e.clientY - r.top) / r.height) * 2 - 1),
    );
  };

  return (
    <section id="built-for-business" data-chapter="business" ref={sectionRef} className="px-4 py-24 sm:px-6">
      <ChapterHeading
        index="06"
        eyebrow="Built for business"
        title="We do the work. We earn a share of what comes back."
      />
      <div className="mx-auto mt-12 grid max-w-6xl gap-5 md:grid-cols-3 md:gap-6">
        {CARDS.map((card, i) => (
          <article
            key={card.title}
            data-card
            data-business-card
            onPointerMove={onPointerMove(i)}
            onPointerLeave={() => setCardPointer(i, 0, 0)}
            className="relative overflow-hidden rounded-2xl border border-border bg-surface p-6 sm:p-7"
          >
            <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent/60 to-transparent" />
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-accent">
              <span className="text-muted">0{i + 1}</span> · {card.kicker}
            </p>
            <h3 className="mt-4 font-serif text-xl text-foreground">{card.title}</h3>
            <p className="mt-3 text-sm leading-relaxed text-muted">{card.body}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
