import FadeIn from "./FadeIn";

const STATS = [
  { value: "93%", label: "Recovery rate on invoices under 90 days" },
  { value: "3.2x", label: "Faster than manual follow-up" },
  { value: "0 hrs", label: "Spent by your team on collection calls" },
];

export default function Results() {
  return (
    <section id="results" className="px-6 py-24">
      <div className="mx-auto max-w-6xl rounded-3xl border border-border bg-surface px-8 py-16">
        <FadeIn className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Results that speak for themselves
          </h2>
          <p className="mt-4 text-muted">
            Illustrative figures — every business gets a tailored recovery
            estimate.
          </p>
        </FadeIn>

        <div className="mt-12 grid gap-8 sm:grid-cols-3">
          {STATS.map((stat, index) => (
            <FadeIn
              key={stat.label}
              delay={index * 0.1}
              className="text-center"
            >
              <p className="text-4xl font-semibold text-accent">
                {stat.value}
              </p>
              <p className="mt-2 text-sm text-muted">{stat.label}</p>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  );
}
