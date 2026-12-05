import HeroSection from "./HeroSection";
import StatsSection from "./StatsSection";
import ActivitiesSection from "./ActivitiesSection";
import PublicationsSection from "./PublicationsSection";
import FoundersSection from "./FoundersSection";

export default function AboutComponent() {
  return (
    <div className="py-12 md:py-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-16 md:space-y-24">
        <HeroSection />
        <StatsSection />
        <ActivitiesSection />
        <PublicationsSection />
        <FoundersSection />
      </div>
    </div>
  );
}


