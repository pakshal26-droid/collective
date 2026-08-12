import Intro from "./Intro";
import Nav from "./Nav";
import Hero from "./Hero";
import CanvasStage from "./CanvasStage";
import MobileShowcase from "./MobileShowcase";
import SourceMarquee from "./SourceMarquee";
import Manifesto from "./Manifesto";
import Features from "./Features";
import Pricing from "./Pricing";
import Closing from "./Closing";
import SmoothScroll from "./SmoothScroll";

export default function LandingPage({ onOpenAuth }) {
  return (
    <div className="landing-page-container w-full min-h-screen bg-[#fbfbfa] text-[#0a0a0b] font-sans selection:bg-[#6a3fe0] selection:text-white">
      <SmoothScroll />
      <Intro />
      <Nav onOpenAuth={onOpenAuth} />
      <main id="main">
        <Hero onOpenAuth={onOpenAuth} />
        <MobileShowcase />
        <div className="hidden sm:block">
          <CanvasStage />
          <SourceMarquee />
          <Manifesto />
          <Features />
          {/* <Pricing onOpenAuth={onOpenAuth} /> */}
          <Closing onOpenAuth={onOpenAuth} />
        </div>
      </main>
    </div>
  );
}
