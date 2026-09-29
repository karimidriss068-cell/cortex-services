import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import FinalCta from "@/components/FinalCta";
import HudGrid from "@/components/how-it-works/HudGrid";
import Scene3D from "@/components/scene3d/Scene3D";
import ProgressRail from "@/components/how-it-works/ProgressRail";
import DeviceMockup from "@/components/how-it-works/DeviceMockup";
import StageChapter, { type Stage } from "@/components/how-it-works/StageChapter";

export const metadata: Metadata = {
  title: "How It Works | Kortex Recover",
  description:
    "A stage-by-stage look at how Kortex Recover connects to your accounting software, monitors overdue invoices, and runs email, call, SMS, and payment-tracking agents automatically.",
};

// SAMPLE log lines for illustration only — not real customer data.
const STAGES: Stage[] = [
  {
    id: "connect",
    index: "01",
    icon: "connect",
    title: "Connect your accounting software",
    description:
      "Link QuickBooks, Xero, or upload invoices directly. Kortex reads what's outstanding — nothing else changes on your end.",
    logLines: [
      "Handshake established with accounting provider",
      "Importing open invoices…",
      "182 invoices synced, 3 accounts linked",
      "Sync schedule set to every 6 hours",
    ],
  },
  {
    id: "monitor",
    index: "02",
    icon: "monitor",
    title: "Monitor overdue invoices",
    description:
      "Every invoice is watched against its due date. The moment one goes overdue, Kortex flags it and starts the clock.",
    logLines: [
      "Invoice #4821 crossed due date — flagged overdue",
      "Invoice #3318 now 38 days overdue — escalation tier 2",
      "Invoice #5190 paid before due date — no action needed",
      "14 invoices currently in active follow-up",
    ],
  },
  {
    id: "email-agent",
    index: "03",
    icon: "email",
    title: "Email agent",
    description:
      "A reminder goes out in your business's voice — friendly first, firmer only if it has to be, always with a payment link.",
    logLines: [
      "Drafting reminder for invoice #4821…",
      "Tone: friendly (attempt 1 of escalation)",
      "Email sent to rosa.a@example.com",
      "Payment link opened — awaiting payment",
    ],
  },
  {
    id: "call-agent",
    index: "04",
    icon: "call",
    title: "Call agent",
    description:
      "If email goes quiet, Kortex places a polite follow-up call — never a hard-sell script, always able to take a payment plan.",
    logLines: [
      "Placing outbound call — invoice #3318, Dan K.",
      "Call connected — 1:58 duration",
      "Payment plan proposed: two installments",
      "Customer agreed — plan logged",
    ],
  },
  {
    id: "sms-agent",
    index: "05",
    icon: "sms",
    title: "SMS agent",
    description:
      "Short, direct texts with a payment link — the fastest channel for a customer who's ready to pay right now.",
    logLines: [
      "Text sent — payment link for invoice #3318",
      "Customer replied: \"Paying the first half now\"",
      "Link opened from mobile — 0:42 after send",
      "Confirmation text queued once payment clears",
    ],
  },
  {
    id: "payment-tracking",
    index: "06",
    icon: "payment",
    title: "Payment tracking",
    description:
      "Every payment — full, partial, or on a plan — is matched back to its invoice automatically, in real time.",
    logLines: [
      "Payment received — invoice #4821 — $6,700",
      "Partial payment received — invoice #3318 — $2,140",
      "Invoice #4821 marked paid in full",
      "Recovery ledger updated",
    ],
  },
  {
    id: "reporting",
    index: "07",
    icon: "reporting",
    title: "Reporting",
    description:
      "One dashboard shows what's outstanding, what's recovered, and how long it took — no spreadsheet required.",
    logLines: [
      "Weekly recovery summary generated",
      "Sample period: $38,400 recovered of $52,100 flagged",
      "Average time to payment: 11 days",
      "Report ready — exported to dashboard",
    ],
  },
];

export default function HowItWorksPage() {
  return (
    <div className="flex flex-1 flex-col">
      <HudGrid />
      {/* This page's own 3D layer: the wireframe stage objects + grid floor. */}
      <Scene3D variant="how-it-works" />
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

        <DeviceMockup />

        {STAGES.map((stage) => (
          <StageChapter key={stage.id} stage={stage} total={STAGES.length} />
        ))}

        <FinalCta />
      </main>
      <Footer />
    </div>
  );
}
