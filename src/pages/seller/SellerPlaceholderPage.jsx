import { Link, useLocation } from 'react-router-dom'
import { ArrowRight, CheckCircle2, Layers } from 'lucide-react'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { SELLER_ROUTE_MANIFEST } from '../../data/navigation'
import { useLanguage } from '../../hooks/useLanguage'

/**
 * Clean Phase 1 route shell for SHG Seller Portal pages before full screen implementation.
 */
export function SellerPlaceholderPage({ page }) {
  const { language, t } = useLanguage()
  const location = useLocation()
  const title = language === 'or' ? page.titleOr : page.title

  return (
    <div className="flex flex-col gap-gutter-xl">
      <Card variant="tinted" padding="lg" className="flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <Badge variant="primary">
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('phase_badge')}</span>
          </Badge>
          <Badge variant="neutral">
            {t('phase_route_path')}: {location.pathname}
          </Badge>
        </div>

        <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface text-balance">
          {title}
        </h1>

        <p className="font-body text-body-md text-on-surface-variant max-w-prose">
          {page.description}
        </p>

        <div className="flex flex-wrap items-center gap-gutter-sm">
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

        <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-xs">
          <Button to="/seller/products/new" variant="primary">
            <span>{t('sb_add_product')}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Button>
          <Button to="/seller/business-saathi" variant="secondary">
            <span>{t('sb_ai')}</span>
          </Button>
        </div>
      </Card>

      <div className="flex flex-col gap-gutter-md">
        <div className="flex items-center gap-gutter-xs">
          <Layers className="w-4 h-4 text-primary" aria-hidden="true" />
          <h2 className="font-headline text-headline-md text-on-surface">
            Prepared Seller Portal Routes ({SELLER_ROUTE_MANIFEST.length})
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          {SELLER_ROUTE_MANIFEST.map((routeItem) => {
            const targetPath = routeItem.path.replace(':id', 'UDY-8504')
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
    </div>
  )
}
