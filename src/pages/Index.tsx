import Navbar from "@/components/Navbar";
import HeroSection from "@/components/HeroSection";
import ProductOverview from "@/components/ProductOverview";
import PathwaysSection from "@/components/PathwaysSection";
import FeaturesSection from "@/components/FeaturesSection";
import CohortSection from "@/components/CohortSection";
import MarketplaceSection from "@/components/MarketplaceSection";
import B2BSection from "@/components/B2BSection";
import CTASection from "@/components/CTASection";
import Footer from "@/components/Footer";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main>
        <HeroSection />
        <ProductOverview />
        <PathwaysSection />
        <FeaturesSection />
        <MarketplaceSection />
        <CohortSection />
        <B2BSection />
        <CTASection />
      </main>
      <Footer />
    </div>
  );
};

export default Index;
