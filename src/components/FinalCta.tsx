import FadeIn from "./FadeIn";

export default function FinalCta() {
  return (
    <section id="final-cta" className="px-6 py-24">
      <FadeIn className="mx-auto max-w-3xl rounded-3xl border border-border bg-gradient-to-br from-surface to-background px-8 py-16 text-center">
        <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Ready to get paid for the work you already did?
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-muted">
          Tell us about your outstanding invoices and we&apos;ll show you
          exactly how much Kortex Recover could get back for your business.
        </p>
        <a
          href="mailto:hello@kortexrecover.com"
          className="mt-8 inline-block rounded-full bg-accent px-8 py-3 text-sm font-semibold text-background transition-opacity hover:opacity-90"
        >
          Book a Free Consultation
        </a>
      </FadeIn>
    </section>
  );
}
