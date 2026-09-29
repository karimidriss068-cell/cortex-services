"use client";

import { useRef } from "react";
import { gsap } from "@/lib/gsap";
import { useScrollScene } from "@/lib/useScrollScene";
import { setChapterProgress } from "@/lib/scene3d/store";
import ChapterHeading from "./ChapterHeading";
import SampleBadge from "./SampleBadge";

// Chapter 4 — an outbound call (live waveform) and an SMS thread that
// negotiates a payment plan. SAMPLE conversation, not a real customer.

const BARS = 36;
// Fixed pseudo-random bar heights so server and client render the same.
const BAR_HEIGHTS = Array.from({ length: BARS }, (_, i) => 0.25 + 0.75 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.6)));

const MESSAGES: { from: "agent" | "customer"; text: string }[] = [
  { from: "agent", text: "Hi Dan, it's Kortex for Brightline Electric. Invoice #3318 ($4,280) is 38 days past due. Pay here: pay.link/3318" },
  { from: "customer", text: "Sorry — tight month. Can I split it?" },
  { from: "agent", text: "Of course. $2,140 today and $2,140 on the 15th. Want the plan link?" },
  { from: "customer", text: "Yes please. Paying the first half now." },
];

export default function CallsSmsChapter() {
  const sectionRef = useRef<HTMLElement>(null);

  useScrollScene(sectionRef, (section) => {
    const q = gsap.utils.selector(section);
    const bars = q("[data-bar]");
    const bubbles = q("[data-bubble]");

    gsap.set(q("[data-call]"), { opacity: 0, y: 24 });
    gsap.set(q("[data-call-dialing]"), { opacity: 1 });
    gsap.set(q("[data-call-live], [data-call-summary]"), { opacity: 0 });
    gsap.set(bars, { scaleY: 0.08 });
    gsap.set(q("[data-phone]"), { opacity: 0, y: 24 });
    gsap.set(bubbles, { opacity: 0, y: 14, scale: 0.96 });

    // Two layers per bar so no element has two tweens fighting over it:
    // the scroll timeline scrubs the outer bar (call volume envelope), and
    // this time loop wiggles the inner bar (speech). Transform only, and it
    // only runs while the chapter is pinned on screen and the call is live.
    const talk = gsap.timeline({ repeat: -1, paused: true });
    talk.to(q("[data-bar-inner]"), {
      scaleY: (i: number) => 0.35 + 0.65 * BAR_HEIGHTS[(i * 7) % BARS],
      duration: 0.22,
      ease: "sine.inOut",
      stagger: { each: 0.02, from: "center", yoyo: true, repeat: 1 },
    });

    let callLive = false;
    let onScreen = false;
    const syncTalk = () => (callLive && onScreen ? talk.play() : talk.pause());

    const tl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: section,
        start: "top top",
        end: "+=170%",
        pin: true,
        scrub: true,
        onToggle: (self) => {
          onScreen = self.isActive;
          syncTalk();
        },
        onUpdate: (self) => {
          setChapterProgress("call", self.progress);
          const live = self.progress > 0.18 && self.progress < 0.55;
          if (live !== callLive) {
            callLive = live;
            syncTalk();
          }
        },
      },
    });

    tl.to(q("[data-call]"), { opacity: 1, y: 0, duration: 0.4, ease: "power2.out" })
      .to(q("[data-call-dialing]"), { opacity: 0, duration: 0.15 }, 0.8)
      .to(q("[data-call-live]"), { opacity: 1, duration: 0.15 }, 0.85)
      .to(bars, { scaleY: (i: number) => BAR_HEIGHTS[i], duration: 0.3, stagger: 0.004 }, 0.85)
      .to(q("[data-phone]"), { opacity: 1, y: 0, duration: 0.4, ease: "power2.out" }, 1.4)
      .to(bars, { scaleY: 0.08, duration: 0.3 }, 2.4)
      .to(q("[data-call-live]"), { opacity: 0, duration: 0.15 }, 2.5)
      .to(q("[data-call-summary]"), { opacity: 1, duration: 0.15 }, 2.55);

    bubbles.forEach((bubble, i) => {
      tl.to(bubble, { opacity: 1, y: 0, scale: 1, duration: 0.3, ease: "back.out(1.6)" }, 1.8 + i * 0.6);
    });
    tl.to({}, { duration: 0.6 });
  });

  return (
    <section
      id="calls-sms"
      data-chapter="calls-sms"
      ref={sectionRef}
      className="relative flex min-h-[100svh] flex-col justify-center overflow-hidden px-4 pb-10 pt-20 sm:px-6 md:pt-24"
    >
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_30%_60%,rgba(109,63,199,0.14),transparent_60%)]" />
      <div className="mx-auto grid w-full max-w-6xl items-center gap-5 md:grid-cols-2 md:gap-14">
        <div className="flex flex-col gap-5 md:gap-8">
          <ChapterHeading
            index="03"
            eyebrow="Call & SMS agents"
            align="left"
            title="When email goes quiet, Kortex calls — then texts."
            lede="Polite calls, short texts, and payment plans agreed in the thread."
          />

          {/* Outbound call */}
          <div data-call className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full border border-accent/50 bg-accent/10">
                  <svg viewBox="0 0 24 24" className="h-4 w-4 text-accent" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
                    <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />
                  </svg>
                </span>
                <div>
                  <p className="text-sm font-medium text-foreground">Outbound call · Dan K.</p>
                  <div className="relative h-4 font-mono text-[10px] uppercase tracking-widest">
                    <span data-call-dialing className="absolute inset-0 whitespace-nowrap text-muted opacity-0">Dialing…</span>
                    <span data-call-live className="absolute inset-0 whitespace-nowrap text-accent opacity-0">Live · 00:42</span>
                    <span data-call-summary className="absolute inset-0 whitespace-nowrap text-gold">Plan agreed · 1:58</span>
                  </div>
                </div>
              </div>
              <SampleBadge />
            </div>
            <div className="mt-4 flex h-12 items-center gap-[3px]" aria-hidden="true">
              {BAR_HEIGHTS.map((h, i) => (
                <span
                  key={i}
                  data-bar
                  className="h-full flex-1 origin-center"
                  style={{ transform: `scaleY(${h})` }}
                >
                  <span
                    data-bar-inner
                    className="block h-full w-full origin-center rounded-full bg-gradient-to-t from-accent-secondary to-accent"
                  />
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* SMS thread */}
        <div
          data-phone
          className="mx-auto w-full max-w-sm rounded-[1.75rem] border border-border bg-surface-elevated p-3 shadow-[0_30px_80px_-30px_rgba(109,63,199,0.6)]"
        >
          <div className="flex items-center justify-between px-2 pb-2 pt-1">
            <p className="font-mono text-[10px] uppercase tracking-widest text-muted">SMS · Dan K.</p>
            <SampleBadge />
          </div>
          <div className="flex flex-col gap-2 rounded-[1.25rem] bg-background/60 p-3">
            {MESSAGES.map((m, i) => (
              <p
                key={i}
                data-bubble
                className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-[13px] leading-snug ${
                  m.from === "agent"
                    ? "self-end rounded-br-md bg-accent text-background"
                    : "self-start rounded-bl-md border border-border bg-surface text-foreground"
                }`}
              >
                {m.text}
              </p>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
