import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import FinalCta from "@/components/FinalCta";
import HudGrid from "@/components/how-it-works/HudGrid";
import ProgressRail from "@/components/how-it-works/ProgressRail";
import StageSequence from "@/components/how-it-works/StageSequence";
import type { Stage } from "@/components/how-it-works/StageChapter";

export const metadata: Metadata = {
  title: "How It Works | Kortex Recover",
  description:
    "A stage-by-stage look at how Kortex Recover connects to your accounting software, monitors overdue invoices, and runs email, call, SMS, and payment-tracking agents automatically.",
};

const STAGES: Stage[] = [
  {
    id: "connect",
    index: "01",
    icon: "connect",
    title: "Connect your accounting software",
    description:
      "Link QuickBooks, Xero, or upload invoices directly. Kortex reads what's outstanding — nothing else changes on your end.",
  },
  {
    id: "monitor",
    index: "02",
    icon: "monitor",
    title: "Monitor overdue invoices",
    description:
      "Every invoice is watched against its due date. The moment one goes overdue, Kortex flags it and starts the clock.",
  },
  {
    id: "email-agent",
    index: "03",
    icon: "email",
    title: "Email agent",
    description:
      "A reminder goes out in your business's voice — friendly first, firmer only if it has to be, always with a payment link.",
  },
  {
    id: "call-agent",
    index: "04",
    icon: "call",
    title: "Call agent",
    description:
      "If email goes quiet, Kortex places a polite follow-up call — never a hard-sell script, always able to take a payment plan.",
  },
  {
    id: "sms-agent",
    index: "05",
    icon: "sms",
    title: "SMS agent",
    description:
      "Short, direct texts with a payment link — the fastest channel for a customer who's ready to pay right now.",
  },
  {
    id: "payment-tracking",
    index: "06",
    icon: "payment",
    title: "Payment tracking",
    description:
      "Every payment — full, partial, or on a plan — is matched back to its invoice automatically, in real time.",
  },
  {
    id: "reporting",
    index: "07",
    icon: "reporting",
    title: "Reporting",
    description:
      "One dashboard shows what's outstanding, what's recovered, and how long it took — no spreadsheet required.",
  },
];

export default function HowItWorksPage() {
  return (
    <div className="flex flex-1 flex-col">
      <HudGrid />
      <Navbar />
      <ProgressRail stages={STAGES} />
      <main className="flex-1">
        <header className="relative flex min-h-[70svh] flex-col items-center justify-center px-4 text-center sm:px-6">
          <p className="font-mono text-xs uppercase tracking-[0.35em] text-accent">System overview</p>
          <h1 className="mt-4 max-w-3xl font-serif text-4xl leading-tight tracking-tight sm:text-5xl">
            How Kortex Recover works, stage by stage
          </h1>
          <p className="mt-5 max-w-xl text-muted">
            No new software to learn, no collection calls to make. Here&apos;s exactly what runs behind the scenes.
          </p>
        </header>

        <StageSequence stages={STAGES} />

        <FinalCta />
      </main>
      <Footer />
    </div>
  );
}
