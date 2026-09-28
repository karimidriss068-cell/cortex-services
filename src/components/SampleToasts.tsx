"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { ScrollTrigger } from "@/lib/gsap";

type ToastDef = { id: string; message: string; targetId: string };

// SAMPLE notifications for visual effect only — not real customer data.
const TOASTS: ToastDef[] = [
  { id: "t1", message: "Invoice #4821 marked paid", targetId: "stats-pin" },
  { id: "t2", message: "Payment recovered — $6,700", targetId: "how-it-works" },
  { id: "t3", message: "Reminder sent, response received", targetId: "industries" },
];

export default function SampleToasts() {
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) return;

    const triggers = TOASTS.map((toast) => {
      const target = document.getElementById(toast.targetId);
      if (!target) return null;

      return ScrollTrigger.create({
        trigger: target,
        start: "top 70%",
        end: "bottom 30%",
        onEnter: () => setActiveId(toast.id),
        onEnterBack: () => setActiveId(toast.id),
      });
    });

    return () => {
      triggers.forEach((trigger) => trigger?.kill());
    };
  }, []);

  const active = TOASTS.find((toast) => toast.id === activeId);

  return (
    <div className="pointer-events-none fixed inset-x-4 bottom-6 z-40 flex justify-center sm:inset-x-auto sm:left-6 sm:justify-start">
      <AnimatePresence mode="wait">
        {active && (
          <motion.div
            key={active.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
            className="flex max-w-xs items-center gap-3 rounded-2xl border border-border bg-surface/90 px-4 py-3 shadow-[0_10px_40px_-10px_rgba(155,108,240,0.35)] backdrop-blur sm:max-w-sm"
          >
            <span className="h-2 w-2 shrink-0 rounded-full bg-gold" />
            <p className="text-sm text-foreground">{active.message}</p>
            <span className="shrink-0 rounded-full border border-border px-2 py-0.5 text-[10px] uppercase tracking-widest text-muted">
              Sample
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
