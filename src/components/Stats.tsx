import FadeIn from "./FadeIn";
import Parallax from "./Parallax";
import StatCounter from "./StatCounter";
import WordReveal from "./WordReveal";

// PLACEHOLDER figures for layout/design purposes only — not real claims.
const STATS = [
  {
    // TODO: replace with a sourced recovery-rate figure before launch
    value: 93,
    decimals: 0,
    suffix: "%",
    label: "Recovery rate on invoices under 90 days",
  },
  {
    // TODO: replace with a sourced speed-vs-manual-followup figure before launch
    value: 3.2,
    decimals: 1,
    suffix: "x",
    label: "Faster than manual follow-up",
  },
  {
    // TODO: replace with a sourced hours-saved figure before launch
    value: 0,
    decimals: 0,
    suffix: " hrs",
    label: "Spent by your team on collection calls",
  },
];

export default function Stats() {
  return (
    <section id="stats" className="relative overflow-hidden px-6 py-24">
      <Parallax
        speed={0.15}
        className="pointer-events-none absolute inset-0 -z-10"
      >
        <div className="absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent-secondary/10 blur-3xl" />
      </Parallax>

      <div className="mx-auto max-w-6xl rounded-3xl border border-border bg-surface/60 px-8 py-16">
        <FadeIn className="mx-auto max-w-2xl text-center">
          <h2 className="font-serif text-3xl tracking-tight sm:text-4xl">
            <WordReveal text="Results that speak for themselves" />
          </h2>
          <p className="mt-4 text-sm text-muted">
            Placeholder figures for now — every business gets a tailored,
            sourced recovery estimate.
          </p>
        </FadeIn>

        <div className="mt-12 grid gap-8 sm:grid-cols-3">
          {STATS.map((stat, index) => (
            <FadeIn key={stat.label} delay={index * 0.1} className="text-center">
              <p className="font-serif text-4xl font-semibold text-gold sm:text-5xl">
                <StatCounter
                  value={stat.value}
                  decimals={stat.decimals}
                  suffix={stat.suffix}
                />
              </p>
              <p className="mt-2 text-sm text-muted">{stat.label}</p>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  );
}
