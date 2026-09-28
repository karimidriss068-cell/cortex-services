import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BookingWidget from "@/components/BookingWidget";

export const metadata: Metadata = {
  title: "Book a Call | Kortex Recover",
  description:
    "Book a free recovery consultation with Kortex Recover and see how much you could get back from overdue invoices.",
};

export default function BookPage() {
  return (
    <div className="flex flex-1 flex-col">
      <Navbar />
      <main className="flex-1 px-6 py-20">
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="font-serif text-3xl tracking-tight sm:text-4xl">
            Book your free recovery call
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-muted">
            Pick a time below and we&apos;ll walk through your outstanding
            invoices and how Kortex Recover can get them paid.
          </p>
          <p className="mt-2 text-sm text-muted/80">
            Free, no-obligation call — just 15 minutes to see what&apos;s
            recoverable.
          </p>
        </div>

        <div className="mx-auto mt-12 max-w-4xl overflow-hidden rounded-3xl border border-accent/25 bg-surface shadow-[0_0_60px_-12px_rgba(155,108,240,0.35)]">
          <BookingWidget />
        </div>
      </main>
      <Footer />
    </div>
  );
}
