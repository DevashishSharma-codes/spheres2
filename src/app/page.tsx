import { HeroSection } from "@/components/home/HeroSection";
import { PartnerMarquee } from "@/components/home/PartnerMarquee";
import { AboutSection } from "@/components/home/AboutSection";
import { HowWeWorkFloorplanSection } from "@/components/how-we-work/HowWeWorkFloorplanSection";
import { ServicesSection } from "@/components/services/ServicesSection";
import { PortfolioLandingSection } from "@/components/portfolio/PortfolioLandingSection";
import { IndustriesLandingSection } from "@/components/industries/IndustriesLandingSection";
import { TestimonialsLandingSection } from "@/components/testimonials/TestimonialsLandingSection";
import { InsightsLandingSection } from "@/components/insights/InsightsLandingSection";
import { JourneySection } from "@/components/home/JourneySection";
import { SectionMetadata } from "@/components/seo/SectionMetadata";
import { AnniversaryPopup } from "@/components/home/AnniversaryPopup";
import { HOME_DESCRIPTION, HOME_TITLE, pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: HOME_TITLE,
  absoluteTitle: true,
  description: HOME_DESCRIPTION,
  path: "/",
});

export default function HomePage() {
  return (
    <div className="flex flex-col min-h-screen">
      <SectionMetadata />

      {/* 3rd anniversary: free first consultation */}
      <AnniversaryPopup page="home" />

      {/* Hero Section matching exact reference screenshot & purple wave video */}
      <HeroSection />

      {/* "Trusted by" Client Marquee */}
      <PartnerMarquee />

      {/* About Us */}
      <AboutSection />

      {/* Second Section: How We Work (Interactive Architectural Floorplan Map) */}
      <HowWeWorkFloorplanSection />

      {/* Case Studies */}
      <PortfolioLandingSection />

      {/* Services */}
      <ServicesSection embedded />

      {/* Insights */}
      <InsightsLandingSection />

      {/* Industries */}
      <IndustriesLandingSection />

      {/* Testimonials */}
      <TestimonialsLandingSection />

      {/* "Let's take this journey together" sign-off, leads into the footer */}
      <JourneySection />
    </div>
  );
}

