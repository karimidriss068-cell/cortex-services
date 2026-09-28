"use client";

import { motion } from "framer-motion";
import HeroBackdrop from "./HeroBackdrop";
import WordReveal from "./WordReveal";
import { BOOKING_URL } from "@/lib/constants";

export default function Hero() {
  return (
    <section className="relative flex min-h-screen items-center overflow-hidden">
      {/* Code-based fallback (floating bills/coins) shown until a real
          video exists. */}
      <HeroBackdrop />

      {/* Background video placeholder.
          Drop hero-background.mp4 / hero-poster.jpg into public/videos/
          and it will autoplay behind the overlay below. */}
      <video
        className="absolute inset-0 -z-20 h-full w-full object-cover"
        autoPlay
        muted
        loop
        playsInline
        poster="/videos/hero-poster.jpg"
      >
        <source src="/videos/hero-background.mp4" type="video/mp4" />
      </video>

      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_50%_0%,rgba(155,108,240,0.16),transparent_55%)]" />
      <div className="absolute inset-0 -z-10 bg-background/70" />

      <div className="relative mx-auto max-w-4xl px-6 py-32 text-center">
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mb-8 inline-block rounded-full border border-border bg-surface/70 px-4 py-1.5 text-sm text-muted"
        >
          AI-Powered Invoice Recovery
        </motion.p>

        <h1 className="font-serif text-4xl leading-tight tracking-tight sm:text-5xl md:text-6xl">
          <WordReveal text="Stop chasing the money" trigger="mount" baseDelay={0.15} />
          {" "}
          <WordReveal
            text="you already earned."
            trigger="mount"
            startIndex={4}
            baseDelay={0.15}
            className="text-gold"
          />
        </h1>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.9 }}
          className="mx-auto mt-6 max-w-2xl text-lg text-muted"
        >
          Kortex Recover uses AI to follow up, negotiate, and collect on
          overdue invoices automatically — so contractors and medical
          practices get paid faster, without the awkward calls.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 1.05 }}
          className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row"
        >
          <a
            href={BOOKING_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full rounded-full bg-accent px-8 py-3 text-sm font-semibold text-background shadow-[0_0_30px_rgba(155,108,240,0.35)] transition-opacity hover:opacity-90 sm:w-auto"
          >
            Book a Call
          </a>
          <a
            href="#how-it-works"
            className="w-full rounded-full border border-border px-8 py-3 text-sm font-semibold text-foreground transition-colors hover:border-accent sm:w-auto"
          >
            See How It Works
          </a>
        </motion.div>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 1.2 }}
          className="mt-10 text-sm text-muted"
        >
          Built for roofing, electrical, HVAC, plumbing & general
          contractors — and med spas & private practices.
        </motion.p>
      </div>
    </section>
  );
}
