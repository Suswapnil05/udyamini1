import { readSavedShgApplications } from './sellerDashboardData'
import {
  readSellerCommissionConfig,
  readSellerPaymentRecords,
  summarizeSellerEarnings,
} from './sellerEarningsData'
import { summarizeSellerShipments } from './sellerDeliveryData'
import { readOrdersForApplication } from './sellerOrdersData'
import { LOW_STOCK_THRESHOLD, readAllSellerProducts } from './sellerProductsData'

/**
 * Builds a strict SHG-isolated, PII-free business context snapshot from existing local stores.
 * Never mixes SHG accounts, never exposes customer phone/address/bank PII, and never treats
 * Delivered orders as Paid settlements without confirmed payment records.
 */
export function readBusinessSaathiSellerContext(applicationId) {
  if (!applicationId) {
    return {
      hasActiveApp: false,
      applicationId: '',
      shgName: '',
      shgNameOr: '',
      district: '',
      mainCategory: '',
      catalog: { total: 0, published: 0, draft: 0, lowStockItems: [], sampleNames: [] },
      orders: { total: 0, delivered: 0, processing: 0, shipped: 0, newCount: 0, hasDemoOnly: false },
      delivery: { inTransit: 0, packed: 0, exceptions: 0 },
      earnings: {
        grossSalesRevenue: 0,
        completedPayments: 0,
        pendingPayments: 0,
        paymentRecordsCount: 0,
        commissionConfigured: false,
      },
    }
  }

  const apps = readSavedShgApplications()
  const activeApp = apps.find((a) => a.applicationId === applicationId) || null

  const products = readAllSellerProducts().filter((p) => p.applicationId === applicationId)
  const published = products.filter((p) => p.status === 'published')
  const draft = products.filter((p) => p.status !== 'published')
  const lowStockItems = products
    .filter((p) => Number.isFinite(Number(p.stockQuantity)) && Number(p.stockQuantity) <= LOW_STOCK_THRESHOLD)
    .map((p) => ({
      id: p.id,
      nameEn: p.nameEn,
      nameOr: p.nameOr || '',
      stock: Number(p.stockQuantity) || 0,
      price: Number(p.price) || 0,
    }))

  const orders = readOrdersForApplication(applicationId)
  const shipmentSummary = summarizeSellerShipments(orders)
  const payments = readSellerPaymentRecords(applicationId)
  const commissionConfig = readSellerCommissionConfig(applicationId)
  const earningsSummary = summarizeSellerEarnings(orders, payments, commissionConfig)

  const newCount = orders.filter((o) => o.status === 'new').length
  const processing = orders.filter((o) => o.status === 'processing').length
  const shipped = orders.filter((o) => o.status === 'shipped').length
  const delivered = orders.filter((o) => o.status === 'delivered' || o.status === 'completed').length

  return {
    hasActiveApp: Boolean(activeApp),
    applicationId,
    shgName: activeApp?.shgName || '',
    shgNameOr: activeApp?.shgNameOr || '',
    district: activeApp?.district || '',
    mainCategory: activeApp?.mainCategory || '',
    catalog: {
      total: products.length,
      published: published.length,
      draft: draft.length,
      lowStockItems,
      sampleNames: products.slice(0, 5).map((p) => ({
        nameEn: p.nameEn,
        nameOr: p.nameOr || '',
        price: Number(p.price) || 0,
      })),
    },
    orders: {
      total: orders.length,
      delivered,
      processing,
      shipped,
      newCount,
      hasDemoOnly: orders.length > 0 && orders.every((o) => Boolean(o.isDemoData)),
    },
    delivery: {
      inTransit: shipmentSummary.inTransit,
      packed: shipmentSummary.packed,
      exceptions: shipmentSummary.exceptions,
    },
    earnings: {
      grossSalesRevenue: earningsSummary.grossSalesRevenue,
      completedPayments: earningsSummary.completedPayments,
      pendingPayments: earningsSummary.pendingPayments,
      paymentRecordsCount: payments.length,
      commissionConfigured: Boolean(commissionConfig),
    },
  }
}
