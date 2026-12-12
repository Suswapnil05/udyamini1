import { useMemo, useState } from 'react'
import {
  CheckCircle2,
  ExternalLink,
  FileText,
  Loader2,
  Pencil,
  Plus,
  Receipt,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import { EXPENSE_CATEGORIES, SELLER_EXPENSES_STORAGE_KEY } from '../../../data/sellerAnalyticsData'
import { useLanguage } from '../../../hooks/useLanguage'
import {
  createSellerExpenseInSupabase,
  deleteSellerExpenseInSupabase,
  getExpenseReceiptSignedUrl,
  updateSellerExpenseInSupabase,
} from '../../../services/sellerFinanceService'
import { formatInr } from '../../../utils/sellerEarningsHelpers'

const DEFAULT_FORM = {
  category: 'raw_materials',
  title: '',
  amount: '',
  expenseDate: new Date().toISOString().slice(0, 10),
  description: '',
}

function saveLocalExpenses(applicationId, nextForApp) {
  if (typeof window === 'undefined' || !applicationId) return
  try {
    const raw = window.localStorage.getItem(SELLER_EXPENSES_STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    const others = Array.isArray(parsed)
      ? parsed.filter((item) => item && item.applicationId !== applicationId)
      : []
    window.localStorage.setItem(
      SELLER_EXPENSES_STORAGE_KEY,
      JSON.stringify([...others, ...nextForApp])
    )
  } catch {
    // ignore storage quota errors
  }
}

/**
 * Seller Business Expenses manager connected to Supabase `shg_expenses` + private `expense-receipts`.
 */
export function SellerExpensesPanel({
  expenses = [],
  useBackend = false,
  userId = '',
  shgId = '',
  applicationId = '',
  onExpensesChange,
}) {
  const { language, t } = useLanguage()
  const isOr = language === 'or'

  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState('')
  const [form, setForm] = useState(DEFAULT_FORM)
  const [receiptFile, setReceiptFile] = useState(null)
  const [saving, setSaving] = useState(false)
  const [confirmDeleteId, setConfirmDeleteId] = useState('')
  const [openingReceiptId, setOpeningReceiptId] = useState('')
  const [feedback, setFeedback] = useState(null)

  const [monthPrefix] = useState(() => new Date().toISOString().slice(0, 7))

  const { totalAmount, thisMonthTotal, byCategory } = useMemo(() => {
    const map = {}
    EXPENSE_CATEGORIES.forEach((c) => {
      map[c.id] = 0
    })
    let total = 0
    let monthTotal = 0
    ;(Array.isArray(expenses) ? expenses : []).forEach((item) => {
      const amt = Number(item.amount) || 0
      total += amt
      if (String(item.expenseDate || '').startsWith(monthPrefix)) {
        monthTotal += amt
      }
      const key = map[item.category] !== undefined ? item.category : 'other'
      map[key] += amt
    })
    return { totalAmount: total, thisMonthTotal: monthTotal, byCategory: map }
  }, [expenses, monthPrefix])

  const openAddForm = () => {
    setEditingId('')
    setForm({
      ...DEFAULT_FORM,
      expenseDate: new Date().toISOString().slice(0, 10),
    })
    setReceiptFile(null)
    setFeedback(null)
    setShowForm(true)
  }

  const openEditForm = (item) => {
    setEditingId(item.id)
    setForm({
      category: item.category || 'other',
      title: item.title || '',
      amount: String(item.amount ?? ''),
      expenseDate: String(item.expenseDate || '').slice(0, 10),
      description: item.description || '',
    })
    setReceiptFile(null)
    setFeedback(null)
    setShowForm(true)
  }

  const handleCloseForm = () => {
    setShowForm(false)
    setEditingId('')
    setReceiptFile(null)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const cleanTitle = form.title.trim()
    const parsedAmount = Number(form.amount)
    if (!cleanTitle) {
      setFeedback({
        type: 'error',
        message: isOr ? 'ଖର୍ଚ୍ଚର ନାମ ଲେଖନ୍ତୁ।' : 'Please enter an expense title.',
      })
      return
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setFeedback({
        type: 'error',
        message: isOr ? 'ସଠିକ୍ ଖର୍ଚ୍ଚ ରାଶି (₹) ଲେଖନ୍ତୁ।' : 'Please enter a valid positive amount (₹).',
      })
      return
    }
    if (!form.expenseDate) {
      setFeedback({
        type: 'error',
        message: isOr ? 'ତାରିଖ ବାଛନ୍ତୁ।' : 'Please select an expense date.',
      })
      return
    }

    setSaving(true)
    setFeedback(null)

    try {
      if (useBackend) {
        const res = editingId
          ? await updateSellerExpenseInSupabase({
              userId,
              shgId,
              expenseId: editingId,
              form,
              receiptFile,
            })
          : await createSellerExpenseInSupabase({
              userId,
              shgId,
              form,
              receiptFile,
            })

        if (!res.ok) {
          setFeedback({
            type: 'error',
            message: res.error || (isOr ? 'ଖର୍ଚ୍ଚ ସେଭ୍ ହୋଇପାରିଲା ନାହିଁ।' : 'Could not save expense.'),
          })
          return
        }

        const nextList = editingId
          ? expenses.map((item) => (item.id === editingId ? res.expense : item))
          : [res.expense, ...expenses]
        onExpensesChange?.(nextList)
      } else {
        const nowIso = new Date().toISOString()
        let nextList
        if (editingId) {
          nextList = expenses.map((item) =>
            item.id === editingId
              ? {
                  ...item,
                  category: form.category,
                  title: cleanTitle,
                  amount: parsedAmount,
                  expenseDate: form.expenseDate,
                  description: form.description.trim(),
                  updatedAt: nowIso,
                }
              : item
          )
        } else {
          const newItem = {
            id: `EXP-${Date.now()}`,
            applicationId,
            category: form.category,
            title: cleanTitle,
            amount: parsedAmount,
            expenseDate: form.expenseDate,
            description: form.description.trim(),
            receiptPath: '',
            receiptName: receiptFile ? receiptFile.name : '',
            createdAt: nowIso,
            updatedAt: nowIso,
          }
          nextList = [newItem, ...expenses]
        }
        saveLocalExpenses(applicationId, nextList)
        onExpensesChange?.(nextList)
      }

      handleCloseForm()
      setFeedback({
        type: 'success',
        message: isOr ? 'ବ୍ୟବସାୟିକ ଖର୍ଚ୍ଚ ସେଭ୍ ହୋଇଛି।' : 'Business expense saved.',
      })
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (expenseId) => {
    setSaving(true)
    setFeedback(null)
    try {
      if (useBackend) {
        const res = await deleteSellerExpenseInSupabase({ shgId, expenseId })
        if (!res.ok) {
          setFeedback({
            type: 'error',
            message: res.error || (isOr ? 'ଖର୍ଚ୍ଚ ବିଲୋପ ହୋଇପାରିଲା ନାହିଁ।' : 'Unable to delete expense.'),
          })
          return
        }
      }
      const nextList = expenses.filter((item) => item.id !== expenseId)
      if (!useBackend) {
        saveLocalExpenses(applicationId, nextList)
      }
      onExpensesChange?.(nextList)
      setConfirmDeleteId('')
      setFeedback({
        type: 'success',
        message: isOr ? 'ଖର୍ଚ୍ଚ ରେକର୍ଡ୍ ବିଲୋପ ହୋଇଛି।' : 'Expense record deleted.',
      })
    } finally {
      setSaving(false)
    }
  }

  const handleOpenReceipt = async (item) => {
    if (!item.receiptPath) return
    setOpeningReceiptId(item.id)
    try {
      const signed = await getExpenseReceiptSignedUrl(item.receiptPath)
      if (signed) {
        window.open(signed, '_blank', 'noopener,noreferrer')
      } else {
        setFeedback({
          type: 'error',
          message: isOr
            ? 'ରସିଦ୍ ଫାଇଲ୍ ଖୋଲିବାରେ ତ୍ରୁଟି।'
            : 'Unable to generate secure link for receipt.',
        })
      }
    } finally {
      setOpeningReceiptId('')
    }
  }

  const categoryLabel = (categoryId) => {
    const found = EXPENSE_CATEGORIES.find((c) => c.id === categoryId)
    return found ? t(found.labelKey) : categoryId
  }

  return (
    <section
      data-se-expenses-panel
      className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 className="font-headline font-bold text-xl text-on-surface flex items-center gap-2">
            <Receipt className="w-5 h-5 text-primary" aria-hidden="true" />
            <span>{isOr ? 'SHG ବ୍ୟବସାୟ ଖର୍ଚ୍ଚ ରେକର୍ଡ୍' : 'SHG Business Expenses'}</span>
          </h2>
          <p className="text-xs sm:text-sm text-on-surface-variant">
            {isOr
              ? 'କଞ୍ଚାମାଲ, ପ୍ୟାକେଜିଂ, ଶ୍ରମ, ପରିବହନ ଓ ଅନ୍ୟାନ୍ୟ ଖର୍ଚ୍ଚ ଟ୍ରାକ୍ କରନ୍ତୁ।'
              : 'Record raw materials, packaging, labour, transport, and utility costs for accurate profit analytics.'}
          </p>
        </div>

        <button
          type="button"
          onClick={showForm ? handleCloseForm : openAddForm}
          className="inline-flex items-center gap-2 min-h-[40px] px-4 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:opacity-90 cursor-pointer"
        >
          {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          <span>
            {showForm
              ? isOr
                ? 'ବନ୍ଦ କରନ୍ତୁ'
                : 'Close Form'
              : isOr
                ? 'ନୂଆ ଖର୍ଚ୍ଚ ଯୋଗ କରନ୍ତୁ'
                : 'Add Expense'}
          </span>
        </button>
      </div>

      {/* Summary & Category Breakdown Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-outline-variant bg-surface-container/60 p-3.5">
          <p className="text-xs font-semibold text-on-surface-variant uppercase tracking-wide">
            {isOr ? 'ମୋଟ ରେକର୍ଡ୍ ଖର୍ଚ୍ଚ' : 'Total Recorded Expenses'}
          </p>
          <p className="mt-1 font-headline font-bold text-2xl text-on-surface tabular-nums">
            {formatInr(totalAmount)}
          </p>
        </div>
        <div className="rounded-xl border border-outline-variant bg-surface-container/60 p-3.5">
          <p className="text-xs font-semibold text-on-surface-variant uppercase tracking-wide">
            {isOr ? 'ଏହି ମାସର ଖର୍ଚ୍ଚ' : 'This Month Expenses'}
          </p>
          <p className="mt-1 font-headline font-bold text-2xl text-primary tabular-nums">
            {formatInr(thisMonthTotal)}
          </p>
        </div>
        <div className="sm:col-span-2 rounded-xl border border-outline-variant bg-surface-container/40 p-3.5">
          <p className="text-xs font-semibold text-on-surface-variant uppercase tracking-wide mb-2">
            {isOr ? 'ଶ୍ରେଣୀ ଅନୁଯାୟୀ ଖର୍ଚ୍ଚ' : 'Category Breakdown'}
          </p>
          <div className="flex flex-wrap gap-2">
            {EXPENSE_CATEGORIES.map((cat) => (
              <span
                key={cat.id}
                className="inline-flex items-center gap-1.5 rounded-full border border-outline-variant bg-surface px-2.5 py-1 text-xs font-medium text-on-surface tabular-nums"
              >
                <span className="text-on-surface-variant">{t(cat.labelKey)}:</span>
                <span className="font-semibold">{formatInr(byCategory[cat.id] || 0)}</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {feedback ? (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`rounded-xl border px-4 py-2.5 text-sm font-medium flex items-center gap-2 ${
            feedback.type === 'error'
              ? 'border-error bg-secondary-container/60 text-on-secondary-container'
              : 'border-primary/30 bg-primary-container text-on-primary-container'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{feedback.message}</span>
        </div>
      ) : null}

      {/* Add / Edit Expense Form */}
      {showForm ? (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-primary/25 bg-surface-container/50 p-4 sm:p-5 space-y-4"
        >
          <h3 className="font-title font-semibold text-base text-on-surface">
            {editingId
              ? isOr
                ? 'ଖର୍ଚ୍ଚ ସମ୍ପାଦନା କରନ୍ତୁ'
                : 'Edit Expense'
              : isOr
                ? 'ନୂଆ ବ୍ୟବସାୟ ଖର୍ଚ୍ଚ ଯୋଡ଼ନ୍ତୁ'
                : 'New Business Expense'}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <label className="space-y-1 text-xs font-semibold text-on-surface-variant">
              <span>{isOr ? 'ଶ୍ରେଣୀ *' : 'Category *'}</span>
              <select
                value={form.category}
                onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
                className="w-full h-10 rounded-lg border border-outline bg-surface px-3 text-sm text-on-surface"
              >
                {EXPENSE_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {t(cat.labelKey)}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-xs font-semibold text-on-surface-variant">
              <span>{isOr ? 'ଖର୍ଚ୍ଚର ନାମ *' : 'Expense Title *'}</span>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                placeholder={isOr ? 'ଉଦା: ହଳଦୀ ଗୁଣ୍ଡ କ୍ରୟ' : 'e.g. Organic jaggery batch'}
                className="w-full h-10 rounded-lg border border-outline bg-surface px-3 text-sm text-on-surface"
              />
            </label>

            <label className="space-y-1 text-xs font-semibold text-on-surface-variant">
              <span>{isOr ? 'ରାଶି (₹) *' : 'Amount (₹) *'}</span>
              <input
                type="number"
                required
                min="1"
                step="0.01"
                value={form.amount}
                onChange={(e) => setForm((prev) => ({ ...prev, amount: e.target.value }))}
                placeholder="500"
                className="w-full h-10 rounded-lg border border-outline bg-surface px-3 text-sm text-on-surface tabular-nums"
              />
            </label>

            <label className="space-y-1 text-xs font-semibold text-on-surface-variant">
              <span>{isOr ? 'ତାରିଖ *' : 'Expense Date *'}</span>
              <input
                type="date"
                required
                value={form.expenseDate}
                onChange={(e) => setForm((prev) => ({ ...prev, expenseDate: e.target.value }))}
                className="w-full h-10 rounded-lg border border-outline bg-surface px-3 text-sm text-on-surface"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            <label className="space-y-1 text-xs font-semibold text-on-surface-variant">
              <span>{isOr ? 'ବିବରଣୀ (ଇଚ୍ଛାଧୀନ)' : 'Notes (Optional)'}</span>
              <input
                type="text"
                value={form.description}
                onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                placeholder={isOr ? 'ସପ୍ଲାୟର୍ ବା ବିଲ୍ ବିବରଣୀ' : 'Supplier or bill reference'}
                className="w-full h-10 rounded-lg border border-outline bg-surface px-3 text-sm text-on-surface"
              />
            </label>

            <label className="space-y-1 text-xs font-semibold text-on-surface-variant">
              <span>{isOr ? 'ରସିଦ୍ / ବିଲ୍ ଅପଲୋଡ୍ (ବୈକଳ୍ପିକ)' : 'Receipt Attachment (Optional, JPG/PNG/PDF)'}</span>
              <div className="flex items-center gap-2 h-10 rounded-lg border border-dashed border-outline bg-surface px-3 text-xs text-on-surface-variant">
                <Upload className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  onChange={(e) => setReceiptFile(e.target.files?.[0] || null)}
                  className="w-full text-xs text-on-surface file:mr-2 file:rounded file:border-0 file:bg-primary-container file:px-2 file:py-1 file:text-xs file:font-semibold file:text-on-primary-container"
                />
              </div>
            </label>
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={handleCloseForm}
              className="h-9 px-4 rounded-lg border border-outline-variant text-xs font-semibold text-on-surface hover:bg-surface cursor-pointer"
            >
              {isOr ? 'ବାତିଲ୍' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:opacity-90 disabled:opacity-60 cursor-pointer"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
              <span>{editingId ? (isOr ? 'ଅପଡେଟ୍ କରନ୍ତୁ' : 'Update Expense') : (isOr ? 'ସେଭ୍ କରନ୍ତୁ' : 'Save Expense')}</span>
            </button>
          </div>
        </form>
      ) : null}

      {/* Expenses List */}
      {expenses.length === 0 ? (
        <div className="rounded-xl border border-dashed border-outline-variant bg-surface-container/30 p-6 text-center space-y-1.5">
          <p className="text-sm font-semibold text-on-surface">
            {isOr ? 'ଏପର୍ଯ୍ୟନ୍ତ କୌଣସି ଖର୍ଚ୍ଚ ରେକର୍ଡ୍ ହୋଇନାହିଁ।' : 'No business expenses recorded yet.'}
          </p>
          <p className="text-xs text-on-surface-variant">
            {isOr
              ? 'ଆପଣଙ୍କର ପ୍ରକୃତ ଲାଭ-କ୍ଷତି ହିସାବ ପାଇଁ ଉପରୋକ୍ତ ବଟନ୍ କ୍ଲିକ୍ କରି ଖର୍ଚ୍ଚ ଯୋଡ଼ନ୍ତୁ।'
              : 'Add genuine expenses above so your Understand Your Business profit metrics remain accurate.'}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto border border-outline-variant rounded-xl">
          <table className="w-full text-left border-collapse text-sm">
            <thead className="bg-surface-container text-xs uppercase text-on-surface-variant">
              <tr>
                <th className="py-2.5 px-3 font-semibold">{isOr ? 'ତାରିଖ' : 'Date'}</th>
                <th className="py-2.5 px-3 font-semibold">{isOr ? 'ଶୀର୍ଷକ' : 'Title'}</th>
                <th className="py-2.5 px-3 font-semibold">{isOr ? 'ଶ୍ରେଣୀ' : 'Category'}</th>
                <th className="py-2.5 px-3 font-semibold">{isOr ? 'ରସିଦ୍' : 'Receipt'}</th>
                <th className="py-2.5 px-3 font-semibold text-right">{isOr ? 'ରାଶି' : 'Amount'}</th>
                <th className="py-2.5 px-3 font-semibold text-right">{isOr ? 'କାର୍ଯ୍ୟ' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {expenses.map((item) => (
                <tr key={item.id} className="hover:bg-surface-container/30">
                  <td className="py-2.5 px-3 text-xs text-on-surface-variant tabular-nums whitespace-nowrap">
                    {String(item.expenseDate || '').slice(0, 10)}
                  </td>
                  <td className="py-2.5 px-3">
                    <p className="font-semibold text-on-surface">{item.title}</p>
                    {item.description ? (
                      <p className="text-xs text-on-surface-variant line-clamp-1">{item.description}</p>
                    ) : null}
                  </td>
                  <td className="py-2.5 px-3 text-xs font-medium text-on-surface">
                    {categoryLabel(item.category)}
                  </td>
                  <td className="py-2.5 px-3 text-xs">
                    {item.receiptPath ? (
                      <button
                        type="button"
                        onClick={() => handleOpenReceipt(item)}
                        disabled={openingReceiptId === item.id}
                        className="inline-flex items-center gap-1 text-primary font-semibold hover:underline cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{item.receiptName || (isOr ? 'ରସିଦ୍ ଦେଖନ୍ତୁ' : 'View Receipt')}</span>
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </button>
                    ) : item.receiptName ? (
                      <span className="text-on-surface-variant">{item.receiptName}</span>
                    ) : (
                      <span className="text-on-surface-variant">—</span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-right font-semibold text-on-surface tabular-nums whitespace-nowrap">
                    {formatInr(item.amount)}
                  </td>
                  <td className="py-2.5 px-3 text-right whitespace-nowrap">
                    {confirmDeleteId === item.id ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleDelete(item.id)}
                          className="px-2 py-1 rounded bg-error text-on-error text-xs font-semibold cursor-pointer"
                        >
                          {isOr ? 'ନିଶ୍ଚିତ' : 'Delete'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId('')}
                          className="px-2 py-1 rounded border border-outline-variant text-xs font-semibold cursor-pointer"
                        >
                          {isOr ? 'ନା' : 'Cancel'}
                        </button>
                      </div>
                    ) : (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditForm(item)}
                          title={isOr ? 'ସମ୍ପାଦନା' : 'Edit'}
                          className="p-1.5 rounded-lg border border-outline-variant text-on-surface hover:bg-surface-container cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(item.id)}
                          title={isOr ? 'ବିଲୋପ' : 'Delete'}
                          className="p-1.5 rounded-lg border border-outline-variant text-error hover:bg-secondary-container/40 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
