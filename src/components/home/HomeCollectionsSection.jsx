import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { HOME_COLLECTIONS_LINEUP } from '../../data/homeData'
import { useLanguage } from '../../hooks/useLanguage'
import { SmartImage } from '../ui/SmartImage'

/**
 * 8 dedicated homepage collection cards covering Odia Kitchen, Fresh Made-to-Order,
 * Pickles, Badi & Papad, Odisha Artifacts, Pattachitra Art, Handicrafts, and Handloom & Textiles.
 */
export function HomeCollectionsSection() {
  const { language, t } = useLanguage()
  const isOr = language === 'or'

  return (
    <section
      id="collections"
      className="bg-surface-container-low border-y border-outline-variant py-gutter-xl lg:py-section"
    >
      <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg flex flex-col gap-gutter-lg lg:gap-gutter-xl">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-secondary uppercase tracking-wider">
              {t('explore_collections_eyebrow')}
            </span>
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
              {isOr ? 'ଓଡ଼ିଶା ହସ୍ତଶିଳ୍ପ ଓ ରୋଷେଇ ସଂଗ୍ରହ' : 'Curated Odisha Collections'}
            </h2>
            <p className="font-body text-body-md lg:text-body-lg text-on-surface-variant max-w-2xl">
              {isOr
                ? 'ତାଜା ଅର୍ଡର ଅନୁଯାୟୀ ପ୍ରସ୍ତୁତ ପିଠା, ଘରୋଇ ଆଚାର ଓ ବଡ଼ିଠାରୁ ଆରମ୍ଭ କରି ପଟ୍ଟଚିତ୍ର, କଳାକୃତି ଓ ସମ୍ବଲପୁରୀ ହସ୍ତତନ୍ତ ପର୍ଯ୍ୟନ୍ତ।'
                : 'Explore fresh Made-to-Order kitchen delicacies, ready-to-ship pickles & badi, and authentic Odisha artifacts, Pattachitra, handicrafts, and handloom textiles.'}
            </p>
          </div>

          <Link
            to="/explore"
            className="inline-flex items-center gap-gutter-xs font-label text-label-lg text-primary hover:underline shrink-0"
          >
            <span>{t('pd_view_all_products')}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md lg:gap-gutter-lg items-stretch">
          {HOME_COLLECTIONS_LINEUP.map((col) => {
            const badgeClass =
              col.badgeTone === 'tertiary'
                ? 'bg-tertiary-container text-on-tertiary-container'
                : 'bg-primary-container text-on-primary-container'

            return (
              <Link
                key={col.id}
                to={col.to}
                className="group bg-surface border border-outline-variant hover:border-primary rounded-xl p-gutter-md flex flex-col justify-between gap-gutter-sm hover:shadow-[var(--shadow-tactile)] transition-all duration-state-change"
              >
                <div className="flex flex-col gap-gutter-sm">
                  <div className="aspect-[16/10] w-full overflow-hidden rounded-lg bg-surface-container-low">
                    <SmartImage
                      src={col.image}
                      fallbackSrc="/images/traditional-pitha-platter.jpg"
                      alt={isOr ? col.titleOr : col.title}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-state-change"
                    />
                  </div>
                  <span
                    className={`self-start px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm ${badgeClass}`}
                  >
                    {isOr ? col.badgeOr : col.badge}
                  </span>
                  <h3 className="font-headline text-title-lg text-on-surface group-hover:text-primary transition-colors">
                    {isOr ? col.titleOr : col.title}
                  </h3>
                  <p className="font-body text-body-md text-on-surface-variant">
                    {isOr ? col.subtitleOr : col.subtitle}
                  </p>
                </div>

                <span className="inline-flex items-center gap-gutter-xs font-label text-label-sm text-primary pt-gutter-xs">
                  <span>{isOr ? 'ସଂଗ୍ରହ ଦେଖନ୍ତୁ' : 'Explore Collection'}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </Link>
            )
          })}
        </div>
      </div>
    </section>
  )
}
