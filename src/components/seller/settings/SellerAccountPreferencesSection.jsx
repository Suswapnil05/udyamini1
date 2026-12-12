import { Globe2, SlidersHorizontal } from 'lucide-react'
import { useLanguage } from '../../../hooks/useLanguage'

/**
 * Account preferences panel connected to LanguageContext and safe per-SHG notification preferences.
 */
export function SellerAccountPreferencesSection({ preferences, isEditing, onPrefChange }) {
  const { language, setLanguage, t } = useLanguage()

  const toggles = [
    {
      key: 'emailNotifications',
      label: t('ss_pref_email_notif'),
      desc: t('ss_pref_email_notif_desc'),
    },
    {
      key: 'orderNotifications',
      label: t('ss_pref_order_notif'),
      desc: t('ss_pref_order_notif_desc'),
    },
    {
      key: 'productUpdateNotifications',
      label: t('ss_pref_prod_notif'),
      desc: t('ss_pref_prod_notif_desc'),
    },
    {
      key: 'compactDisplay',
      label: t('ss_pref_compact'),
      desc: t('ss_pref_compact_desc'),
    },
  ]

  return (
    <section
      data-ss-preferences-section
      className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-4 shadow-sm"
    >
      <div className="border-b border-outline-variant pb-3 space-y-0.5">
        <h2 className="font-headline font-semibold text-xl text-on-surface flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-primary" aria-hidden="true" />
          <span>{t('ss_sec_prefs_title')}</span>
        </h2>
        <p className="text-xs text-on-surface-variant">{t('ss_sec_prefs_sub')}</p>
      </div>

      {/* Preferred Language (live synced with LanguageContext) */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-surface-container-low border border-outline-variant">
        <div className="flex items-center gap-2.5">
          <Globe2 className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold text-on-surface">{t('ss_pref_language')}</p>
            <p className="text-xs text-on-surface-variant">{t('ss_pref_language_desc')}</p>
          </div>
        </div>

        <div className="inline-flex rounded-lg border border-outline-variant bg-surface p-1 gap-1">
          <button
            type="button"
            onClick={() => setLanguage('en')}
            data-ss-lang-en
            className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
              language === 'en' ? 'bg-primary text-on-primary' : 'text-on-surface-variant'
            }`}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => setLanguage('or')}
            data-ss-lang-or
            className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
              language === 'or' ? 'bg-primary text-on-primary' : 'text-on-surface-variant'
            }`}
          >
            ଓଡ଼ିଆ
          </button>
        </div>
      </div>

      {/* Notification & Display Toggles */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {toggles.map((item) => (
          <label
            key={item.key}
            className={`flex items-start justify-between gap-3 p-3.5 rounded-xl border border-outline-variant bg-surface-container-low/50 ${
              isEditing ? 'cursor-pointer hover:border-primary' : 'opacity-85 cursor-default'
            }`}
          >
            <div>
              <p className="text-sm font-semibold text-on-surface">{item.label}</p>
              <p className="text-xs text-on-surface-variant leading-relaxed">{item.desc}</p>
            </div>
            <input
              type="checkbox"
              checked={Boolean(preferences[item.key])}
              disabled={!isEditing}
              onChange={(e) => onPrefChange(item.key, e.target.checked)}
              data-ss-pref-toggle={item.key}
              className="mt-1 w-4 h-4 accent-primary shrink-0"
            />
          </label>
        ))}
      </div>
    </section>
  )
}
