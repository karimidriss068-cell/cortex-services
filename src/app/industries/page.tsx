import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import IndustryShowcase from "@/components/IndustryShowcase";
import FinalCta from "@/components/FinalCta";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: "Industries | Kortex Recover",
  description:
    "See how Kortex Recover follows up on overdue invoices for roofing, electrical, HVAC, plumbing and general contractors, and for med spas and private practices.",
};

// Minimal home for the industry toggle, moved off the homepage. The full
// /industries redesign (docs/REDESIGN_BRIEF.md) is a later phase.
export default function IndustriesPage() {
  return (
    <div className="flex flex-1 flex-col">
      <Navbar />
      <main className="flex-1">
        <header className="px-4 pt-20 text-center sm:px-6">
          <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-accent">Industries</p>
          <h1 className="mx-auto mt-3 max-w-3xl font-serif text-4xl leading-tight tracking-tight sm:text-5xl">
            Built for contractors and medical practices
          </h1>
        </header>
        <IndustryShowcase />
        <FinalCta />
      </main>
      <Footer />
    </div>
  );
}
