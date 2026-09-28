"use client";

import { motion } from "framer-motion";

export default function Hero() {
  return (
    <section className="relative flex min-h-[92vh] items-center overflow-hidden">
      {/* Background video placeholder.
          Drop an .mp4 at /public/videos/hero-background.mp4 and it will
          autoplay behind the gradient overlay below. Until then, the
          gradient alone renders as the hero background. */}
      <div className="absolute inset-0 -z-20 bg-[radial-gradient(circle_at_20%_20%,rgba(52,211,153,0.18),transparent_45%),radial-gradient(circle_at_80%_0%,rgba(129,140,248,0.16),transparent_40%),linear-gradient(to_bottom,#05070d,#05070d)]" />
      <video
        className="absolute inset-0 -z-20 h-full w-full object-cover opacity-40"
        autoPlay
        muted
        loop
        playsInline
        poster="/videos/hero-poster.jpg"
      >
        <source src="/videos/hero-background.mp4" type="video/mp4" />
      </video>
      <div className="absolute inset-0 -z-10 bg-background/60" />

      <div className="mx-auto max-w-4xl px-6 py-32 text-center">
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mb-6 inline-block rounded-full border border-border bg-surface/80 px-4 py-1.5 text-sm text-muted"
        >
          AI-Powered Invoice Recovery
        </motion.p>

        <motion.h1
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="text-4xl font-semibold tracking-tight sm:text-5xl md:text-6xl"
        >
          Stop chasing the money{" "}
          <span className="text-accent">you already earned.</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="mx-auto mt-6 max-w-2xl text-lg text-muted"
        >
          Kortex Recover uses AI to follow up, negotiate, and collect on
          overdue invoices automatically — so contractors and medical
          practices get paid faster, without the awkward calls.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row"
        >
          <a
            href="#final-cta"
            className="w-full rounded-full bg-accent px-8 py-3 text-sm font-semibold text-background transition-opacity hover:opacity-90 sm:w-auto"
          >
            Get Your Free Recovery Audit
          </a>
          <a
            href="#how-it-works"
            className="w-full rounded-full border border-border px-8 py-3 text-sm font-semibold text-foreground transition-colors hover:border-accent-secondary sm:w-auto"
          >
            See How It Works
          </a>
        </motion.div>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="mt-10 text-sm text-muted"
        >
          Built for roofing, electrical, HVAC, plumbing & general
          contractors — and med spas & private practices.
        </motion.p>
      </div>
    </section>
  );
}
