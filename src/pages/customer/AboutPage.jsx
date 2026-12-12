import { AboutHeritageSection } from '../../components/about/AboutHeritageSection'
import { AboutHeroSection } from '../../components/about/AboutHeroSection'
import { AboutHowItWorksSection } from '../../components/about/AboutHowItWorksSection'
import { AboutImpactAndCtaSection } from '../../components/about/AboutImpactAndCtaSection'
import { AboutMissionVisionSection } from '../../components/about/AboutMissionVisionSection'
import { AboutStorySection } from '../../components/about/AboutStorySection'
import { AboutValuesSection } from '../../components/about/AboutValuesSection'

/**
 * UDYAMINI About Page (/about) presenting mission, vision, story,
 * core values, platform workflow, Odisha's heritage, and illustrative impact.
 * Rendered inside CustomerLayout, which supplies the shared CustomerNavbar and CustomerFooter.
 */
export function AboutPage() {
  return (
    <div className="bg-surface text-on-surface">
      <AboutHeroSection />
      <AboutStorySection />
      <AboutMissionVisionSection />
      <AboutValuesSection />
      <AboutHowItWorksSection />
      <AboutHeritageSection />
      <AboutImpactAndCtaSection />
    </div>
  )
}
