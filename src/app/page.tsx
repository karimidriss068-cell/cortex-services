import Loader from "@/components/Loader";
import Navbar from "@/components/Navbar";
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
