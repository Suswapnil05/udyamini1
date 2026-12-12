import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  FileText,
  Info,
  Loader2,
  Paperclip,
  Send,
  Trash2,
  UserPlus,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { readSellerOrders, readSellerProducts } from '../../data/sellerDashboardData'
import {
  createLocalSupportTicket,
  SUPPORT_CATEGORIES,
  TICKET_PRIORITIES,
} from '../../data/sellerSupportData'
import { useActiveSellerWorkspace } from '../../hooks/useActiveSellerWorkspace'
import { useLanguage } from '../../hooks/useLanguage'
import {
  fetchSellerOrdersFromSupabase,
  fetchSellerProductsForShg,
} from '../../services/sellerBackendService'
import { createSupportTicketInSupabase } from '../../services/sellerSupportService'
import {
  validateSupportAttachment,
  validateSupportTicketForm,
} from '../../utils/sellerSupportValidation'

const DEFAULT_FORM = {
  subject: '',
  category: '',
  priority: 'medium',
  description: '',
  relatedOrderId: '',
  relatedProductId: '',
}

/**
 * Raise Support Ticket form (/seller/support/new) creating real tickets in Supabase
 * (`support_tickets` + private `support-attachments`) when signed in as verified SHG.
 */
export function SellerSupportNewTicketPage() {
  const { language, t } = useLanguage()
  const isOr = language === 'or'
  const {
    useBackend,
    user,
    activeApp,
    activeAppId,
    activeShgId,
  } = useActiveSellerWorkspace()

  const [backendOrders, setBackendOrders] = useState([])
  const [backendProducts, setBackendProducts] = useState([])

  useEffect(() => {
    let ignore = false
    if (!useBackend || !activeShgId) {
      queueMicrotask(() => {
        if (!ignore) {
          setBackendOrders([])
          setBackendProducts([])
        }
      })
      return () => {
        ignore = true
      }
    }
    Promise.all([
      fetchSellerOrdersFromSupabase(activeShgId),
      fetchSellerProductsForShg(activeShgId),
    ]).then(([orders, products]) => {
      if (!ignore) {
        setBackendOrders(orders || [])
        setBackendProducts(products || [])
      }
    })
    return () => {
      ignore = true
    }
  }, [useBackend, activeShgId])

  const localOrders = useMemo(
    () => (!useBackend ? readSellerOrders(activeAppId) : []),
    [useBackend, activeAppId]
  )
  const localProducts = useMemo(
    () => (!useBackend ? readSellerProducts(activeAppId) : []),
    [useBackend, activeAppId]
  )

  const sellerOrders = useBackend ? backendOrders : localOrders
  const sellerProducts = useBackend ? backendProducts : localProducts

  const [form, setForm] = useState(DEFAULT_FORM)
  const [attachment, setAttachment] = useState(null)
  const [attachmentFile, setAttachmentFile] = useState(null)
  const [attachmentError, setAttachmentError] = useState('')
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [createdTicket, setCreatedTicket] = useState(null)
  const submitLockRef = useRef(false)

  const handleFieldChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    setErrors((prev) => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })
  }

  const handleSelectAttachment = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    const check = validateSupportAttachment(file)
    if (!check.valid) {
      setAttachmentError(check.errorKey)
      event.target.value = ''
      return
    }
    setAttachmentError('')
    if (attachment?.previewUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(attachment.previewUrl)
    }
    const previewUrl = URL.createObjectURL(file)
    setAttachment({
      name: file.name,
      type: file.type,
      size: file.size,
      previewUrl,
      isLocalObjectUrl: true,
    })
    setAttachmentFile(file)
    event.target.value = ''
  }

  const handleRemoveAttachment = () => {
    if (attachment?.previewUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(attachment.previewUrl)
    }
    setAttachment(null)
    setAttachmentFile(null)
    setAttachmentError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if ((!activeAppId && !activeShgId) || submitLockRef.current) return

    const validationErrors = validateSupportTicketForm(form)
    setErrors(validationErrors)
    if (Object.keys(validationErrors).length > 0) {
      return
    }

    submitLockRef.current = true
    setSubmitError('')
    setSubmitting(true)
    try {
      if (useBackend) {
        const res = await createSupportTicketInSupabase({
          userId: user?.id,
          shgId: activeShgId,
          form,
          attachmentFile,
        })
        if (!res.ok) {
          setSubmitError(res.error || (isOr ? 'ଟିକେଟ୍ ପଠାଯାଇପାରିଲା ନାହିଁ।' : 'Could not submit support ticket.'))
          return
        }
        setCreatedTicket(res.ticket)
        window.scrollTo({ top: 0, behavior: 'smooth' })
        return
      }

      const record = createLocalSupportTicket({
        applicationId: activeAppId,
        subject: form.subject,
        category: form.category,
        priority: form.priority,
        description: form.description,
        relatedOrderId: form.relatedOrderId,
        relatedProductId: form.relatedProductId,
        attachment,
      })
      if (record) {
        setCreatedTicket(record)
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }
    } finally {
      setSubmitting(false)
      setTimeout(() => {
        submitLockRef.current = false
      }, 400)
    }
  }

  if (!activeApp) {
    return (
      <div className="flex flex-col gap-gutter-md">
        <Link
          to="/seller/support"
          className="inline-flex items-center gap-1.5 font-label text-label-md text-primary hover:underline w-fit"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t('ssup_back_to_support')}</span>
        </Link>

        <section
          data-ssup-no-app
          className="bg-tertiary-container/45 border border-mustard rounded-2xl p-gutter-xl text-center space-y-3"
        >
          <h1 className="font-headline font-bold text-2xl text-on-surface">
            {t('so_no_app_title')}
          </h1>
          <p className="text-sm text-on-surface-variant max-w-lg mx-auto">{t('ssup_no_app_desc')}</p>
          <Link
            to="/seller/onboarding"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary text-on-primary text-sm font-semibold"
          >
            <UserPlus className="w-4 h-4" aria-hidden="true" />
            <span>{t('so_no_app_cta')}</span>
          </Link>
        </section>
      </div>
    )
  }

  if (createdTicket) {
    return (
      <div className="flex flex-col gap-gutter-lg">
        <Link
          to="/seller/support"
          className="inline-flex items-center gap-1.5 font-label text-label-md text-primary hover:underline w-fit"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t('ssup_back_to_support')}</span>
        </Link>

        <section
          data-ssup-ticket-success
          className="bg-surface border border-primary/30 rounded-2xl p-gutter-xl space-y-4 shadow-sm"
        >
          <div className="flex items-start gap-3">
            <span className="w-12 h-12 rounded-2xl bg-primary-container text-primary inline-flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <h1 className="font-headline font-bold text-2xl sm:text-3xl text-on-surface">
                {t('ssup_success_title')}
              </h1>
              <p className="text-sm text-on-surface-variant">{t('ssup_success_desc')}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-surface-container-low border border-outline-variant rounded-xl p-4 text-sm">
            <div>
              <p className="text-xs text-on-surface-variant">{t('ssup_th_ticket_id')}</p>
              <p data-ssup-created-id className="font-semibold text-primary tabular-nums">
                #{createdTicket.ticketId}
              </p>
            </div>
            <div>
              <p className="text-xs text-on-surface-variant">{t('ssup_th_status')}</p>
              <p className="font-semibold text-on-surface">{t('ssup_status_open')}</p>
            </div>
            <div>
              <p className="text-xs text-on-surface-variant">{t('ssup_shg_owner_lbl')}</p>
              <p className="font-semibold text-on-surface">{activeApp.shgName}</p>
            </div>
          </div>

          <div
            role="note"
            className="rounded-xl border border-mustard/60 bg-tertiary-container/40 px-4 py-3 text-xs sm:text-sm text-on-tertiary-container"
          >
            {t('ssup_success_proto_warning')}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              to={`/seller/support/tickets/${encodeURIComponent(createdTicket.ticketId)}`}
              data-ssup-view-created-ticket
              className="px-4 py-2.5 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:opacity-90"
            >
              {t('ssup_view_ticket_details')}
            </Link>
            <Link
              to="/seller/support/tickets"
              className="px-4 py-2.5 rounded-lg border border-primary text-primary text-sm font-semibold hover:bg-surface-container"
            >
              {t('ssup_my_tickets_btn')}
            </Link>
          </div>
        </section>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="space-y-2 pb-gutter-md border-b border-outline-variant">
        <Link
          to="/seller/support"
          className="inline-flex items-center gap-1.5 font-label text-label-md text-primary hover:underline w-fit"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t('ssup_back_to_support')}</span>
        </Link>
        <h1 className="font-headline font-bold text-3xl text-on-surface">
          {t('ssup_new_title')}
        </h1>
        <p className="text-sm text-on-surface-variant">
          {t('ssup_new_sub')} • <strong>{activeApp.shgName}</strong> ({activeApp.applicationId})
        </p>
      </div>

      <div
        role="note"
        className="rounded-xl border border-mustard/60 bg-tertiary-container/40 px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm text-on-tertiary-container"
      >
        <Info className="w-4 h-4 text-tertiary shrink-0 mt-0.5" aria-hidden="true" />
        <span>{t('ssup_ticket_proto_notice')}</span>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-gutter-md shadow-sm"
      >
        {Object.keys(errors).length > 0 ? (
          <div
            role="alert"
            data-ssup-form-error
            className="rounded-xl border border-error bg-secondary-container/60 px-4 py-3 flex items-center gap-2.5 text-sm font-medium text-on-secondary-container"
          >
            <AlertCircle className="w-4 h-4 text-error shrink-0" aria-hidden="true" />
            <span>{t('ssup_err_form_banner')}</span>
          </div>
        ) : null}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          <div className="md:col-span-2 flex flex-col gap-1.5">
            <label htmlFor="ssup-subject" className="text-xs font-semibold text-on-surface">
              {t('ssup_field_subject')} <span className="text-secondary">*</span>
            </label>
            <input
              id="ssup-subject"
              type="text"
              value={form.subject}
              aria-invalid={Boolean(errors.subject)}
              onChange={(e) => handleFieldChange('subject', e.target.value)}
              placeholder={t('ssup_field_subject_ph')}
              className={`min-h-[42px] px-3 rounded-lg border text-sm text-on-surface focus:outline-none ${
                errors.subject ? 'border-error' : 'border-outline focus:border-primary'
              }`}
            />
            {errors.subject ? (
              <span className="text-xs text-error font-medium">{t(errors.subject)}</span>
            ) : null}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="ssup-category" className="text-xs font-semibold text-on-surface">
              {t('ssup_field_category')} <span className="text-secondary">*</span>
            </label>
            <select
              id="ssup-category"
              value={form.category}
              aria-invalid={Boolean(errors.category)}
              onChange={(e) => handleFieldChange('category', e.target.value)}
              className={`min-h-[42px] px-3 rounded-lg border bg-surface text-sm text-on-surface focus:outline-none ${
                errors.category ? 'border-error' : 'border-outline focus:border-primary'
              }`}
            >
              <option value="">{t('ssup_select_category')}</option>
              {SUPPORT_CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {t(cat.labelKey)}
                </option>
              ))}
            </select>
            {errors.category ? (
              <span className="text-xs text-error font-medium">{t(errors.category)}</span>
            ) : null}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="ssup-priority" className="text-xs font-semibold text-on-surface">
              {t('ssup_field_priority')} <span className="text-secondary">*</span>
            </label>
            <select
              id="ssup-priority"
              value={form.priority}
              aria-invalid={Boolean(errors.priority)}
              onChange={(e) => handleFieldChange('priority', e.target.value)}
              className="min-h-[42px] px-3 rounded-lg border border-outline bg-surface text-sm text-on-surface focus:border-primary focus:outline-none"
            >
              {TICKET_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {t(`ssup_priority_${p}`)}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2 flex flex-col gap-1.5">
            <label htmlFor="ssup-description" className="text-xs font-semibold text-on-surface">
              {t('ssup_field_desc')} <span className="text-secondary">*</span>
            </label>
            <textarea
              id="ssup-description"
              rows={4}
              value={form.description}
              aria-invalid={Boolean(errors.description)}
              onChange={(e) => handleFieldChange('description', e.target.value)}
              placeholder={t('ssup_field_desc_ph')}
              className={`p-3 rounded-lg border text-sm text-on-surface focus:outline-none ${
                errors.description ? 'border-error' : 'border-outline focus:border-primary'
              }`}
            />
            {errors.description ? (
              <span className="text-xs text-error font-medium">{t(errors.description)}</span>
            ) : null}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="ssup-related-order" className="text-xs font-semibold text-on-surface">
              {t('ssup_field_rel_order')}
            </label>
            <select
              id="ssup-related-order"
              value={form.relatedOrderId}
              onChange={(e) => handleFieldChange('relatedOrderId', e.target.value)}
              className="min-h-[42px] px-3 rounded-lg border border-outline bg-surface text-sm text-on-surface focus:border-primary focus:outline-none"
            >
              <option value="">{t('ssup_none_optional')}</option>
              {sellerOrders.map((ord) => (
                <option key={ord.orderId} value={ord.orderId}>
                  #{ord.orderId}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="ssup-related-product" className="text-xs font-semibold text-on-surface">
              {t('ssup_field_rel_product')}
            </label>
            <select
              id="ssup-related-product"
              value={form.relatedProductId}
              onChange={(e) => handleFieldChange('relatedProductId', e.target.value)}
              className="min-h-[42px] px-3 rounded-lg border border-outline bg-surface text-sm text-on-surface focus:border-primary focus:outline-none"
            >
              <option value="">{t('ssup_none_optional')}</option>
              {sellerProducts.map((prod) => (
                <option key={prod.id} value={prod.id}>
                  {(isOr && prod.nameOr ? prod.nameOr : prod.nameEn) || prod.id}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Optional Local-Only Attachment Preview */}
        <div className="space-y-2 pt-2 border-t border-outline-variant">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-on-surface">{t('ssup_field_attachment')}</p>
              <p className="text-[11px] text-on-surface-variant">{t('ssup_att_rules')}</p>
            </div>
            <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-primary text-primary hover:bg-surface-container text-xs font-semibold cursor-pointer">
              <Paperclip className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('ssup_att_choose_btn')}</span>
              <input
                id="ssup-attachment"
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                onChange={handleSelectAttachment}
                className="sr-only"
              />
            </label>
          </div>

          {attachmentError ? (
            <p role="alert" data-ssup-att-error className="text-xs font-semibold text-error">
              {t(attachmentError)}
            </p>
          ) : null}

          {attachment ? (
            <div
              data-ssup-att-preview
              className="rounded-xl border border-outline-variant bg-surface-container-low p-3 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                {attachment.type === 'application/pdf' ? (
                  <span className="w-12 h-12 rounded-lg bg-secondary-container text-secondary inline-flex items-center justify-center shrink-0">
                    <FileText className="w-6 h-6" aria-hidden="true" />
                  </span>
                ) : (
                  <img
                    src={attachment.previewUrl}
                    alt={attachment.name}
                    className="w-12 h-12 rounded-lg object-cover border border-outline-variant shrink-0"
                  />
                )}
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-on-surface truncate">{attachment.name}</p>
                  <p className="text-[11px] text-on-surface-variant">
                    {Math.max(1, Math.round(attachment.size / 1024))} KB • {t('ssup_att_local_tag')}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleRemoveAttachment}
                data-ssup-att-remove
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-outline-variant text-secondary hover:bg-secondary-container/30 text-xs font-semibold cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t('ss_img_remove')}</span>
              </button>
            </div>
          ) : null}
        </div>

        {submitError ? (
          <div
            role="alert"
            className="rounded-xl border border-error bg-secondary-container/60 px-4 py-3 flex items-center gap-2 text-sm text-on-secondary-container"
          >
            <AlertCircle className="w-4 h-4 text-error shrink-0" aria-hidden="true" />
            <span>{submitError}</span>
          </div>
        ) : null}

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-outline-variant">
          <Link
            to="/seller/support"
            className="px-4 py-2.5 rounded-lg border border-outline-variant text-sm font-semibold text-on-surface hover:bg-surface-container-low"
          >
            {t('ss_btn_cancel')}
          </Link>
          <button
            type="submit"
            disabled={submitting}
            data-ssup-submit-ticket
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary text-on-primary hover:opacity-90 disabled:opacity-60 text-sm font-semibold cursor-pointer"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="w-4 h-4" aria-hidden="true" />
            )}
            <span>{t('ssup_submit_ticket_btn')}</span>
          </button>
        </div>
      </form>
    </div>
  )
}
