import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'

/**
 * Fallback view for unmatched client-side routes.
 */
export function NotFoundPage() {
  return (
    <section className="max-w-3xl mx-auto px-gutter-md py-section">
      <Card variant="tonal" padding="xl" className="flex flex-col items-start gap-gutter-md">
        <span className="font-label text-label-sm text-secondary uppercase">404</span>
        <h1 className="font-display text-headline-lg text-on-surface">Page not found</h1>
        <p className="font-body text-body-md text-on-surface-variant">
          The page you requested does not exist on UDYAMINI. Return to the marketplace or open the
          SHG Seller Portal.
        </p>
        <div className="flex flex-wrap gap-gutter-sm">
          <Button to="/" variant="primary">
            Back to Home
          </Button>
          <Button to="/seller/dashboard" variant="outline">
            Seller Dashboard
          </Button>
        </div>
      </Card>
    </section>
  )
}
