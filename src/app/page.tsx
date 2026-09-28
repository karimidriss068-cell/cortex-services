import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import IndustryShowcase from "@/components/IndustryShowcase";
import HowItWorks from "@/components/HowItWorks";
import Results from "@/components/Results";
import FinalCta from "@/components/FinalCta";
import Footer from "@/components/Footer";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <Navbar />
      <main className="flex-1">
        <Hero />
        <IndustryShowcase />
        <HowItWorks />
        <Results />
        <FinalCta />
      </main>
      <Footer />
    </div>
  );
}
