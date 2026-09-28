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
        </div>

        <div className="mx-auto mt-12 h-[720px] max-w-4xl overflow-hidden rounded-3xl border border-border bg-surface">
          <BookingWidget />
        </div>
      </main>
      <Footer />
    </div>
  );
}
