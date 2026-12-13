import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { summarizeApplications } from './adminApplicationsService'
import { deriveStockStatus, PRODUCT_DATA_SOURCE } from './adminProductsService'
import { SHG_DATA_SOURCE } from './adminShgsService'
import { APPLICATION_DATA_SOURCE } from './adminApplicationsService'
import { ORDER_DATA_SOURCE } from './adminOrdersService'
import { resolveCanonicalProductImages } from '../utils/productImageUtils'
import { createSignedPrivateFileUrl } from './storageService'

export async function fetchLiveAdminApplications() {
  if (!isSupabaseConfigured || !supabase) return null
  const { data, error } = await supabase
    .from('shg_applications')
    .select('*')
    .order('submitted_at', { ascending: false })

  if (error || !Array.isArray(data)) return null

  const applications = data.map((row) => ({
    id: row.id,
    applicationId: row.application_code || row.id,
    shgName: row.shg_name,
    shgNameOr: row.shg_name_or || '',
    registrationNumber: row.registration_number || '',
    establishedYear: row.established_year,
    memberCount: row.member_count,
    shgCategory: row.shg_category || '',
    contactName: row.contact_name,
    mobile: row.mobile,
    email: row.email || '',
    district: row.district,
    block: row.block,
    gramPanchayat: row.gram_panchayat || '',
    villageTown: row.village_town,
    fullAddress: row.full_address,
    pinCode: row.pin_code,
    mainCategory: row.main_category || '',
    productsToSell: row.products_to_sell || '',
    shortDescription: row.short_description || '',
    businessExperience: row.business_experience || '',
    status: row.status,
    submittedAt: row.submitted_at,
    reviewedAt: row.reviewed_at,
    decisionReason: row.decision_reason || '',
    internalNotes: row.internal_notes || '',
    documents: [
      row.photo_doc_path
        ? {
            id: 'photo',
            label: 'SHG Photo',
            fileName: row.photo_doc_name || 'photo',
            storagePath: row.photo_doc_path,
          }
        : null,
      row.certificate_doc_path
        ? {
            id: 'certificate',
            label: 'Registration Certificate',
            fileName: row.certificate_doc_name || 'certificate',
            storagePath: row.certificate_doc_path,
          }
        : null,
    ].filter(Boolean),
  }))

  return {
    dataSource: APPLICATION_DATA_SOURCE.LIVE_BACKEND,
    backendConnected: true,
    status: 'ok',
    canMutate: true,
    applications,
    summary: summarizeApplications(applications),
  }
}

export async function fetchLiveAdminShgsDirectory() {
  if (!isSupabaseConfigured || !supabase) return null
  const { data, error } = await supabase
    .from('shgs')
    .select('*, shg_applications (application_code)')
    .order('created_at', { ascending: false })

  if (error || !Array.isArray(data)) return null

  const shgs = data.map((row) => ({
    id: row.id,
    shgId: row.shg_code || row.id,
    applicationId: row.shg_applications?.application_code || row.application_id || row.shg_code,
    shgName: row.name_en,
    shgNameOr: row.name_or || '',
    shgCategory: row.entity_type || row.shg_category || '',
    registrySerialNo: row.registry_serial_no ?? null,
    registrySection: row.registry_section || '',
    registrySourcePage: row.registry_source_page ?? null,
    district: row.district,
    block: row.block || '',
    villageTown: row.village_town || '',
    fullAddress: row.full_address || '',
    pinCode: row.pin_code || '',
    contactName: row.contact_name || '—',
    mobile: row.business_mobile || '—',
    email: row.business_email || '—',
    memberCount: row.member_count || null,
    establishedYear: row.established_year || null,
    productCount: null,
    totalOrders: null,
    verificationStatus: row.verification_status,
    accountStatus: row.account_status,
    registeredAt: row.created_at,
    verifiedAt: row.verified_at,
    profileImage: row.profile_image_path || '',
  }))

  return {
    dataSource: SHG_DATA_SOURCE.LIVE_BACKEND,
    backendConnected: true,
    status: 'ok',
    canMutateAccount: true,
    shgs,
    summary: {
      total: shgs.length,
      approved: shgs.filter((s) => s.verificationStatus === 'approved').length,
      pending: shgs.filter((s) => s.verificationStatus === 'pending').length,
      rejected: shgs.filter((s) => s.verificationStatus === 'rejected').length,
      suspended: shgs.filter((s) => s.accountStatus === 'suspended').length,
      active: shgs.filter((s) => s.accountStatus === 'active').length,
    },
  }
}

export async function fetchLiveAdminProductsDirectory() {
  if (!isSupabaseConfigured || !supabase) return null
  const { data, error } = await supabase
    .from('products')
    .select(
      `
      *,
      categories (slug, name_en, name_or),
      shgs (shg_code, name_en, district),
      product_images (storage_path, is_primary, display_order)
    `
    )
    .order('created_at', { ascending: false })

  if (error || !Array.isArray(data)) return null

  const products = data.map((row) => {
    const stockQuantity = Number(row.stock_quantity ?? 0)
    const publishingStatus = row.is_published ? 'published' : 'draft'
    const { image, gallery } = resolveCanonicalProductImages({
      primaryImagePath: row.primary_image_path,
      productImages: row.product_images,
      productName: row.name_en,
    })

    return {
      id: row.id,
      productId: row.product_code || row.id,
      sku: row.sku || row.product_code,
      slug: row.slug,
      nameEn: row.name_en,
      nameOr: row.name_or || '',
      category: row.categories?.slug || 'other',
      shgId: row.shgs?.shg_code || row.shg_id,
      shgName: row.shgs?.name_en || '—',
      district: row.district || row.shgs?.district || 'Odisha',
      price: Number(row.price) || 0,
      stockQuantity,
      stockStatus: deriveStockStatus(stockQuantity),
      publishingStatus,
      moderationStatus: row.moderation_status || 'approved',
      image,
      gallery,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }
  })

  return {
    dataSource: PRODUCT_DATA_SOURCE.LIVE_BACKEND,
    backendConnected: true,
    status: 'ok',
    canModerate: true,
    products,
    summary: {
      total: products.length,
      published: products.filter((p) => p.publishingStatus === 'published').length,
      unpublished: products.filter((p) => p.publishingStatus !== 'published').length,
      pendingReview: products.filter((p) => p.moderationStatus === 'pending_review').length,
      outOfStock: products.filter((p) => p.stockStatus === 'out_of_stock').length,
      flagged: products.filter((p) => p.moderationStatus === 'flagged').length,
    },
  }
}

export async function fetchLiveAdminOrdersDirectory() {
  if (!isSupabaseConfigured || !supabase) return null
  const { data, error } = await supabase
    .from('orders')
    .select(
      `
      *,
      shg_orders (*, shgs (shg_code, name_en, district), order_items (*)),
      payments (status, is_simulated, amount, payment_method)
    `
    )
    .order('placed_at', { ascending: false })

  if (error || !Array.isArray(data)) return null

  const orders = data.map((row) => {
    const shgOrders = Array.isArray(row.shg_orders) ? row.shg_orders : []
    const payment = Array.isArray(row.payments) ? row.payments[0] : null
    const allItems = shgOrders.flatMap((so) =>
      Array.isArray(so.order_items) ? so.order_items : []
    )
    const shgAllocations = shgOrders.map((so) => ({
      shgOrderId: so.id,
      shgId: so.shgs?.shg_code || so.shg_id,
      shgName: so.shgs?.name_en || '—',
      district: so.shgs?.district || row.shipping_district,
      amount: Number(so.items_subtotal) || 0,
      status: so.status,
      shipmentStatus: so.shipment_status,
    }))

    return {
      id: row.id,
      orderId: row.order_number,
      orderDate: row.placed_at,
      customerName: row.customer_name,
      customerEmail: row.customer_email || '',
      district: row.shipping_district,
      paymentMethod: row.payment_method,
      paymentStatus: payment?.status || 'pending',
      orderStatus: row.overall_status,
      deliveryStatus: shgOrders[0]?.shipment_status || 'new_order',
      trackingId: shgOrders[0]?.tracking_id || '',
      productSummary: allItems
        .map((it) => `${it.product_name_en} × ${it.quantity}`)
        .join(', '),
      shgNames: shgAllocations.map((a) => a.shgName),
      shgAllocations,
      financials: {
        totalAmount: Number(row.total_payable) || 0,
        actualPaymentCollected: payment?.status === 'captured' ? Number(payment.amount) || 0 : 0,
        shgSettlementAmount: 0,
      },
      isSimulatedPayment: Boolean(payment?.is_simulated ?? true),
    }
  })

  return {
    dataSource: ORDER_DATA_SOURCE.LIVE_BACKEND,
    backendConnected: true,
    status: 'ok',
    canGovern: true,
    orders,
    summary: {
      totalOrders: orders.length,
      newOrders: orders.filter((o) => o.orderStatus === 'new').length,
      processingOrders: orders.filter((o) => o.orderStatus === 'processing').length,
      shippedOrders: orders.filter((o) => o.orderStatus === 'shipped').length,
      deliveredOrders: orders.filter((o) => o.orderStatus === 'delivered').length,
      cancelledOrders: orders.filter((o) => o.orderStatus === 'cancelled').length,
      actualPaidSettlements: 0,
      pendingSettlements: null,
    },
  }
}

export async function getSignedApplicationDocumentUrl(storagePath) {
  return createSignedPrivateFileUrl(STORAGE_BUCKETS.SHG_PRIVATE_DOCS, storagePath, 300)
}
