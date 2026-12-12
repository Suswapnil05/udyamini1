import { useState } from 'react'
import { Edit3, FileCheck2, ImagePlus, MapPin, RotateCcw, Save, Trash2, User, X } from 'lucide-react'
import { getShgInitials } from '../../../data/sellerSettingsData'
import { useLanguage } from '../../../hooks/useLanguage'

/**
 * Seller Profile Overview header displaying avatar/initials, SHG identity, district/block,
 * contact name, honest prototype application badge, local photo upload/remove controls,
 * and Edit / Save / Reset / Cancel actions.
 */
export function SellerProfileAvatarCard({
  activeApp,
  form,
  isEditing,
  onStartEdit,
  onCancelEdit,
  onResetUnsaved,
  onSave,
  onSelectImage,
  onRemoveImage,
  imageError,
}) {
  const { t } = useLanguage()
  const [imgFailed, setImgFailed] = useState(false)
  const [failedUrl, setFailedUrl] = useState('')

  const previewUrl = form.profileImage?.previewUrl || ''
  const showPhoto = Boolean(previewUrl && !(imgFailed && failedUrl === previewUrl))
  const initials = getShgInitials(form.shgName || activeApp.shgName)

  return (
    <section
      data-ss-profile-header
      className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-4 shadow-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-4 min-w-0">
          {/* Avatar / Logo Preview with SHG Initials Fallback */}
          <div className="flex flex-col items-center gap-2 shrink-0">
            <div className="w-20 h-20 rounded-2xl border border-outline-variant bg-primary-container text-primary overflow-hidden flex items-center justify-center">
              {showPhoto ? (
                <img
                  src={previewUrl}
                  alt={form.shgName || activeApp.shgName}
                  onError={() => {
                    setImgFailed(true)
                    setFailedUrl(previewUrl)
                  }}
                  className="w-full h-full object-cover object-center"
                />
              ) : (
                <span data-ss-initials-fallback className="font-headline font-bold text-2xl">
                  {initials}
                </span>
              )}
            </div>

            {isEditing ? (
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-primary text-primary hover:bg-surface-container text-[11px] font-semibold cursor-pointer">
                  <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t('ss_img_select')}</span>
                  <input
                    id="ss-profile-image-input"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={onSelectImage}
                    className="sr-only"
                  />
                </label>

                {form.profileImage ? (
                  <button
                    type="button"
                    onClick={onRemoveImage}
                    data-ss-img-remove
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-outline-variant text-secondary hover:bg-secondary-container/30 text-[11px] font-semibold cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" aria-hidden="true" />
                    <span>{t('ss_img_remove')}</span>
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>

          {/* Identity Metadata */}
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                data-ss-proto-badge
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-tertiary-container text-on-tertiary-container border border-mustard text-xs font-semibold"
              >
                <FileCheck2 className="w-3.5 h-3.5 text-tertiary" aria-hidden="true" />
                <span>{t('ss_proto_status_badge')}</span>
              </span>

              <span className="font-label text-xs px-2.5 py-0.5 rounded-md bg-surface-container-low border border-outline-variant text-on-surface tabular-nums">
                {t('sd_app_id_label')}: {activeApp.applicationId}
              </span>
            </div>

            <h2 data-ss-overview-shg-name className="font-headline font-bold text-2xl sm:text-3xl text-on-surface truncate">
              {form.shgName || activeApp.shgName}
            </h2>
            {form.shgNameOr ? (
              <p lang="or" className="text-sm font-medium text-primary">
                {form.shgNameOr}
              </p>
            ) : null}

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-on-surface-variant pt-0.5">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-secondary shrink-0" aria-hidden="true" />
                <span>
                  {form.district || activeApp.district}
                  {form.block ? ` • ${form.block}` : ''}
                </span>
              </span>
              <span className="inline-flex items-center gap-1">
                <User className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
                <span>
                  {t('ss_contact_person_lbl')}: {form.contactName || activeApp.contactName}
                </span>
              </span>
            </div>

            {isEditing ? (
              <p className="text-[11px] text-on-surface-variant">{t('ss_img_local_hint')}</p>
            ) : null}
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!isEditing ? (
            <button
              type="button"
              onClick={onStartEdit}
              data-ss-edit-btn
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-primary text-on-primary hover:opacity-90 font-label text-label-md cursor-pointer"
            >
              <Edit3 className="w-4 h-4" aria-hidden="true" />
              <span>{t('ss_btn_edit_profile')}</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={onResetUnsaved}
                data-ss-reset-btn
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-outline-variant text-on-surface hover:bg-surface-container-low text-xs font-semibold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t('ss_btn_reset')}</span>
              </button>
              <button
                type="button"
                onClick={onCancelEdit}
                data-ss-cancel-btn
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-outline-variant text-on-surface hover:bg-surface-container-low text-sm font-semibold cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
                <span>{t('ss_btn_cancel')}</span>
              </button>
              <button
                type="button"
                onClick={onSave}
                data-ss-save-btn
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary hover:opacity-90 text-sm font-semibold cursor-pointer"
              >
                <Save className="w-4 h-4" aria-hidden="true" />
                <span>{t('ss_btn_save')}</span>
              </button>
            </>
          )}
        </div>
      </div>

      {imageError ? (
        <p role="alert" data-ss-img-error className="text-xs font-semibold text-error">
          {t(imageError)}
        </p>
      ) : null}
    </section>
  )
}
