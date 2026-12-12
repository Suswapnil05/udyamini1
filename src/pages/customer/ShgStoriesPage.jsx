import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { FeaturedStorySpotlight } from '../../components/stories/FeaturedStorySpotlight'
import { ShgRegistryDirectorySection } from '../../components/stories/ShgRegistryDirectorySection'
import { StoriesCollectionSection } from '../../components/stories/StoriesCollectionSection'
import { StoryHeroSection } from '../../components/stories/StoryHeroSection'
import { StoryImpactSection } from '../../components/stories/StoryImpactSection'
import { StoryProductsSection } from '../../components/stories/StoryProductsSection'
import { SHG_STORIES, STORY_DISTRICTS, STORY_IMPACT_STATS } from '../../data/storiesData'

/**
 * UDYAMINI SHG Stories Page (/stories) showcasing women entrepreneurs,
 * district story discovery, product connections, and illustrative community impact.
 */
export function ShgStoriesPage() {
  const [searchParams, setSearchParams] = useSearchParams()

  const selectedDistrict = searchParams.get('district') || 'all'
  const requestedStoryId = searchParams.get('story') || ''

  const filteredStories = useMemo(() => {
    if (selectedDistrict === 'all') return SHG_STORIES
    return SHG_STORIES.filter((story) => story.districtSlug === selectedDistrict)
  }, [selectedDistrict])

  const activeStory = useMemo(() => {
    const explicit = SHG_STORIES.find((story) => story.id === requestedStoryId)
    if (explicit) return explicit
    if (filteredStories.length > 0) return filteredStories[0]
    return SHG_STORIES.find((story) => story.featuredDefault) || SHG_STORIES[0]
  }, [filteredStories, requestedStoryId])

  const scrollToElement = (elementId) => {
    window.setTimeout(() => {
      document.getElementById(elementId)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 50)
  }

  const handleSelectDistrict = (districtSlug, shouldScroll = false) => {
    const next = new URLSearchParams(searchParams)
    if (!districtSlug || districtSlug === 'all') {
      next.delete('district')
    } else {
      next.set('district', districtSlug)
      const firstInDistrict = SHG_STORIES.find((story) => story.districtSlug === districtSlug)
      if (firstInDistrict) {
        next.set('story', firstInDistrict.id)
      }
    }
    setSearchParams(next, { replace: true })
    if (shouldScroll) {
      scrollToElement('stories-collection')
    }
  }

  const handleSelectStory = (storyId) => {
    const next = new URLSearchParams(searchParams)
    next.set('story', storyId)
    setSearchParams(next, { replace: true })
    scrollToElement('featured-story')
  }

  return (
    <div className="bg-surface text-on-surface">
      <StoryHeroSection onReadFeatured={() => scrollToElement('featured-story')} />

      <FeaturedStorySpotlight story={activeStory} />

      <StoriesCollectionSection
        stories={filteredStories}
        allStoriesCount={SHG_STORIES.length}
        districts={STORY_DISTRICTS}
        selectedDistrict={selectedDistrict}
        activeStoryId={activeStory?.id}
        onSelectDistrict={handleSelectDistrict}
        onSelectStory={handleSelectStory}
      />

      <ShgRegistryDirectorySection />

      <StoryProductsSection activeStory={activeStory} />

      <StoryImpactSection
        stats={STORY_IMPACT_STATS}
        districts={STORY_DISTRICTS}
        selectedDistrict={selectedDistrict}
        onSelectDistrict={handleSelectDistrict}
      />
    </div>
  )
}
