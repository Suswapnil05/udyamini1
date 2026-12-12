import {
  BUSINESS_EXPERIENCE_OPTIONS,
  MAIN_PRODUCT_CATEGORIES,
  ONBOARDING_SUBMISSIONS_STORAGE_KEY,
  SHG_TYPE_OPTIONS,
} from '../data/sellerOnboardingData'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { createSignedPrivateFileUrl, STORAGE_BUCKETS } from './storageService'

export const APPLICATION_DATA_SOURCE = {
  LIVE_BACKEND: 'live_backend',
  LOCAL_PROTOTYPE: 'local_prototype',
  ILLUSTRATIVE_DEMO: 'illustrative_demo',
}

export const APPLICATION_STATUS = {
  PENDING: 'pending',
  UNDER_REVIEW: 'under_review',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  CORRECTION_REQUESTED: 'correction_requested',
}

function getOptionLabel(list, value, language) {
  if (!value) return ''
  const found = list.find((item) => item.value === value)
  if (!found) return value
  return language === 'or' && found.labelOr ? found.labelOr : found.label
}

function formatFileSizeLabel(bytes) {
  const num = Number(bytes)
  if (!Number.isFinite(num) || num <= 0) return ''
  if (num < 1024) return `${num} B`
  if (num < 1024 * 1024) return `${Math.round(num / 1024)} KB`
  return `${(num / (1024 * 1024)).toFixed(2)} MB`
}

function normalizeDocumentMeta(doc, kind, storageKind) {
  if (!doc || typeof doc !== 'object' || !doc.name) return null
  const rawUrl = typeof doc.previewUrl === 'string' ? doc.previewUrl : ''
  const isBlobUrl = rawUrl.startsWith('blob:')
  const isSafeInlineImage =
    rawUrl.startsWith('data:image/') || rawUrl.startsWith('/images/')

  let availability = 'metadata_only'
  if (storageKind === 'demo') {
    availability = doc.simulatedExpiredBlob
      ? 'expired_blob'
      : isSafeInlineImage
        ? 'demo_preview'
        : 'demo_metadata'
  } else if (isBlobUrl) {
    availability = 'expired_blob'
  } else if (isSafeInlineImage) {
    availability = 'local_preview'
  }

  return {
    kind,
    name: String(doc.name),
    type: String(doc.type || 'application/octet-stream'),
    sizeBytes: Number(doc.size) || 0,
    sizeLabel: formatFileSizeLabel(doc.size),
    previewSrc: availability === 'demo_preview' || availability === 'local_preview' ? rawUrl : '',
    availability,
    isLocalPrototypePreview: Boolean(doc.isLocalPrototypePreview),
  }
}

/**
 * Curated illustrative SHG onboarding applications across Odisha districts for Phase 2 UI
 * previews. Strictly stamped `isDemoData: true` and completely isolated from seller stores.
 */
function buildIllustrativeDemoApplications(referenceMs = Date.now()) {
  const daysAgo = (d) => new Date(referenceMs - d * 86400000).toISOString()

  const rawList = [
    {
      applicationId: 'UDY-DEMO-2026-101',
      shgName: 'Maa Mangala Women Self-Help Group',
      registrationNumber: 'OD-PRI-SHG-2020-418',
      establishedYear: 2020,
      memberCount: 14,
      shgCategory: 'women-shg',
      contactName: 'Pratima Devi',
      mobile: '9437012345',
      email: 'maamangala.demo@example.in',
      district: 'Puri',
      block: 'Pipili',
      gramPanchayat: 'Danagohiri GP',
      villageTown: 'Pipili',
      fullAddress: 'Near Community Kitchen Hall, Ward 4, Pipili Main Road',
      pinCode: '752104',
      mainCategory: 'pitha',
      productsToSell: 'Sesame Arisa Pitha, Manda Pitha, Homemade Mango Kasundi',
      shortDescription:
        'A 14-member women collective preparing hygienic homemade Odia pithas and traditional sun-cured pickles.',
      businessExperience: '3-5',
      submittedAt: daysAgo(1),
      status: APPLICATION_STATUS.PENDING,
      photoDocument: {
        name: 'maa-mangala-kitchen-group.jpg',
        size: 482000,
        type: 'image/jpeg',
        previewUrl: '/images/shg-pratima-devi.jpg',
      },
      certificateDocument: {
        name: 'pipili-shg-registration-demo.pdf',
        size: 1240000,
        type: 'application/pdf',
      },
      statusHistory: [
        { id: 'h-101-1', status: APPLICATION_STATUS.PENDING, timestamp: daysAgo(1), noteKey: 'adma_hist_submitted_demo', isDemoData: true },
      ],
    },
    {
      applicationId: 'UDY-DEMO-2026-102',
      shgName: 'Subhadra Ikat Handloom Collective',
      registrationNumber: 'OD-SBP-WEV-2018-112',
      establishedYear: 2018,
      memberCount: 22,
      shgCategory: 'handloom-collective',
      contactName: 'Mamata Majhi',
      mobile: '9437099881',
      email: 'subhadra.ikat@example.in',
      district: 'Sambalpur',
      block: 'Rengali',
      gramPanchayat: 'Lapanga GP',
      villageTown: 'Barpali Artisan Cluster',
      fullAddress: 'Weavers Colony Lane 2, Behind Cooperative Loom Centre',
      pinCode: '768212',
      mainCategory: 'handloom',
      productsToSell: 'Sambalpuri Cotton Sarees, Pasapalli Stoles, Natural Dye Dupattas',
      shortDescription:
        'Master tie-and-dye weavers crafting authentic handwoven Sambalpuri cotton sarees and cotton stoles.',
      businessExperience: '5+',
      submittedAt: daysAgo(3),
      status: APPLICATION_STATUS.APPROVED,
      photoDocument: {
        name: 'subhadra-looms-group.jpg',
        size: 510000,
        type: 'image/jpeg',
        previewUrl: '/images/sambalpuri-saree.jpg',
      },
      certificateDocument: {
        name: 'handloom-cluster-cert.pdf',
        size: 980000,
        type: 'application/pdf',
      },
      statusHistory: [
        { id: 'h-102-1', status: APPLICATION_STATUS.PENDING, timestamp: daysAgo(9), noteKey: 'adma_hist_submitted_demo', isDemoData: true },
        { id: 'h-102-2', status: APPLICATION_STATUS.APPROVED, timestamp: daysAgo(3), noteKey: 'adma_hist_approved_demo', isDemoData: true },
      ],
    },
    {
      applicationId: 'UDY-DEMO-2026-103',
      shgName: 'Chilika Coastal Pickle Makers',
      registrationNumber: 'OD-KHD-SHG-2021-089',
      establishedYear: 2021,
      memberCount: 11,
      shgCategory: 'producer-group',
      contactName: 'Basanti Swain',
      mobile: '9861045678',
      email: '',
      district: 'Khordha',
      block: 'Balugaon',
      gramPanchayat: 'Banpur GP',
      villageTown: 'Balugaon',
      fullAddress: 'Station Bazar Road, Near Panchayat Kendra, Balugaon',
      pinCode: '752030',
      mainCategory: 'pickles',
      productsToSell: 'Ambula Khatta, Raw Mango Pickle, Mustard Bamboo Shoot Achar',
      shortDescription:
        'Coastal women SHG producing sun-dried Ambula, tangy mango pickles, and mustard-oil bamboo shoot jars.',
      businessExperience: '1-3',
      submittedAt: daysAgo(5),
      status: APPLICATION_STATUS.UNDER_REVIEW,
      photoDocument: {
        name: 'chilika-jars-preview.jpg',
        size: 315000,
        type: 'image/jpeg',
        simulatedExpiredBlob: true,
      },
      certificateDocument: {
        name: 'fssai-local-draft.pdf',
        size: 740000,
        type: 'application/pdf',
      },
      statusHistory: [
        { id: 'h-103-1', status: APPLICATION_STATUS.PENDING, timestamp: daysAgo(7), noteKey: 'adma_hist_submitted_demo', isDemoData: true },
        { id: 'h-103-2', status: APPLICATION_STATUS.UNDER_REVIEW, timestamp: daysAgo(5), noteKey: 'adma_hist_review_demo', isDemoData: true },
      ],
    },
    {
      applicationId: 'UDY-DEMO-2026-104',
      shgName: 'Balasore Millet Foods SHG',
      registrationNumber: '',
      establishedYear: 2022,
      memberCount: 9,
      shgCategory: 'organic-collective',
      contactName: 'Sujata Panda',
      mobile: '9437511209',
      email: 'balasoremillet@example.in',
      district: 'Balasore',
      block: 'Nilagiri',
      gramPanchayat: 'Berhampur Nilagiri GP',
      villageTown: 'Nilagiri',
      fullAddress: 'Main Panchayat Street, Near Govt High School',
      pinCode: '756040',
      mainCategory: 'organic',
      productsToSell: 'Ragi Laddu Mix, Foxtail Millet Khichdi Pack, Raw Forest Honey',
      shortDescription:
        'Women nutrition collective processing Odisha millet flours, roasted ragi snacks, and natural wild honey.',
      businessExperience: '1-3',
      submittedAt: daysAgo(6),
      status: APPLICATION_STATUS.CORRECTION_REQUESTED,
      reviewReason: 'Please upload a clearer registration document showing active group office-bearers.',
      photoDocument: {
        name: 'millet-products-group.jpg',
        size: 405000,
        type: 'image/jpeg',
        previewUrl: '/images/organic-products.jpg',
      },
      certificateDocument: {
        name: 'unreadable-scan-01.png',
        size: 290000,
        type: 'image/png',
        simulatedExpiredBlob: true,
      },
      statusHistory: [
        { id: 'h-104-1', status: APPLICATION_STATUS.PENDING, timestamp: daysAgo(10), noteKey: 'adma_hist_submitted_demo', isDemoData: true },
        { id: 'h-104-2', status: APPLICATION_STATUS.CORRECTION_REQUESTED, timestamp: daysAgo(6), noteKey: 'adma_hist_correction_demo', isDemoData: true },
      ],
    },
    {
      applicationId: 'UDY-DEMO-2026-105',
      shgName: 'Raghurajpur Pattachitra Sakhi',
      registrationNumber: 'OD-PRI-ART-2017-204',
      establishedYear: 2017,
      memberCount: 16,
      shgCategory: 'artisan-cluster',
      contactName: 'Kabita Maharana',
      mobile: '9937223344',
      email: 'sakhi.chitra@example.in',
      district: 'Puri',
      block: 'Puri Sadar',
      gramPanchayat: 'Chandanpur GP',
      villageTown: 'Raghurajpur Heritage Village',
      fullAddress: 'Heritage Crafts Street, House 18, Raghurajpur',
      pinCode: '752012',
      mainCategory: 'handicrafts',
      productsToSell: 'Palm-Leaf Pattachitra Scrolls, Painted Coconut Shells, Tussar Bookmarks',
      shortDescription:
        'Traditional women Chitrakar artisans preserving palm-leaf etchings and natural mineral-pigment Pattachitra paintings.',
      businessExperience: '5+',
      submittedAt: daysAgo(11),
      status: APPLICATION_STATUS.APPROVED,
      photoDocument: {
        name: 'pattachitra-workshop.jpg',
        size: 590000,
        type: 'image/jpeg',
        previewUrl: '/images/pattachitra-art.jpg',
      },
      certificateDocument: {
        name: 'artisan-card-bundle.pdf',
        size: 1650000,
        type: 'application/pdf',
      },
      statusHistory: [
        { id: 'h-105-1', status: APPLICATION_STATUS.APPROVED, timestamp: daysAgo(11), noteKey: 'adma_hist_approved_demo', isDemoData: true },
      ],
    },
    {
      applicationId: 'UDY-DEMO-2026-106',
      shgName: 'Kalinga Forest Honey Guild',
      registrationNumber: 'OD-KRP-SHG-2024-031',
      establishedYear: 2024,
      memberCount: 8,
      shgCategory: 'organic-collective',
      contactName: 'Damayanti Sabar',
      mobile: '9438811990',
      email: '',
      district: 'Koraput',
      block: 'Lamtaput',
      gramPanchayat: 'Machkund GP',
      villageTown: 'Lamtaput',
      fullAddress: 'Weekly Haat Road, Plot 7, Lamtaput',
      pinCode: '764081',
      mainCategory: 'organic',
      productsToSell: 'Koraput Wild Honey, Lakadong-Grade Hill Turmeric Powder, Black Rice',
      shortDescription:
        'Tribal women producers packaging sustainably harvested forest honey, hill turmeric, and heirloom rice.',
      businessExperience: 'new',
      submittedAt: daysAgo(14),
      status: APPLICATION_STATUS.REJECTED,
      reviewReason: 'Incomplete PIN verification and duplicate registration number detected in sample check.',
      photoDocument: null,
      certificateDocument: {
        name: 'lamtaput-shg-letter.pdf',
        size: 420000,
        type: 'application/pdf',
      },
      statusHistory: [
        { id: 'h-106-1', status: APPLICATION_STATUS.REJECTED, timestamp: daysAgo(14), noteKey: 'adma_hist_rejected_demo', isDemoData: true },
      ],
    },
    {
      applicationId: 'UDY-DEMO-2026-107',
      shgName: 'Cuttack Silver & Spices SHG',
      registrationNumber: 'OD-CTC-SHG-2019-512',
      establishedYear: 2019,
      memberCount: 15,
      shgCategory: 'women-shg',
      contactName: 'Lopamudra Behera',
      mobile: '9437100234',
      email: 'lopamudra.ctc@example.in',
      district: 'Cuttack',
      block: 'Salepur',
      gramPanchayat: 'Salepur NAC',
      villageTown: 'Salepur',
      fullAddress: 'College Square Lane, Ward 9, Salepur',
      pinCode: '754202',
      mainCategory: 'badi',
      productsToSell: 'Phula Badi, Urad Dal Papad, Jeera Papadam, Masala Badi',
      shortDescription:
        'Sun-cured hand-beaten Odia Phula Badi and crisp lentil papads prepared hygienically on rooftop drying racks.',
      businessExperience: '3-5',
      submittedAt: daysAgo(18),
      status: APPLICATION_STATUS.PENDING,
      photoDocument: {
        name: 'phula-badi-drying.jpg',
        size: 440000,
        type: 'image/jpeg',
        previewUrl: '/images/odia-badi.jpg',
      },
      certificateDocument: null,
      statusHistory: [],
    },
    {
      applicationId: 'UDY-DEMO-2026-108',
      shgName: 'Ganjam Chhena & Sweets Collective',
      registrationNumber: 'OD-GNJ-PG-2020-332',
      establishedYear: 2020,
      memberCount: 12,
      shgCategory: 'producer-group',
      contactName: 'Annapurna Sahu',
      mobile: '9861198765',
      email: 'ganjam.sweets@example.in',
      district: 'Ganjam',
      block: 'Chhatrapur',
      gramPanchayat: 'Chhatrapur NAC',
      villageTown: 'Chhatrapur',
      fullAddress: 'Old Bus Stand Road, Near Maa Kalua Temple, Chhatrapur',
      pinCode: '761020',
      mainCategory: 'sweets',
      productsToSell: 'Nayagarh Style Chhena Poda, Khaja, Til Ladoo',
      shortDescription:
        'Women kitchen group crafting slow-baked caramelized Chhena Poda and festive Odia sweets.',
      businessExperience: '3-5',
      submittedAt: daysAgo(22),
      status: APPLICATION_STATUS.APPROVED,
      photoDocument: {
        name: 'chhena-poda-batch.jpg',
        size: 380000,
        type: 'image/jpeg',
        previewUrl: '/images/chhena-poda.jpg',
      },
      certificateDocument: {
        name: 'ganjam-mission-shakti-id.pdf',
        size: 890000,
        type: 'application/pdf',
      },
      statusHistory: [],
    },
    {
      applicationId: 'UDY-DEMO-2026-109',
      shgName: 'Nayagarh Bamboo Craft Women',
      registrationNumber: 'OD-NYG-ART-2021-147',
      establishedYear: 2021,
      memberCount: 10,
      shgCategory: 'artisan-cluster',
      contactName: 'Satyabhama Nayak',
      mobile: '9437888123',
      email: '',
      district: 'Nayagarh',
      block: 'Odagaon',
      gramPanchayat: 'Odagaon GP',
      villageTown: 'Odagaon',
      fullAddress: 'Raghunath Bazar Street, Odagaon',
      pinCode: '752081',
      mainCategory: 'handicrafts',
      productsToSell: 'Bamboo Spice Baskets, Woven Rotis Trays, Eco Storage Hampers',
      shortDescription:
        'Artisan women weaving eco-friendly cane and bamboo storage baskets for kitchen and gifting.',
      businessExperience: '1-3',
      submittedAt: daysAgo(35),
      status: APPLICATION_STATUS.CORRECTION_REQUESTED,
      reviewReason: 'Please confirm GST-exempt SHG declaration and update block pin verification.',
      photoDocument: null,
      certificateDocument: null,
      statusHistory: [],
    },
    {
      applicationId: 'UDY-DEMO-2026-110',
      shgName: 'Mayurbhanj Sabai Grass Collective',
      registrationNumber: 'OD-MYB-SHG-2019-209',
      establishedYear: 2019,
      memberCount: 19,
      shgCategory: 'artisan-cluster',
      contactName: 'Raimani Murmu',
      mobile: '9437345612',
      email: 'sabai.mayurbhanj@example.in',
      district: 'Mayurbhanj',
      block: 'Baripada',
      gramPanchayat: 'Chhancha GP',
      villageTown: 'Baripada',
      fullAddress: 'Sabai Craft Hall, Ward 11, Baripada',
      pinCode: '757001',
      mainCategory: 'handicrafts',
      productsToSell: 'Sabai Rope Bowls, Table Mats, Laundry Hampers',
      shortDescription:
        'Tribal women craftswomen braiding wild Sabai grass into durable contemporary tablewear and baskets.',
      businessExperience: '5+',
      submittedAt: daysAgo(44),
      status: APPLICATION_STATUS.PENDING,
      photoDocument: null,
      certificateDocument: {
        name: 'baripada-sabai-reg.pdf',
        size: 1120000,
        type: 'application/pdf',
      },
      statusHistory: [],
    },
  ]

  return rawList.map((item) => ({
    ...item,
    dataSource: APPLICATION_DATA_SOURCE.ILLUSTRATIVE_DEMO,
    isDemoData: true,
    isPrototypeApplication: true,
    photoDocument: normalizeDocumentMeta(item.photoDocument, 'photo', 'demo'),
    certificateDocument: normalizeDocumentMeta(item.certificateDocument, 'certificate', 'demo'),
  }))
}

/**
 * Safely reads onboarding submissions stored in THIS browser ONLY without modifying them.
 * Never presented as Odisha-wide applications.
 */
function readCurrentBrowserPrototypeSubmissions() {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(ONBOARDING_SUBMISSIONS_STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    if (!Array.isArray(parsed)) return []

    return parsed
      .filter((item) => item && item.applicationId)
      .map((item) => ({
        applicationId: String(item.applicationId),
        shgName: String(item.shgName || '—'),
        registrationNumber: String(item.registrationNumber || ''),
        establishedYear: item.establishedYear || '',
        memberCount: item.memberCount || '',
        shgCategory: String(item.shgCategory || ''),
        contactName: String(item.contactName || '—'),
        mobile: String(item.mobile || ''),
        email: String(item.email || ''),
        district: String(item.district || 'Odisha'),
        block: String(item.block || ''),
        gramPanchayat: String(item.gramPanchayat || ''),
        villageTown: String(item.villageTown || ''),
        fullAddress: String(item.fullAddress || ''),
        pinCode: String(item.pinCode || ''),
        mainCategory: String(item.mainCategory || ''),
        productsToSell: String(item.productsToSell || ''),
        shortDescription: String(item.shortDescription || ''),
        businessExperience: String(item.businessExperience || ''),
        submittedAt: item.submittedAt || '',
        // Prototype onboarding does not create real backend approvals; keep truthful initial status
        status: APPLICATION_STATUS.PENDING,
        reviewReason: '',
        dataSource: APPLICATION_DATA_SOURCE.LOCAL_PROTOTYPE,
        isDemoData: false,
        isPrototypeApplication: true,
        photoDocument: normalizeDocumentMeta(item.photoDocument, 'photo', 'local'),
        certificateDocument: normalizeDocumentMeta(item.certificateDocument, 'certificate', 'local'),
        statusHistory: [],
      }))
  } catch {
    return []
  }
}

/**
 * Fetches SHG onboarding applications strictly separated by `dataSource`.
 * Never merges localStorage submissions into centralized live platform counts.
 */
export function fetchAdminApplications({
  dataSource = APPLICATION_DATA_SOURCE.LIVE_BACKEND,
  referenceMs = Date.now(),
} = {}) {
  if (dataSource === APPLICATION_DATA_SOURCE.LOCAL_PROTOTYPE) {
    const apps = readCurrentBrowserPrototypeSubmissions()
    return {
      dataSource: APPLICATION_DATA_SOURCE.LOCAL_PROTOTYPE,
      backendConnected: isSupabaseConfigured,
      status: 'ok',
      canMutate: false,
      applications: apps,
      summary: summarizeApplications(apps),
    }
  }

  if (dataSource === APPLICATION_DATA_SOURCE.ILLUSTRATIVE_DEMO) {
    const apps = buildIllustrativeDemoApplications(referenceMs)
    return {
      dataSource: APPLICATION_DATA_SOURCE.ILLUSTRATIVE_DEMO,
      backendConnected: isSupabaseConfigured,
      status: 'ok',
      canMutate: true, // Allowed ONLY for sandboxed in-memory/stateful demo UI preview
      applications: apps,
      summary: summarizeApplications(apps),
    }
  }

  // LIVE_BACKEND: Fail closed with explicit unavailable state until Supabase is configured
  return {
    dataSource: APPLICATION_DATA_SOURCE.LIVE_BACKEND,
    backendConnected: isSupabaseConfigured,
    status: 'unavailable',
    canMutate: false,
    applications: [],
    summary: {
      total: null,
      pending: null,
      approved: null,
      rejected: null,
      correction_requested: null,
    },
  }
}

export function summarizeApplications(list) {
  return {
    total: list.length,
    pending: list.filter(
      (a) => a.status === APPLICATION_STATUS.PENDING || a.status === APPLICATION_STATUS.UNDER_REVIEW
    ).length,
    approved: list.filter((a) => a.status === APPLICATION_STATUS.APPROVED).length,
    rejected: list.filter((a) => a.status === APPLICATION_STATUS.REJECTED).length,
    correction_requested: list.filter(
      (a) => a.status === APPLICATION_STATUS.CORRECTION_REQUESTED
    ).length,
  }
}

/**
 * Resolves a single SHG application strictly by `applicationId` and explicit source hint.
 * Never fabricates records or verification history when missing.
 */
export function fetchAdminApplicationById(applicationId, sourceHint = APPLICATION_DATA_SOURCE.LIVE_BACKEND) {
  if (!applicationId) return { status: 'not_found', application: null, canMutate: false }

  if (sourceHint === APPLICATION_DATA_SOURCE.ILLUSTRATIVE_DEMO) {
    const found = buildIllustrativeDemoApplications().find(
      (a) => a.applicationId === applicationId
    )
    return found
      ? { status: 'ok', application: found, canMutate: true, dataSource: APPLICATION_DATA_SOURCE.ILLUSTRATIVE_DEMO }
      : { status: 'not_found', application: null, canMutate: false, dataSource: APPLICATION_DATA_SOURCE.ILLUSTRATIVE_DEMO }
  }

  if (sourceHint === APPLICATION_DATA_SOURCE.LOCAL_PROTOTYPE) {
    const found = readCurrentBrowserPrototypeSubmissions().find(
      (a) => a.applicationId === applicationId
    )
    return found
      ? { status: 'ok', application: found, canMutate: false, dataSource: APPLICATION_DATA_SOURCE.LOCAL_PROTOTYPE }
      : { status: 'not_found', application: null, canMutate: false, dataSource: APPLICATION_DATA_SOURCE.LOCAL_PROTOTYPE }
  }

  // Live Backend not yet connected
  return {
    status: 'unavailable',
    application: null,
    canMutate: false,
    dataSource: APPLICATION_DATA_SOURCE.LIVE_BACKEND,
  }
}

/**
 * Future Supabase server-authorized verification entrypoint.
 * Always rejects when centralized backend authorization is not configured.
 */
export async function submitServerApplicationDecision({ applicationId, action, reason, notes }) {
  if (!isSupabaseConfigured || !supabase) {
    return {
      ok: false,
      error: 'Supabase centralized backend and server authorization RPC are not configured.',
    }
  }
  const { data, error } = await supabase.rpc('review_shg_application', {
    p_application_id: applicationId,
    p_action: action,
    p_reason: reason || null,
    p_notes: notes || null,
  })
  if (error || !data) {
    return { ok: false, error: error?.message || 'Authorization check failed.' }
  }
  return { ok: true, data }
}

/**
 * Future Supabase private document signed-URL integration point.
 * Returns null cleanly when private bucket backend is not connected.
 */
export async function requestPrivateDocumentAccessUrl(storagePath) {
  if (!isSupabaseConfigured || !supabase || !storagePath) {
    return null
  }
  return createSignedPrivateFileUrl(STORAGE_BUCKETS.SHG_PRIVATE_DOCS, storagePath, 300)
}

export function resolveApplicationDisplayLabels(app, language = 'en') {
  if (!app) return {}
  return {
    shgCategoryLabel: getOptionLabel(SHG_TYPE_OPTIONS, app.shgCategory, language) || app.shgCategory || '—',
    mainCategoryLabel:
      getOptionLabel(MAIN_PRODUCT_CATEGORIES, app.mainCategory, language) || app.mainCategory || '—',
    experienceLabel:
      getOptionLabel(BUSINESS_EXPERIENCE_OPTIONS, app.businessExperience, language) || '',
  }
}
