import type { Metadata } from "next";
import Link from "next/link";
import Logo from "@/components/Logo";
import Footer from "@/components/Footer";
import BookingWidget from "@/components/BookingWidget";

// Standalone outreach landing page — the link sent directly in cold texts
// and follow-up calls. Deliberately not part of the main site nav: no
// Navbar, no other pages to click away to, one CTA (book a call). Copy
// mirrors the cold-call/SMS scripts so clicking through from a text feels
// like a continuation of that conversation, not a jump to a generic
// marketing site.
export const metadata: Metadata = {
  title: "Get Paid Faster | Kortex Recover",
  description:
    "Kortex Recover automates your overdue invoice follow-up — reminders, calls, texts, and payment plans — so you're never the one chasing. Book a free 15-minute call.",
};

const POINTS = [
  {
    title: "Reminders sent automatically",
    body: "Every overdue invoice gets a friendly reminder first, then a firmer follow-up if it goes quiet — you never have to send it yourself.",
  },
  {
    title: "Calls and texts, handled for you",
    body: "If email doesn't work, Kortex places the call or sends the text — always polite, never a hard sell.",
  },
  {
    title: "Payment plans, worked out automatically",
    body: "Customers who need to split a payment get offered a plan on the spot, so more invoices actually get paid.",
  },
];

export default function GoPage() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="px-6 py-6">
        <div className="mx-auto flex max-w-4xl items-center justify-between">
          <Link href="/" aria-label="Kortex Recover home">
            <Logo />
          </Link>
        </div>
      </header>

      <main className="flex-1 px-4 pb-20 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-accent">
            Following up on our conversation
          </p>
          <h1 className="mt-4 font-serif text-3xl leading-tight tracking-tight sm:text-4xl">
            Get paid for the work you already did —{" "}
            <span className="text-gold">without chasing anyone.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-muted">
            Kortex Recover runs the entire follow-up on your overdue
            invoices automatically, so you&apos;re never the one making the
            awkward call.
          </p>
        </div>

        <div className="mx-auto mt-12 grid max-w-4xl gap-5 sm:grid-cols-3">
          {POINTS.map((point) => (
            <div
              key={point.title}
              className="rounded-2xl border border-border bg-surface p-5"
            >
              <p className="font-serif text-base text-foreground">{point.title}</p>
              <p className="mt-2 text-sm leading-relaxed text-muted">{point.body}</p>
            </div>
          ))}
        </div>

        <div className="mx-auto mt-14 max-w-2xl text-center">
          <h2 className="font-serif text-xl text-foreground sm:text-2xl">
            Pick a time below — 15 minutes, no obligation.
          </h2>
          <p className="mt-2 text-sm text-muted">
            We&apos;ll look at your actual outstanding invoices and show you
            what Kortex could get back.
          </p>
        </div>

        <div className="mx-auto mt-8 max-w-4xl overflow-hidden rounded-3xl border border-accent/25 bg-surface shadow-[0_0_60px_-12px_rgba(155,108,240,0.35)]">
          <BookingWidget />
        </div>
      </main>

      <Footer />
    </div>
  );
}
