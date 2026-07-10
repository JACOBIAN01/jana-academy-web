import HeroSection from "./HeroSection";
import StatsSection from "./StatsSection";
import ActivitiesSection from "./ActivitiesSection";
import PublicationsSection from "./PublicationsSection";
import FoundersSection from "./FoundersSection";

export default function AboutComponent() {
  return (
    <div className="bg-gray-50 py-10 px-4">
      <div className="max-w-6xl mx-auto space-y-16">
        <HeroSection />
        <StatsSection />
        <ActivitiesSection />
        <PublicationsSection />
        <FoundersSection />
      </div>
    </div>
  );
}
