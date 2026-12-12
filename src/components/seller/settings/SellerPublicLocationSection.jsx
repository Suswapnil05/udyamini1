import { useState } from 'react'
import { Lock, MapPin, Save } from 'lucide-react'
import { ODISHA_ONBOARDING_DISTRICTS } from '../../../data/sellerOnboardingData'
import { useLanguage } from '../../../hooks/useLanguage'
import { Button } from '../../ui/Button'

/**
 * Seller Public Storefront Location & Privacy Management section in Seller Settings.
 * Enforces explicit consent before publishing precise workshop/pickup coordinates;
 * never exposes private home residences without authorization.
 */
export function SellerPublicLocationSection({ location, onChange, onSave, saving, feedback }) {
  const { language, t } = useLanguage()
  const isOr = language === 'or'
  const [localMsg, setLocalMsg] = useState('')

  const handleSaveClick = async () => {
    setLocalMsg('')
    if (
      location.visibilityMode === 'public_business_location' &&
      !location.publicLocationConsented
    ) {
      setLocalMsg(
        isOr
          ? 'ସଠିକ୍ ବ୍ୟବସାୟିକ ଠିକଣା ପ୍ରକାଶ କରିବା ପୂର୍ବରୁ ସମ୍ମତି ବକ୍ସ ଚୟନ କରନ୍ତୁ।'
          : 'Please check the public business location consent box before publishing exact coordinates.'
      )
      return
    }
    await onSave()
  }

  return (
    <section className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-gutter-md shadow-sm">
      <div className="border-b border-outline-variant pb-3 space-y-1">
        <div className="flex items-center gap-2">
          <MapPin className="w-5 h-5 text-primary" aria-hidden="true" />
          <h2 className="font-headline font-semibold text-xl text-on-surface">
            {t('ss_loc_title')}
          </h2>
        </div>
        <p className="text-xs text-on-surface-variant">{t('ss_loc_sub')}</p>
      </div>

      <div className="rounded-xl border border-primary/30 bg-surface-container-low px-3.5 py-2.5 flex items-start gap-2 text-xs text-on-surface-variant">
        <Lock className="w-4 h-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
        <span>{t('ss_loc_privacy_banner')}</span>
      </div>

      {localMsg || feedback ? (
        <div className="rounded-lg border border-primary/40 bg-primary-container/30 px-3 py-2 text-xs text-on-surface">
          {localMsg || feedback}
        </div>
      ) : null}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <select
          aria-label="Storefront district"
          value={location.district}
          onChange={(e) => onChange({ ...location, district: e.target.value })}
          className="min-h-[40px] rounded-lg border border-outline-variant bg-surface-container-low px-3 text-sm"
        >
          {ODISHA_ONBOARDING_DISTRICTS.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>

        <input
          type="text"
          value={location.block}
          onChange={(e) => onChange({ ...location, block: e.target.value })}
          placeholder="Block"
          className="min-h-[40px] rounded-lg border border-outline-variant bg-surface-container-low px-3 text-sm"
        />

        <input
          type="text"
          value={location.villageLocality}
          onChange={(e) => onChange({ ...location, villageLocality: e.target.value })}
          placeholder="Village / Locality"
          className="min-h-[40px] rounded-lg border border-outline-variant bg-surface-container-low px-3 text-sm"
        />

        <input
          type="text"
          maxLength={6}
          value={location.pinCode}
          onChange={(e) => onChange({ ...location, pinCode: e.target.value.replace(/\D/g, '') })}
          placeholder="PIN Code (6 digits)"
          className="min-h-[40px] rounded-lg border border-outline-variant bg-surface-container-low px-3 text-sm tabular-nums"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <select
          aria-label="Location visibility preference"
          value={location.visibilityMode}
          onChange={(e) => onChange({ ...location, visibilityMode: e.target.value })}
          className="min-h-[40px] rounded-lg border border-outline-variant bg-surface-container-low px-3 text-sm"
        >
          <option value="district_only">{t('ss_loc_vis_district')}</option>
          <option value="public_business_location">{t('ss_loc_vis_public')}</option>
          <option value="hidden">{t('ss_loc_vis_hidden')}</option>
        </select>

        <input
          type="text"
          value={location.openingHours}
          onChange={(e) => onChange({ ...location, openingHours: e.target.value })}
          placeholder="Business hours (e.g. Mon–Sat 9:00 AM – 6:00 PM)"
          className="min-h-[40px] rounded-lg border border-outline-variant bg-surface-container-low px-3 text-sm"
        />
      </div>

      {/* MTO Service Coverage & Perishable Fulfilment Radius */}
      <div className="rounded-xl border border-outline-variant bg-surface-container-low p-3 space-y-2.5">
        <p className="font-label text-xs font-semibold text-on-surface">
          {isOr
            ? 'ତାଜା Made-to-Order ଡେଲିଭରି କ୍ଷେତ୍ର ଓ ଶୁଳ୍କ'
            : 'Made-to-Order Perishable Service Coverage & Fees'}
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <input
            type="text"
            value={location.servicePinCodesCsv || ''}
            onChange={(e) => onChange({ ...location, servicePinCodesCsv: e.target.value })}
            placeholder="Service PINs (751001, 751007)"
            className="min-h-[38px] rounded-lg border border-outline-variant bg-surface px-3 text-xs sm:col-span-2"
          />
          <input
            type="number"
            min="1"
            max="500"
            value={location.serviceRadiusKm ?? '30'}
            onChange={(e) => onChange({ ...location, serviceRadiusKm: e.target.value })}
            placeholder="Radius (km)"
            className="min-h-[38px] rounded-lg border border-outline-variant bg-surface px-3 text-xs tabular-nums"
          />
          <input
            type="number"
            min="0"
            value={location.baseDeliveryFee ?? '50'}
            onChange={(e) => onChange({ ...location, baseDeliveryFee: e.target.value })}
            placeholder="Base fee (₹)"
            className="min-h-[38px] rounded-lg border border-outline-variant bg-surface px-3 text-xs tabular-nums"
          />
        </div>
        <div className="flex flex-wrap gap-5 text-xs">
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={location.supportsDelivery !== false}
              onChange={(e) => onChange({ ...location, supportsDelivery: e.target.checked })}
              className="accent-primary"
            />
            <span>{isOr ? 'ଡେଲିଭରି ସେବା ଉପଲବ୍ଧ' : 'Local Delivery Supported'}</span>
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={location.supportsPickup !== false}
              onChange={(e) => onChange({ ...location, supportsPickup: e.target.checked })}
              className="accent-primary"
            />
            <span>{isOr ? 'ପିକଅପ୍ କେନ୍ଦ୍ର ଉପଲବ୍ଧ' : 'Customer Pickup Supported'}</span>
          </label>
        </div>
      </div>

      {location.visibilityMode === 'public_business_location' ? (
        <div className="space-y-3 pt-2 border-t border-outline-variant">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={location.publicBusinessAddress}
              onChange={(e) => onChange({ ...location, publicBusinessAddress: e.target.value })}
              placeholder="Public Business Workshop / Store Address"
              className="min-h-[40px] rounded-lg border border-outline-variant bg-surface-container-low px-3 text-sm"
            />
            <input
              type="text"
              value={location.publicPickupPoint}
              onChange={(e) => onChange({ ...location, publicPickupPoint: e.target.value })}
              placeholder="Public Pickup Point (optional)"
              className="min-h-[40px] rounded-lg border border-outline-variant bg-surface-container-low px-3 text-sm"
            />
            <input
              type="number"
              step="0.000001"
              value={location.latitude}
              onChange={(e) => onChange({ ...location, latitude: e.target.value })}
              placeholder="Latitude (e.g. 19.8135)"
              className="min-h-[40px] rounded-lg border border-outline-variant bg-surface-container-low px-3 text-sm tabular-nums"
            />
            <input
              type="number"
              step="0.000001"
              value={location.longitude}
              onChange={(e) => onChange({ ...location, longitude: e.target.value })}
              placeholder="Longitude (e.g. 85.8312)"
              className="min-h-[40px] rounded-lg border border-outline-variant bg-surface-container-low px-3 text-sm tabular-nums"
            />
          </div>

          <label className="inline-flex items-start gap-2 text-xs font-semibold text-on-surface cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(location.publicLocationConsented)}
              onChange={(e) =>
                onChange({ ...location, publicLocationConsented: e.target.checked })
              }
              className="accent-primary mt-0.5"
            />
            <span>{t('ss_loc_consent_checkbox')}</span>
          </label>
        </div>
      ) : null}

      <Button type="button" variant="primary" size="md" disabled={saving} onClick={handleSaveClick} className="gap-1.5">
        <Save className="w-4 h-4" />
        <span>{saving ? t('pdem_saving') : t('ss_loc_save_btn')}</span>
      </Button>
    </section>
  )
}
