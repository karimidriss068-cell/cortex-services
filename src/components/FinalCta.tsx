import FadeIn from "./FadeIn";
import Parallax from "./Parallax";
import WordReveal from "./WordReveal";
import { BOOKING_URL } from "@/lib/constants";

export default function FinalCta() {
  return (
    <section id="book-a-call" className="relative overflow-hidden px-6 py-24">
      <Parallax speed={0.2} className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute left-1/2 top-1/2 h-[480px] w-[480px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/10 blur-3xl" />
      </Parallax>

      <FadeIn className="mx-auto max-w-3xl rounded-3xl border border-border bg-gradient-to-br from-surface to-background px-8 py-16 text-center">
        <h2 className="font-serif text-3xl tracking-tight sm:text-4xl">
          <WordReveal text="Ready to get paid for the work you already did?" />
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-muted">
          Tell us about your outstanding invoices and we&apos;ll show you
          exactly how much Kortex Recover could get back for your business.
        </p>
        <a
          href={BOOKING_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-8 inline-block rounded-full bg-accent px-8 py-3 text-sm font-semibold text-background shadow-[0_0_30px_rgba(155,108,240,0.35)] transition-opacity hover:opacity-90"
        >
          Book a Call
        </a>
      </FadeIn>
    </section>
  );
}
