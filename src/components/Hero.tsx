"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import HeroCanvas from "./HeroCanvas";
import { BOOKING_URL, HERO_VIDEO_LOOP } from "@/lib/constants";
import { setChapterProgress } from "@/lib/scene3d/store";

const HEADLINE = "Stop chasing the money you already earned.".split(" ");
const GOLD_FROM_INDEX = 4;

export default function Hero() {
  const sectionRef = useRef<HTMLElement>(null);
  const headlineRef = useRef<HTMLHeadingElement>(null);
  const subRef = useRef<HTMLParagraphElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);
  const trustRef = useRef<HTMLParagraphElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const sourceWebmRef = useRef<HTMLSourceElement>(null);
  const sourceMp4Ref = useRef<HTMLSourceElement>(null);

  // Defer the video fetch until after mount so it never blocks first paint.
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !sourceWebmRef.current || !sourceMp4Ref.current) return;
    sourceWebmRef.current.src = `/videos/hero-loop-${HERO_VIDEO_LOOP}.webm`;
    sourceMp4Ref.current.src = `/videos/hero-loop-${HERO_VIDEO_LOOP}.mp4`;
    video.load();
  }, []);

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const headline = headlineRef.current;
    if (!headline) return;

    const words = headline.querySelectorAll<HTMLElement>("[data-word]");

    if (reduceMotion) {
      gsap.set([words, subRef.current, ctaRef.current, trustRef.current], {
        opacity: 1,
        y: 0,
      });
      return;
    }

    const intro = gsap.timeline({ delay: 0.9 });
    intro
      .fromTo(
        words,
        { opacity: 0, y: 24 },
        { opacity: 1, y: 0, duration: 0.6, ease: "power3.out", stagger: 0.08 }
      )
      .fromTo(
        subRef.current,
        { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration: 0.5 },
        "-=0.2"
      )
      .fromTo(
        ctaRef.current,
        { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration: 0.5 },
        "-=0.25"
      )
      .fromTo(trustRef.current, { opacity: 0 }, { opacity: 1, duration: 0.5 }, "-=0.2");

    // `filter: blur()` forces a repaint (not just a compositor-only
    // transform), so it's quantized to ~20 steps across the scroll range
    // instead of writing it on every scroll tick. opacity/scale stay
    // smooth every frame since those are cheap, compositor-only writes.
    let lastBlurStep = -1;
    const BLUR_STEPS = 20;
    const MAX_BLUR_PX = 12;

    const dissolve = ScrollTrigger.create({
      trigger: sectionRef.current,
      start: "top top",
      end: "bottom top",
      scrub: true,
      onUpdate: (self) => {
        const p = self.progress;
        setChapterProgress("hero", p);
        gsap.set(headline, { opacity: 1 - p, scale: 1 + p * 0.12 });

        const blurStep = Math.round(p * BLUR_STEPS);
        if (blurStep !== lastBlurStep) {
          lastBlurStep = blurStep;
          headline.style.filter =
            blurStep === 0 ? "" : `blur(${(blurStep / BLUR_STEPS) * MAX_BLUR_PX}px)`;
        }

        if (contentRef.current) {
          gsap.set(contentRef.current, { opacity: Math.max(0, 1 - p * 1.15) });
        }
        if (glowRef.current) {
          gsap.set(glowRef.current, { opacity: p * 0.8 });
        }
      },
    });

    return () => {
      intro.kill();
      dissolve.kill();
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      className="relative flex min-h-screen items-center overflow-hidden"
    >
      {/* Canvas fallback (drifting money particles) shown until a real
          video exists, and always underneath it for the dissolve glow. */}
      <HeroCanvas />

      {/* Source URLs are set imperatively after mount (see effect above)
          so the video never blocks first paint. HERO_VIDEO_LOOP in
          lib/constants.ts switches between the crossfade and boomerang
          loop, in both webm and mp4. */}
      <video
        ref={videoRef}
        className="absolute inset-0 -z-20 h-full w-full object-cover"
        autoPlay
        muted
        loop
        playsInline
        preload="none"
        poster="/videos/hero-poster.jpg"
      >
        <source ref={sourceWebmRef} type="video/webm" />
        <source ref={sourceMp4Ref} type="video/mp4" />
      </video>

      <div
        ref={glowRef}
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_50%_45%,rgba(217,184,114,0.35),transparent_60%)] opacity-0"
      />
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_50%_0%,rgba(155,108,240,0.16),transparent_55%)]" />
      <div className="absolute inset-0 -z-10 bg-background/70" />

      <div ref={contentRef} className="relative mx-auto max-w-4xl px-6 py-32 text-center">
        <p className="mb-8 inline-block rounded-full border border-border bg-surface/70 px-4 py-1.5 text-sm uppercase tracking-[0.2em] text-muted">
          AI-Powered Invoice Recovery
        </p>

        <h1
          ref={headlineRef}
          className="font-serif text-4xl leading-tight tracking-tight sm:text-5xl md:text-6xl"
        >
          {HEADLINE.map((word, i) => (
            <span
              key={`${word}-${i}`}
              data-word
              className={`inline-block ${i >= GOLD_FROM_INDEX ? "text-gold" : ""}`}
            >
              {word}
              {i < HEADLINE.length - 1 ? " " : ""}
            </span>
          ))}
        </h1>

        <p ref={subRef} className="mx-auto mt-6 max-w-2xl text-lg text-muted">
          Kortex Recover uses AI to follow up, negotiate, and collect on
          overdue invoices automatically — so contractors and medical
          practices can recover what they&apos;re owed, without the awkward calls.
        </p>

        <div
          ref={ctaRef}
          className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row"
        >
          <Link
            href={BOOKING_URL}
            className="w-full rounded-full bg-accent px-8 py-3 text-sm font-semibold text-background shadow-[0_0_30px_rgba(155,108,240,0.35)] transition-opacity hover:opacity-90 sm:w-auto"
          >
            Book a Call
          </Link>
          <a
            href="#how-it-works"
            className="w-full rounded-full border border-border px-8 py-3 text-sm font-semibold text-foreground transition-colors hover:border-accent sm:w-auto"
          >
            See How It Works
          </a>
        </div>

        <p ref={trustRef} className="mt-10 text-sm text-muted">
          Built for roofing, electrical, HVAC, plumbing & general
          contractors — and med spas & private practices.
        </p>
      </div>
    </section>
  );
}
