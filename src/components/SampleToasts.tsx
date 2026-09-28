"use client";

import { AnimatePresence, motion } from "framer-motion";

export type SampleToast = { id: string; message: string };

type Props = {
  toasts: SampleToast[];
  activeId: string | null;
  className?: string;
};

// SAMPLE notifications for visual effect only — not real customer data.
// Presentational: the parent decides which toast is showing (the emails
// chapter drives it from its scroll timeline) and where it sits. Framer
// Motion only animates the toast's own pop-in; nothing else touches it.
export default function SampleToasts({ toasts, activeId, className = "" }: Props) {
  const active = toasts.find((toast) => toast.id === activeId);

  return (
    <div className={`pointer-events-none z-20 flex ${className}`} aria-live="polite">
      <AnimatePresence mode="wait" initial={false}>
        {active && (
          <motion.div
            key={active.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="flex max-w-xs items-center gap-3 rounded-2xl border border-border bg-surface/95 px-4 py-3 shadow-[0_10px_40px_-10px_rgba(155,108,240,0.35)] sm:max-w-sm"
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
