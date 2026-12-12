import { Store } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../hooks/useLanguage'

/**
 * 4-column tonal editorial footer matching Stitch Marketplace Home & Main Marketplace footers.
 */
export function CustomerFooter() {
  const { t } = useLanguage()

  return (
    <footer className="bg-surface-container-low border-t border-outline-variant py-section">
      <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-gutter-xl">
        <div className="flex flex-col gap-gutter-sm">
          <Link to="/" className="w-fit inline-flex items-center">
            <img
              src="/images/udyamini-logo.png"
              alt={t('brand_name')}
              className="h-10 w-auto object-contain dark:bg-[#FAF8F2] dark:px-2.5 dark:py-1 dark:rounded-lg"
            />
          </Link>
          <p className="font-body text-body-md text-on-surface-variant">{t('footer_tagline')}</p>
          <p lang="or" className="text-odia-body text-primary">
            {t('footer_tagline_or')}
          </p>
        </div>

        <div className="flex flex-col gap-gutter-sm">
          <span className="font-title text-title-md text-on-surface">{t('footer_platform')}</span>
          <Link
            to="/about"
            className="font-body text-body-md text-on-surface-variant hover:text-primary transition-colors duration-state-change"
          >
            {t('footer_about')}
          </Link>
          <Link
            to="/seller/onboarding"
            className="font-body text-body-md text-on-surface-variant hover:text-primary transition-colors duration-state-change"
          >
            {t('footer_become_seller')}
          </Link>
          <Link
            to="/explore"
            className="font-body text-body-md text-on-surface-variant hover:text-primary transition-colors duration-state-change"
          >
            {t('footer_explore_products')}
          </Link>
          <Link
            to="/odia-kitchen"
            className="font-body text-body-md text-on-surface-variant hover:text-primary transition-colors duration-state-change"
          >
            {t('footer_odia_kitchen')}
          </Link>
        </div>

        <div className="flex flex-col gap-gutter-sm">
          <span className="font-title text-title-md text-on-surface">{t('footer_support')}</span>
          <Link
            to="/stories"
            className="font-body text-body-md text-on-surface-variant hover:text-primary transition-colors duration-state-change"
          >
            {t('footer_stories')}
          </Link>
          <Link
            to="/account"
            className="font-body text-body-md text-on-surface-variant hover:text-primary transition-colors duration-state-change"
          >
            {t('footer_my_account')}
          </Link>
          <Link
            to="/cart"
            className="font-body text-body-md text-on-surface-variant hover:text-primary transition-colors duration-state-change"
          >
            {t('footer_customer_support')}
          </Link>
        </div>

        <div className="flex flex-col gap-gutter-sm">
          <span className="font-title text-title-md text-on-surface">{t('footer_connect')}</span>
          <div className="flex flex-wrap items-center gap-gutter-md">
            <Link
              to="/seller/dashboard"
              data-footer-seller-portal
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-primary/40 bg-surface-container text-primary hover:bg-primary hover:text-on-primary font-label text-label-md font-semibold transition-colors duration-state-change"
            >
              <Store className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t('nav_seller_portal')}</span>
            </Link>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-md text-xs">
            <Link to="/register" className="font-label text-on-surface-variant hover:text-primary">
              {t('auth_signup_title_customer')}
            </Link>
            <Link to="/register?type=seller" className="font-label text-[#8E4D30] hover:underline">
              {t('auth_signup_title_seller')}
            </Link>
          </div>
          <span className="font-label text-label-sm text-on-surface-variant">
            {t('footer_location')}
          </span>
          <span className="font-label text-label-sm text-outline">
            {t('footer_phase_note')}
          </span>
        </div>
      </div>
    </footer>
  )
}
