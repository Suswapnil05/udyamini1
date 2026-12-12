import { useSearchParams } from 'react-router-dom'
import { CategoriesSection } from '../../components/home/CategoriesSection'
import { DistrictsSection } from '../../components/home/DistrictsSection'
import { EntrepreneursSection } from '../../components/home/EntrepreneursSection'
import { FeaturedProductsSection } from '../../components/home/FeaturedProductsSection'
import { HeroSection } from '../../components/home/HeroSection'
import { HomeCollectionsSection } from '../../components/home/HomeCollectionsSection'
import { HowItWorksSection } from '../../components/home/HowItWorksSection'
import { ImpactSection } from '../../components/home/ImpactSection'
import { OdiaKitchenSection } from '../../components/home/OdiaKitchenSection'

/**
 * UDYAMINI Marketplace Home Page faithful to Stitch desktop & mobile references.
 */
export function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const searchQuery = searchParams.get('q') || ''

  const handleSearchChange = (event) => {
    const nextValue = event.target.value
    if (nextValue.trim()) {
      setSearchParams({ q: nextValue }, { replace: true })
    } else {
      setSearchParams({}, { replace: true })
    }
  }

  const handleSearchSubmit = () => {
    const trimmed = searchQuery.trim()
    if (trimmed) {
      setSearchParams({ q: trimmed }, { replace: true })
      const featuredEl = document.getElementById('featured')
      featuredEl?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    } else {
      setSearchParams({}, { replace: true })
    }
  }

  const handleClearSearch = () => {
    setSearchParams({}, { replace: true })
  }

  return (
    <div className="flex flex-col">
      <HeroSection
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        onSearchSubmit={handleSearchSubmit}
      />
      <OdiaKitchenSection />
      <CategoriesSection />
      <HomeCollectionsSection />
      <FeaturedProductsSection searchQuery={searchQuery} onClearSearch={handleClearSearch} />
      <EntrepreneursSection />
      <DistrictsSection />
      <HowItWorksSection />
      <ImpactSection />
    </div>
  )
}
