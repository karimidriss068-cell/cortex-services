import FadeIn from "./FadeIn";
import WordReveal from "./WordReveal";

const STEPS = [
  {
    title: "Connect your invoices",
    description:
      "Import overdue invoices from your accounting software or upload them directly. Kortex organizes everything in one dashboard.",
  },
  {
    title: "AI takes over the follow-up",
    description:
      "Kortex sends personalized reminders, escalates tone when needed, and negotiates payment plans — matching the voice of your business.",
  },
  {
    title: "You get paid",
    description:
      "Payments settle directly with your customer while you track every invoice's status in real time, with zero collection calls.",
  },
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="px-6 py-24">
      <div className="mx-auto max-w-6xl">
        <FadeIn className="mx-auto max-w-2xl text-center">
          <h2 className="font-serif text-3xl tracking-tight sm:text-4xl">
            <WordReveal text="How Kortex Recover works" />
          </h2>
          <p className="mt-4 text-muted">
            No new software to learn, no awkward phone calls to make.
          </p>
        </FadeIn>

        <div className="mt-14 grid gap-8 sm:grid-cols-3">
          {STEPS.map((step, index) => (
            <FadeIn key={step.title} delay={index * 0.1}>
              <div className="rounded-2xl border border-border bg-surface p-6">
                <span className="font-mono text-sm text-gold">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-4 font-serif text-lg">{step.title}</h3>
                <p className="mt-2 text-sm text-muted">{step.description}</p>
              </div>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  );
}
