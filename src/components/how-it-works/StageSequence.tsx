"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { useScrollScene } from "@/lib/useScrollScene";
import { setActiveStage } from "@/lib/howItWorks/activeStage";
import StageChapter, { type Stage } from "./StageChapter";
import { StageDeviceMockup, StickyDeviceMockup } from "./DeviceMockup";

// The /how-it-works stage sequence: a sticky visual beside a scrolling
// narrative. On lg+ the seven stages' text scrolls in the left column while
// the device mockup stays in view in the right one (CSS sticky within the
// sequence's height, so it releases on its own at either end) and shows
// whichever stage is active. Below lg there's no room to sit side by side,
// so each stage shows its own static mockup above its text instead.
export default function StageSequence({ stages }: { stages: Stage[] }) {
  const sectionRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Active stage = the last stage block whose top has passed the viewport's
  // centre line. The blocks are contiguous, so exactly one owns the centre
  // while the sequence is on screen; above/below it the first/last stage
  // holds, so the mockup never shows a stale state as it scrolls in from
  // either end. Recomputed only when an IntersectionObserver reports a
  // change — a block crossing the centre line, or the sequence
  // entering/leaving the viewport — so a fast jump from anywhere lands on
  // the right stage, and nothing runs per scroll frame.
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const blocks = [...list.querySelectorAll<HTMLElement>("[data-stage-block]")];
    const update = () => {
      const centre = window.innerHeight / 2;
      let stage = 0;
      blocks.forEach((block, i) => {
        if (block.getBoundingClientRect().top <= centre) stage = i;
      });
      setActiveStage(stage);
    };
    const centreBand = new IntersectionObserver(update, { rootMargin: "-50% 0px -50% 0px", threshold: 0 });
    blocks.forEach((block) => centreBand.observe(block));
    const inView = new IntersectionObserver(update);
    inView.observe(list);
    window.addEventListener("resize", update);
    update();
    return () => {
      centreBand.disconnect();
      inView.disconnect();
      window.removeEventListener("resize", update);
      setActiveStage(0);
    };
  }, []);

  // Each stage's text (and, on phones, its mockup) fades + rises in once, like
  // BusinessCards/FinalCta. useScrollScene skips this entirely under
  // prefers-reduced-motion; the markup is already the finished state.
  useScrollScene(sectionRef, (section) => {
    section.querySelectorAll<HTMLElement>("[data-stage-block]").forEach((block) => {
      gsap.fromTo(
        block.children,
        { opacity: 0, y: 28 },
        {
          opacity: 1,
          y: 0,
          duration: 0.7,
          ease: "power3.out",
          stagger: 0.1,
          scrollTrigger: { trigger: block, start: "top 80%" },
        },
      );
    });
  });

  return (
    <section ref={sectionRef} aria-label="How it works, stage by stage" className="relative px-4 pb-16 sm:px-6 lg:pb-24">
      <div className="mx-auto grid max-w-7xl lg:grid-cols-[minmax(0,300px)_minmax(0,1fr)] lg:gap-10 xl:grid-cols-[minmax(0,380px)_minmax(0,1fr)] xl:gap-16">
        <div ref={listRef}>
          {stages.map((stage, i) => (
            <StageChapter key={stage.id} stage={stage} total={stages.length}>
              <div className="lg:hidden">
                <StageDeviceMockup stage={i} />
              </div>
            </StageChapter>
          ))}
        </div>

        {/* The column spans the whole sequence; its child sticks for as long
            as the column is on screen. The navbar is fixed over the top 72px,
            so the mockup centres in the space below it. */}
        <div className="hidden lg:block">
          <div className="sticky top-0 flex h-screen items-center pt-[72px]">
            <StickyDeviceMockup />
          </div>
        </div>
      </div>
    </section>
  );
}
