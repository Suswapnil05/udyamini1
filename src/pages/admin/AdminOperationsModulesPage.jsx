import { useCallback, useEffect, useState } from 'react'
import {
  Activity,
  BarChart3,
  Bell,
  Building2,
  CheckCircle2,
  History,
  Image,
  Languages,
  LifeBuoy,
  MapPin,
  Megaphone,
  MessageSquareQuote,
  RefreshCw,
  Send,
  Settings,
  ShieldCheck,
  Truck,
  Users,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../hooks/useLanguage'
import {
  createAdminCmsItem,
  fetchAdminCmsAndSystem,
  fetchAdminCustomersDirectory,
  fetchAdminDeliveryMonitoring,
  fetchAdminOperationsFeeds,
  fetchAdminPlatformAnalytics,
  publishAdminAnnouncement,
  saveAdminPlatformSetting,
  updateAdminSupportTicket,
} from '../../services/adminOperationsService'

const ROUTE_TITLES = {
  analytics: { title: 'Platform Analytics', titleOr: 'ପ୍ଲାଟଫର୍ମ ଆନାଲିଟିକ୍ସ', icon: BarChart3 },
  verifications: { title: 'SHG Verification Queue', titleOr: 'SHG ଯାଞ୍ଚ ତାଲିକା', icon: ShieldCheck },
  districts: { title: 'District-wise SHGs', titleOr: 'ଜିଲ୍ଲାୱାରୀ SHG', icon: MapPin },
  customers: { title: 'Customer Management', titleOr: 'ଗ୍ରାହକ ପରିଚାଳନା', icon: Users },
  customers_activity: { title: 'Customer Activity', titleOr: 'ଗ୍ରାହକ କାର୍ଯ୍ୟକଳାପ', icon: Activity },
  reviews: { title: 'Reviews & Feedback', titleOr: 'ସମୀକ୍ଷା ଓ ମତାମତ', icon: MessageSquareQuote },
  delivery: { title: 'Delivery Monitoring', titleOr: 'ଡେଲିଭରି ମନିଟରିଂ', icon: Truck },
  notifications: { title: 'Platform Notifications', titleOr: 'ବିଜ୍ଞପ୍ତି', icon: Bell },
  support: { title: 'Support Tickets', titleOr: 'ସହାୟତା ଟିକେଟ୍', icon: LifeBuoy },
  announcements: { title: 'Platform Announcements', titleOr: 'ପ୍ଲାଟଫର୍ମ ଘୋଷଣା', icon: Megaphone },
  content_homepage: { title: 'Homepage Management', titleOr: 'ମୂଳ ପୃଷ୍ଠା ପରିଚାଳନା', icon: Image },
  content_stories: { title: 'SHG Stories Management', titleOr: 'SHG କାହାଣୀ ପରିଚାଳନା', icon: Building2 },
  content_banners: { title: 'Banners Management', titleOr: 'ବ୍ୟାନର ପରିଚାଳନା', icon: Image },
  content_languages: { title: 'Language Governance', titleOr: 'ଭାଷା ପରିଚାଳନା', icon: Languages },
  system_roles: { title: 'Admin Roles & Access', titleOr: 'ଆଡମିନ୍ ଭୂମିକା', icon: ShieldCheck },
  system_audit: { title: 'Admin Audit Logs', titleOr: 'ଆଡମିନ୍ ଅଡିଟ୍ ଲଗ୍', icon: History },
  system_settings: { title: 'Platform Settings', titleOr: 'ପ୍ଲାଟଫର୍ମ ସେଟିଂସ୍', icon: Settings },
}

export function AdminOperationsModulesPage({ moduleKey = 'analytics' }) {
  const { language } = useLanguage()
  const isOr = language === 'or'
  const meta = ROUTE_TITLES[moduleKey] || ROUTE_TITLES.analytics
  const HeaderIcon = meta.icon

  const [loading, setLoading] = useState(true)
  const [analytics, setAnalytics] = useState(null)
  const [customers, setCustomers] = useState([])
  const [shipments, setShipments] = useState([])
  const [opsFeeds, setOpsFeeds] = useState({ tickets: [], announcements: [], notifications: [] })
  const [systemData, setSystemData] = useState({ cmsItems: [], settings: [], auditLogs: [], roles: [] })
  const [actionMsg, setActionMsg] = useState('')
  const [actionErr, setActionErr] = useState('')

  // Form states for announcements, CMS, and settings
  const [annTitleEn, setAnnTitleEn] = useState('')
  const [annBodyEn, setAnnBodyEn] = useState('')
  const [cmsTitleEn, setCmsTitleEn] = useState('')
  const [cmsSubtitleEn, setCmsSubtitleEn] = useState('')
  const [cmsImageUrl, setCmsImageUrl] = useState('')
  const [ticketNotes, setTicketNotes] = useState({})
  const [settingKeyInput, setSettingKeyInput] = useState('')
  const [settingValInput, setSettingValInput] = useState('')

  const fetchCurrentModuleData = useCallback(async () => {
    if (moduleKey === 'analytics' || moduleKey === 'verifications' || moduleKey === 'districts') {
      return { kind: 'analytics', data: await fetchAdminPlatformAnalytics() }
    }
    if (
      moduleKey === 'customers' ||
      moduleKey === 'customers_activity' ||
      moduleKey === 'reviews'
    ) {
      return { kind: 'customers', data: (await fetchAdminCustomersDirectory()).customers || [] }
    }
    if (moduleKey === 'delivery') {
      return { kind: 'delivery', data: (await fetchAdminDeliveryMonitoring()).shipments || [] }
    }
    if (
      moduleKey === 'notifications' ||
      moduleKey === 'support' ||
      moduleKey === 'announcements'
    ) {
      return { kind: 'ops', data: await fetchAdminOperationsFeeds() }
    }
    return { kind: 'system', data: await fetchAdminCmsAndSystem() }
  }, [moduleKey])

  const loadModuleData = useCallback(async () => {
    setLoading(true)
    setActionErr('')
    try {
      const result = await fetchCurrentModuleData()
      if (result.kind === 'analytics') setAnalytics(result.data)
      else if (result.kind === 'customers') setCustomers(result.data)
      else if (result.kind === 'delivery') setShipments(result.data)
      else if (result.kind === 'ops') setOpsFeeds(result.data)
      else setSystemData(result.data)
    } finally {
      setLoading(false)
    }
  }, [fetchCurrentModuleData])

  useEffect(() => {
    let active = true
    fetchCurrentModuleData()
      .then((result) => {
        if (!active) return
        if (result.kind === 'analytics') setAnalytics(result.data)
        else if (result.kind === 'customers') setCustomers(result.data)
        else if (result.kind === 'delivery') setShipments(result.data)
        else if (result.kind === 'ops') setOpsFeeds(result.data)
        else setSystemData(result.data)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [fetchCurrentModuleData])

  const handlePublishAnnouncement = async (e) => {
    e.preventDefault()
    if (!annTitleEn.trim() || !annBodyEn.trim()) return
    setActionErr('')
    setActionMsg('')
    const res = await publishAdminAnnouncement({
      titleEn: annTitleEn.trim(),
      bodyEn: annBodyEn.trim(),
    })
    if (!res.ok) {
      setActionErr(res.error || 'Could not publish announcement.')
      return
    }
    setAnnTitleEn('')
    setAnnBodyEn('')
    setActionMsg('Announcement published and recorded in admin_audit_logs.')
    await loadModuleData()
  }

  const handleTicketUpdate = async (ticketId, nextStatus) => {
    setActionErr('')
    setActionMsg('')
    const res = await updateAdminSupportTicket({
      ticketId,
      status: nextStatus,
      adminNote: ticketNotes[ticketId] || '',
    })
    if (!res.ok) {
      setActionErr(res.error || 'Could not update ticket.')
      return
    }
    setActionMsg(`Ticket updated to ${nextStatus} and logged in admin_audit_logs.`)
    await loadModuleData()
  }

  const handleSaveCmsItem = async (e) => {
    e.preventDefault()
    if (!cmsTitleEn.trim()) return
    const sectionType =
      moduleKey === 'content_banners'
        ? 'banner'
        : moduleKey === 'content_stories'
          ? 'story'
          : moduleKey === 'content_languages'
            ? 'language'
            : 'homepage'
    setActionErr('')
    setActionMsg('')
    const res = await createAdminCmsItem({
      sectionType,
      titleEn: cmsTitleEn.trim(),
      subtitleEn: cmsSubtitleEn.trim(),
      imageUrl: cmsImageUrl.trim(),
    })
    if (!res.ok) {
      setActionErr(res.error || 'Could not save CMS entry.')
      return
    }
    setCmsTitleEn('')
    setCmsSubtitleEn('')
    setCmsImageUrl('')
    setActionMsg('CMS entry saved to platform_cms_items and audited.')
    await loadModuleData()
  }

  const handleSaveSetting = async (e) => {
    e.preventDefault()
    if (!settingKeyInput.trim()) return
    setActionErr('')
    setActionMsg('')
    let parsedJson
    try {
      parsedJson = JSON.parse(settingValInput || '{}')
    } catch {
      parsedJson = { value: settingValInput }
    }
    const res = await saveAdminPlatformSetting({
      settingKey: settingKeyInput.trim(),
      settingValue: parsedJson,
    })
    if (!res.ok) {
      setActionErr(res.error || 'Could not update platform setting.')
      return
    }
    setActionMsg(`Setting "${settingKeyInput.trim()}" updated and audited.`)
    await loadModuleData()
  }

  return (
    <div className="space-y-gutter-lg" data-admin-ops-module={moduleKey}>
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-gutter-md border-b border-outline-variant">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-primary-container text-primary flex items-center justify-center shrink-0">
            <HeaderIcon className="w-5 h-5" aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-headline font-bold text-2xl sm:text-3xl text-on-surface">
              {isOr ? meta.titleOr : meta.title}
            </h1>
            <p className="text-xs text-on-surface-variant">
              {isOr
                ? 'ସର୍ଭର-ଯାଞ୍ଚିତ Supabase ତଥ୍ୟ ଏବଂ ଅଡିଟ୍ ସୁରକ୍ଷା ସହିତ'
                : 'Connected to live Supabase records with server-verified Super Admin authorization'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={loadModuleData}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-outline-variant bg-surface text-xs font-semibold hover:bg-surface-container-low cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>{isOr ? 'ରିଫ୍ରେସ୍' : 'Refresh'}</span>
        </button>
      </div>

      {actionMsg ? (
        <div className="rounded-xl border border-primary/40 bg-primary-container px-4 py-3 text-xs sm:text-sm text-on-primary-container flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
          <span>{actionMsg}</span>
        </div>
      ) : null}

      {actionErr ? (
        <div role="alert" className="rounded-xl border border-error/40 bg-secondary-container px-4 py-3 text-xs sm:text-sm text-error">
          {actionErr}
        </div>
      ) : null}

      {loading ? (
        <div className="rounded-2xl border border-outline-variant bg-surface p-8 text-center text-sm text-on-surface-variant">
          Loading live Supabase records...
        </div>
      ) : null}

      {/* 1. ANALYTICS / VERIFICATIONS / DISTRICTS */}
      {!loading &&
      (moduleKey === 'analytics' || moduleKey === 'verifications' || moduleKey === 'districts') ? (
        <div className="space-y-gutter-lg">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-gutter-md">
            <div className="rounded-xl border border-outline-variant bg-surface p-4">
              <p className="text-xs text-on-surface-variant">Registered Profiles</p>
              <p className="font-display font-bold text-2xl text-primary tabular-nums mt-1">
                {analytics?.metrics?.totalCustomers ?? 0}
              </p>
            </div>
            <div className="rounded-xl border border-outline-variant bg-surface p-4">
              <p className="text-xs text-on-surface-variant">Total / Approved SHGs</p>
              <p className="font-display font-bold text-2xl text-on-surface tabular-nums mt-1">
                {analytics?.metrics?.totalShgs ?? 0} / {analytics?.metrics?.approvedShgs ?? 0}
              </p>
            </div>
            <div className="rounded-xl border border-outline-variant bg-surface p-4">
              <p className="text-xs text-on-surface-variant">Pending Applications</p>
              <p className="font-display font-bold text-2xl text-secondary tabular-nums mt-1">
                {analytics?.metrics?.pendingApplications ?? 0}
              </p>
            </div>
            <div className="rounded-xl border border-outline-variant bg-surface p-4">
              <p className="text-xs text-on-surface-variant">Delivered Revenue (INR)</p>
              <p className="font-display font-bold text-2xl text-primary tabular-nums mt-1">
                ₹{(analytics?.metrics?.deliveredRevenue ?? 0).toLocaleString('en-IN')}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-outline-variant bg-surface p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-title font-semibold text-lg text-on-surface">
                {moduleKey === 'verifications'
                  ? 'Pending SHG Applications Queue'
                  : 'Odisha District SHG Distribution (Live DB)'}
              </h2>
              <div className="flex gap-2">
                <Link
                  to="/admin/applications"
                  className="px-3 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-semibold"
                >
                  Open Verification Queue
                </Link>
                <Link
                  to="/admin/shgs"
                  className="px-3 py-1.5 rounded-lg border border-outline-variant text-xs font-semibold"
                >
                  All SHGs
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {(analytics?.districtBreakdown || []).map((d) => (
                <div
                  key={d.district}
                  className="rounded-xl border border-outline-variant bg-surface-container-low p-3 text-xs space-y-1"
                >
                  <p className="font-semibold text-on-surface">{d.district}</p>
                  <p className="text-on-surface-variant tabular-nums">
                    Total: <strong>{d.total}</strong> • Approved: <strong>{d.approved}</strong>
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {/* 2. CUSTOMERS / ACTIVITY / REVIEWS */}
      {!loading &&
      (moduleKey === 'customers' ||
        moduleKey === 'customers_activity' ||
        moduleKey === 'reviews') ? (
        <div className="rounded-2xl border border-outline-variant bg-surface overflow-hidden">
          <div className="px-5 py-3.5 border-b border-outline-variant flex items-center justify-between text-xs text-on-surface-variant bg-surface-container-low">
            <span>
              Privacy-masked customer directory ({customers.length} records in `profiles`)
            </span>
          </div>
          {customers.length === 0 ? (
            <p className="p-6 text-sm text-on-surface-variant text-center">
              No customer profile records in Supabase yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                <thead className="bg-surface-container-low border-b border-outline-variant text-xs uppercase text-on-surface-variant">
                  <tr>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Masked Contact</th>
                    <th className="py-3 px-4">Roles</th>
                    <th className="py-3 px-4">Orders</th>
                    <th className="py-3 px-4">Spend (INR)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/60">
                  {customers.map((c) => (
                    <tr key={c.id} className="hover:bg-surface-container-low/60">
                      <td className="py-3 px-4 font-semibold text-on-surface">{c.fullName}</td>
                      <td className="py-3 px-4 text-xs text-on-surface-variant">
                        {c.maskedEmail} • {c.maskedMobile}
                      </td>
                      <td className="py-3 px-4 text-xs">{c.roles.join(', ')}</td>
                      <td className="py-3 px-4 tabular-nums">{c.orderCount}</td>
                      <td className="py-3 px-4 tabular-nums">
                        ₹{c.totalSpend.toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : null}

      {/* 3. DELIVERY MONITORING */}
      {!loading && moduleKey === 'delivery' ? (
        <div className="rounded-2xl border border-outline-variant bg-surface overflow-hidden">
          {shipments.length === 0 ? (
            <p className="p-6 text-sm text-on-surface-variant text-center">
              No SHG shipment records (`shg_orders`) found in Supabase yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                <thead className="bg-surface-container-low border-b border-outline-variant text-xs uppercase text-on-surface-variant">
                  <tr>
                    <th className="py-3 px-4">Order</th>
                    <th className="py-3 px-4">SHG Seller</th>
                    <th className="py-3 px-4">Destination</th>
                    <th className="py-3 px-4">Shipment Status</th>
                    <th className="py-3 px-4">Courier / Tracking</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/60">
                  {shipments.map((s) => (
                    <tr key={s.id}>
                      <td className="py-3 px-4 font-semibold">{s.orderNumber}</td>
                      <td className="py-3 px-4">{s.shgName}</td>
                      <td className="py-3 px-4">{s.destinationDistrict}</td>
                      <td className="py-3 px-4">{s.shipmentStatus}</td>
                      <td className="py-3 px-4 text-xs">
                        {s.courierPartner} • {s.trackingId}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : null}

      {/* 4. NOTIFICATIONS / SUPPORT / ANNOUNCEMENTS */}
      {!loading &&
      (moduleKey === 'notifications' ||
        moduleKey === 'support' ||
        moduleKey === 'announcements') ? (
        <div className="space-y-gutter-lg">
          {moduleKey === 'announcements' ? (
            <form
              onSubmit={handlePublishAnnouncement}
              className="rounded-2xl border border-outline-variant bg-surface p-5 space-y-3"
            >
              <h2 className="font-title font-semibold text-lg text-on-surface">
                Publish Platform Announcement
              </h2>
              <input
                type="text"
                required
                value={annTitleEn}
                onChange={(e) => setAnnTitleEn(e.target.value)}
                placeholder="Announcement title"
                className="w-full px-3.5 py-2.5 rounded-xl border border-outline-variant bg-surface-container-low text-sm"
              />
              <textarea
                rows={3}
                required
                value={annBodyEn}
                onChange={(e) => setAnnBodyEn(e.target.value)}
                placeholder="Announcement message for SHGs & marketplace..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-outline-variant bg-surface-container-low text-sm"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Publish &amp; Log Audit Event</span>
              </button>
            </form>
          ) : null}

          {moduleKey === 'support' ? (
            <div className="space-y-3">
              {opsFeeds.tickets.length === 0 ? (
                <div className="rounded-2xl border border-outline-variant bg-surface p-6 text-center text-sm text-on-surface-variant">
                  No support tickets in `support_tickets`.
                </div>
              ) : (
                opsFeeds.tickets.map((tk) => (
                  <div
                    key={tk.id}
                    className="rounded-2xl border border-outline-variant bg-surface p-4 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-xs font-semibold text-primary">
                          {tk.ticket_code} • {tk.source}
                        </span>
                        <h3 className="font-title font-semibold text-base text-on-surface">
                          {tk.subject}
                        </h3>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-surface-container-low border border-outline-variant text-xs font-semibold">
                        {tk.status}
                      </span>
                    </div>
                    <p className="text-xs text-on-surface-variant whitespace-pre-line">
                      {tk.description}
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <input
                        type="text"
                        value={ticketNotes[tk.id] || ''}
                        onChange={(e) =>
                          setTicketNotes((prev) => ({ ...prev, [tk.id]: e.target.value }))
                        }
                        placeholder="Optional admin reply note..."
                        className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg border border-outline-variant bg-surface-container-low text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => handleTicketUpdate(tk.id, 'in_progress')}
                        className="px-3 py-1.5 rounded-lg border border-outline-variant text-xs font-semibold cursor-pointer"
                      >
                        Mark In Progress
                      </button>
                      <button
                        type="button"
                        onClick={() => handleTicketUpdate(tk.id, 'resolved')}
                        className="px-3 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-semibold cursor-pointer"
                      >
                        Resolve
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          ) : null}

          {moduleKey === 'announcements' ? (
            <div className="space-y-2">
              {opsFeeds.announcements.map((a) => (
                <div
                  key={a.id}
                  className="rounded-xl border border-outline-variant bg-surface p-4 space-y-1"
                >
                  <p className="font-semibold text-sm text-on-surface">{a.title_en}</p>
                  <p className="text-xs text-on-surface-variant">{a.body_en}</p>
                </div>
              ))}
            </div>
          ) : null}

          {moduleKey === 'notifications' ? (
            <div className="space-y-2">
              {opsFeeds.notifications.length === 0 ? (
                <div className="rounded-2xl border border-outline-variant bg-surface p-6 text-center text-sm text-on-surface-variant">
                  No platform notifications in `notifications`.
                </div>
              ) : (
                opsFeeds.notifications.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-xl border border-outline-variant bg-surface p-4 space-y-1"
                  >
                    <p className="font-semibold text-sm text-on-surface">{n.title_en}</p>
                    <p className="text-xs text-on-surface-variant">{n.body_en}</p>
                  </div>
                ))
              )}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* 5. CONTENT CMS & SYSTEM (ROLES / AUDIT LOGS / SETTINGS) */}
      {!loading &&
      (moduleKey.startsWith('content_') || moduleKey.startsWith('system_')) ? (
        <div className="space-y-gutter-lg">
          {moduleKey.startsWith('content_') ? (
            <>
              <form
                onSubmit={handleSaveCmsItem}
                className="rounded-2xl border border-outline-variant bg-surface p-5 space-y-3"
              >
                <h2 className="font-title font-semibold text-lg text-on-surface">
                  Add CMS Entry (`platform_cms_items`)
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={cmsTitleEn}
                    onChange={(e) => setCmsTitleEn(e.target.value)}
                    placeholder="Title (English)"
                    className="px-3 py-2 rounded-xl border border-outline-variant bg-surface-container-low text-sm"
                  />
                  <input
                    type="text"
                    value={cmsSubtitleEn}
                    onChange={(e) => setCmsSubtitleEn(e.target.value)}
                    placeholder="Subtitle / Description"
                    className="px-3 py-2 rounded-xl border border-outline-variant bg-surface-container-low text-sm"
                  />
                </div>
                <input
                  type="text"
                  value={cmsImageUrl}
                  onChange={(e) => setCmsImageUrl(e.target.value)}
                  placeholder="Optional image URL (/images/...)"
                  className="w-full px-3 py-2 rounded-xl border border-outline-variant bg-surface-container-low text-sm"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold cursor-pointer"
                >
                  Save &amp; Log Audit Event
                </button>
              </form>

              <div className="space-y-2">
                {systemData.cmsItems.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-outline-variant bg-surface p-4 flex items-center justify-between gap-3 text-xs sm:text-sm"
                  >
                    <div>
                      <span className="text-[11px] font-semibold uppercase text-primary">
                        {item.section_type}
                      </span>
                      <p className="font-semibold text-on-surface">{item.title_en}</p>
                      <p className="text-xs text-on-surface-variant">{item.subtitle_en}</p>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : null}

          {moduleKey === 'system_audit' ? (
            <div className="rounded-2xl border border-outline-variant bg-surface overflow-hidden">
              {systemData.auditLogs.length === 0 ? (
                <p className="p-6 text-sm text-on-surface-variant text-center">
                  No immutable audit events recorded in `admin_audit_logs` yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-surface-container-low border-b border-outline-variant uppercase text-on-surface-variant">
                      <tr>
                        <th className="py-3 px-4">Timestamp</th>
                        <th className="py-3 px-4">Actor</th>
                        <th className="py-3 px-4">Action</th>
                        <th className="py-3 px-4">Target</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant/60">
                      {systemData.auditLogs.map((log) => (
                        <tr key={log.id}>
                          <td className="py-3 px-4 tabular-nums">
                            {new Date(log.created_at).toLocaleString()}
                          </td>
                          <td className="py-3 px-4 font-semibold">{log.actor_username || log.actor_user_id}</td>
                          <td className="py-3 px-4 text-primary font-semibold">{log.action}</td>
                          <td className="py-3 px-4">
                            {log.target_type}:{log.target_id}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : null}

          {moduleKey === 'system_roles' ? (
            <div className="rounded-2xl border border-outline-variant bg-surface p-5 space-y-3">
              <p className="text-xs text-on-surface-variant">
                Role assignments are protected by PostgreSQL trigger `trg_protect_super_admin_roles` — `super_admin` privileges cannot be modified from frontend clients.
              </p>
              <div className="space-y-2">
                {systemData.roles.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-xl border border-outline-variant bg-surface-container-low px-4 py-2.5 flex items-center justify-between text-xs"
                  >
                    <span className="font-mono">{r.user_id}</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary-container font-semibold">
                      {r.role}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {moduleKey === 'system_settings' ? (
            <div className="space-y-4">
              <form
                onSubmit={handleSaveSetting}
                className="rounded-2xl border border-outline-variant bg-surface p-5 space-y-3"
              >
                <h2 className="font-title font-semibold text-lg text-on-surface">
                  Update Platform Setting (`platform_settings`)
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={settingKeyInput}
                    onChange={(e) => setSettingKeyInput(e.target.value)}
                    placeholder="Setting key (e.g. free_shipping_threshold_inr)"
                    className="px-3 py-2 rounded-xl border border-outline-variant bg-surface-container-low text-sm"
                  />
                  <input
                    type="text"
                    required
                    value={settingValInput}
                    onChange={(e) => setSettingValInput(e.target.value)}
                    placeholder='JSON value (e.g. {"amount": 1500})'
                    className="px-3 py-2 rounded-xl border border-outline-variant bg-surface-container-low text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold cursor-pointer"
                >
                  Save Setting
                </button>
              </form>

              <div className="space-y-2">
                {systemData.settings.map((st) => (
                  <div
                    key={st.setting_key}
                    className="rounded-xl border border-outline-variant bg-surface p-4 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-on-surface">{st.setting_key}</p>
                      <p className="text-on-surface-variant">{st.description}</p>
                    </div>
                    <code className="px-2.5 py-1 rounded bg-surface-container-low border border-outline-variant">
                      {JSON.stringify(st.setting_value)}
                    </code>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
