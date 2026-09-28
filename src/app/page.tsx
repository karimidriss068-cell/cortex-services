import Loader from "@/components/Loader";
import Navbar from "@/components/Navbar";
import Scene3D from "@/components/scene3d/Scene3D";
import Hero from "@/components/Hero";
import AgentOrchestra from "@/components/home/AgentOrchestra";
import EmailChapter from "@/components/home/EmailChapter";
import CallsSmsChapter from "@/components/home/CallsSmsChapter";
import MoneyFlowChapter from "@/components/home/MoneyFlowChapter";
import PinnedStats from "@/components/PinnedStats";
import BusinessCards from "@/components/home/BusinessCards";
import FinalCta from "@/components/FinalCta";
import Footer from "@/components/Footer";

// A short scroll story (docs/REDESIGN_BRIEF.md): hero, then pinned,
// scrubbed chapters — agents, emails, calls/SMS, money flowing in, stats —
// then the 3 business cards and the call to book. Order matters: pinned
// sections must mount top-to-bottom so ScrollTrigger measures them in order.
export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      {/* Homepage-only: its chapters are the only ones that write to the
          progress store the 3D layer reads (src/lib/scene3d/store.ts).
          Mounted first in DOM so later, opaquely-backed sections paint
          over it; visible only through sections that don't cover it. */}
      <Scene3D />
      <Loader />
      <Navbar />
      <main className="flex-1">
        <Hero />
        <AgentOrchestra />
        <EmailChapter />
        <CallsSmsChapter />
        <MoneyFlowChapter />
        <PinnedStats />
        <BusinessCards />
        <FinalCta />
      </main>
      <Footer />
    </div>
  );
}
