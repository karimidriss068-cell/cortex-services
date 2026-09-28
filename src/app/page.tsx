import Loader from "@/components/Loader";
import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import MoneyWall from "@/components/MoneyWall";
import PinnedStats from "@/components/PinnedStats";
import HowItWorks from "@/components/HowItWorks";
import IndustryShowcase from "@/components/IndustryShowcase";
import FinalCta from "@/components/FinalCta";
import Footer from "@/components/Footer";
import SampleToasts from "@/components/SampleToasts";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <Loader />
      <SampleToasts />
      <Navbar />
      <main className="flex-1">
        <Hero />
        <MoneyWall />
        <PinnedStats />
        <HowItWorks />
        <IndustryShowcase />
        <FinalCta />
      </main>
      <Footer />
    </div>
  );
}
