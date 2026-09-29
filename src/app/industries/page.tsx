import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Scene3D from "@/components/scene3d/Scene3D";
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
      {/* This page's own 3D layer: just the industry-toggle scene. */}
      <Scene3D variant="industries" />
      <Navbar />
      <main className="flex-1">
        <header className="relative px-4 pt-20 pb-4 text-center sm:px-6">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[380px]"
            style={{ background: "radial-gradient(ellipse 45% 70% at 50% 25%, rgba(155,108,240,0.14), transparent)" }}
          />
          <p className="relative font-mono text-[11px] uppercase tracking-[0.28em] text-accent">Industries</p>
          <h1 className="relative mx-auto mt-3 max-w-3xl font-serif text-4xl leading-tight tracking-tight sm:text-5xl">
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
