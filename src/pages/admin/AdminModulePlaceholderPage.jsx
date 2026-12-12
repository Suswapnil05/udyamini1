import { ArrowLeft, Layers, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../hooks/useLanguage'

/**
 * Phase 1 placeholder shell for upcoming Super Admin Portal modules.
 * Protected by ProtectedAdminRoute and rendered inside AdminLayout.
 */
export function AdminModulePlaceholderPage({ page }) {
  const { t } = useLanguage()

  return (
    <div className="max-w-3xl space-y-gutter-lg" data-admin-module-placeholder={page.to}>
      <div className="bg-surface border border-outline-variant rounded-2xl p-gutter-xl space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm">
            <ShieldCheck className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
            <span>{t(page.groupLabelKey)}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-container-low border border-outline-variant font-label text-label-sm text-on-surface-variant">
            <Layers className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{page.to}</span>
          </span>
        </div>

        <h1 className="font-headline font-bold text-3xl text-on-surface">{t(page.labelKey)}</h1>

        <p className="text-sm text-on-surface-variant leading-relaxed">
          {t('adm_placeholder_desc')}
        </p>

        <div className="pt-2">
          <Link
            to="/admin"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary hover:opacity-95 font-label text-xs"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('adm_back_dashboard')}</span>
          </Link>
        </div>
      </div>
    </div>
  )
}
