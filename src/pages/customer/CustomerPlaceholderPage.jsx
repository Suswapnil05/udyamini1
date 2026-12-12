import { Link, useLocation } from 'react-router-dom'
import { ArrowRight, CheckCircle2, Layers } from 'lucide-react'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { CUSTOMER_ROUTE_MANIFEST } from '../../data/navigation'
import { useLanguage } from '../../hooks/useLanguage'

/**
 * Clean Phase 1 route shell for customer pages before full Stitch screen implementation.
 */
export function CustomerPlaceholderPage({ page }) {
  const { language, t } = useLanguage()
  const location = useLocation()
  const title = language === 'or' ? page.titleOr : page.title

  return (
    <section className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-lg py-gutter-xl lg:py-section flex flex-col gap-gutter-xl">
      <Card variant="tinted" padding="xl" className="flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <Badge variant="tertiary">
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('phase_badge')}</span>
          </Badge>
          <Badge variant="neutral">
            {t('phase_route_path')}: {location.pathname}
          </Badge>
        </div>

        <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-on-surface text-balance">
          {title}
        </h1>

        <p className="font-body text-body-md lg:text-body-lg text-on-surface-variant max-w-prose">
          {page.description}
        </p>

        <div className="flex flex-wrap items-center gap-gutter-sm pt-gutter-xs">
          <span className="font-label text-label-sm text-secondary">{t('phase_stitch_ref')}:</span>
          {page.stitchRefs.map((refName) => (
            <code
              key={refName}
              className="px-gutter-sm py-gutter-xs rounded bg-surface border border-outline-variant font-label text-label-sm text-on-surface"
            >
              {refName}
            </code>
          ))}
        </div>

        <p className="font-label text-label-sm text-outline">{t('phase_upcoming')}</p>

        <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-sm">
          <Button to="/explore" variant="primary">
            <span>{t('nav_shop')}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Button>
          <Button to="/seller/dashboard" variant="outline">
            <span>{t('nav_seller_portal')}</span>
          </Button>
        </div>
      </Card>

      <div className="flex flex-col gap-gutter-md">
        <div className="flex items-center gap-gutter-xs">
          <Layers className="w-4 h-4 text-primary" aria-hidden="true" />
          <h2 className="font-headline text-headline-md text-on-surface">
            Prepared Customer Routes ({CUSTOMER_ROUTE_MANIFEST.length})
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
          {CUSTOMER_ROUTE_MANIFEST.map((routeItem) => {
            const targetPath = routeItem.path
              .replace(':slug', 'arisa-pitha')
              .replace(':id', 'UDY-8504')
            const isCurrent = location.pathname === targetPath
            return (
              <Link key={routeItem.path} to={targetPath} className="block">
                <Card
                  variant={isCurrent ? 'tinted' : 'interactive'}
                  padding="md"
                  className="h-full flex flex-col justify-between gap-gutter-xs"
                >
                  <div className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-primary">{routeItem.path}</span>
                    <span className="font-title text-title-md text-on-surface">
                      {language === 'or' ? routeItem.titleOr : routeItem.title}
                    </span>
                  </div>
                  <span className="font-label text-label-sm text-on-surface-variant">
                    {routeItem.stitchRefs[0]}
                  </span>
                </Card>
              </Link>
            )
          })}
        </div>
      </div>
    </section>
  )
}
