import { computeOrderItemsGross, PAYMENT_STATUS, SELLER_PAYMENTS_STORAGE_KEY } from '../data/sellerEarningsData'
import { resolveShipmentStatus, SHIPMENT_STATUS } from '../data/sellerDeliveryData'
import { ORDER_STATUS, readAllRawSellerOrders } from '../data/sellerOrdersData'
import { getCategoryFallbackImage, readAllSellerProducts } from '../data/sellerProductsData'
import { readResolvedSellerApplications } from '../data/sellerSettingsData'
import { isSupabaseConfigured, supabase } from '../lib/supabase'

export const ORDER_DATA_SOURCE = {
  LIVE_BACKEND: 'live_backend',
  LOCAL_PROTOTYPE: 'local_prototype',
  ILLUSTRATIVE_DEMO: 'illustrative_demo',
}

const CHECKOUT_DEMO_ORDERS_KEY = 'udyamini_demo_orders'

function buildIllustrativeDemoOrders(referenceMs = Date.now()) {
  const daysAgo = (d, hrs = 0) => new Date(referenceMs - d * 86400000 - hrs * 3600000).toISOString()

  return [
    {
      orderId: 'ORD-ADM-2026-901',
      orderDate: daysAgo(2, 3),
      updatedAt: daysAgo(1, 2),
      customer: {
        fullName: 'Subhashree Mohanty',
        email: 'subhashree.demo@example.in',
        mobile: '9437012345',
        addressLine: 'Plot 42, Saheed Nagar',
        landmark: 'Near Maharshi College',
        district: 'Khordha',
        state: 'Odisha',
        pinCode: '751007',
      },
      items: [
        {
          productId: 'PRD-DEMO-101',
          nameEn: 'Sambalpuri Pasapalli Cotton Saree',
          nameOr: 'ସମ୍ବଲପୁରୀ ପାଶପାଲି ସୂତା ଶାଢ଼ୀ',
          quantity: 1,
          unitPrice: 3200,
          lineTotal: 3200,
          shgId: 'SHG-OD-001',
          applicationId: 'UDY-DEMO-2026-102',
          shgName: 'Subhadra Ikat Handloom Collective',
          shgDistrict: 'Sambalpur',
          image: '/images/sambalpuri-saree.jpg',
        },
        {
          productId: 'PRD-DEMO-102',
          nameEn: 'Palm-Leaf Dasavatar Pattachitra Scroll',
          nameOr: 'ତାଳପତ୍ର ଦଶାବତାର ପଟ୍ଟଚିତ୍ର',
          quantity: 1,
          unitPrice: 1850,
          lineTotal: 1850,
          shgId: 'SHG-OD-002',
          applicationId: 'UDY-DEMO-2026-105',
          shgName: 'Raghurajpur Pattachitra Sakhi',
          shgDistrict: 'Puri',
          image: '/images/pattachitra-art.jpg',
        },
      ],
      shgAllocations: [
        {
          shgId: 'SHG-OD-001',
          applicationId: 'UDY-DEMO-2026-102',
          shgName: 'Subhadra Ikat Handloom Collective',
          district: 'Sambalpur',
          itemsSubtotal: 3200,
          shipmentStatus: SHIPMENT_STATUS.IN_TRANSIT,
          courierName: 'Odisha Craft Express (Demo)',
          trackingId: 'DEMO-TRK-901-A',
          settlementStatus: PAYMENT_STATUS.PENDING,
          settledAmount: 0,
        },
        {
          shgId: 'SHG-OD-002',
          applicationId: 'UDY-DEMO-2026-105',
          shgName: 'Raghurajpur Pattachitra Sakhi',
          district: 'Puri',
          itemsSubtotal: 1850,
          shipmentStatus: SHIPMENT_STATUS.DELIVERED,
          courierName: 'India Post Parcel (Demo)',
          trackingId: 'DEMO-TRK-901-B',
          settlementStatus: PAYMENT_STATUS.PAID,
          settledAmount: 1850,
        },
      ],
      orderStatus: ORDER_STATUS.SHIPPED,
      deliveryStatus: SHIPMENT_STATUS.IN_TRANSIT,
      paymentMethod: 'upi',
      paymentStatus: PAYMENT_STATUS.PAID,
      financials: {
        itemSubtotal: 5050,
        deliveryCharge: 80,
        discount: 0,
        couponDiscount: 150,
        tax: null,
        totalAmount: 4980,
        actualPaymentCollected: 4980,
        refundAmount: null,
        platformCommission: null,
        actualPlatformRevenue: null,
        shgSettlementAmount: 1850,
        pendingSettlementAmount: 3130,
      },
      paymentDetails: {
        transactionReference: 'DEMO-UPI-881204',
        paidAt: daysAgo(2, 3),
        refundStatus: null,
        settlementRecords: [
          { id: 'STL-DEMO-901B', shgName: 'Raghurajpur Pattachitra Sakhi', amount: 1850, status: PAYMENT_STATUS.PAID, settledAt: daysAgo(1) },
        ],
      },
      shipping: {
        courierPartner: 'Multi-SHG Split Dispatch (2 Couriers)',
        trackingId: 'DEMO-TRK-901-A',
        dispatchDate: daysAgo(1, 18),
        expectedDeliveryDate: daysAgo(-2),
        actualDeliveryDate: null,
        failureReason: '',
        returnReason: '',
        timeline: [
          { status: SHIPMENT_STATUS.NEW_ORDER, timestamp: daysAgo(2, 3), labelKey: 'admo_tl_order_placed' },
          { status: SHIPMENT_STATUS.DISPATCHED, timestamp: daysAgo(1, 18), labelKey: 'admo_tl_dispatched' },
          { status: SHIPMENT_STATUS.IN_TRANSIT, timestamp: daysAgo(1, 4), labelKey: 'admo_tl_transit' },
        ],
      },
      auditHistory: [
        { id: 'oh-901-1', type: 'payment', timestamp: daysAgo(2, 3), noteKey: 'admo_hist_upi_paid_demo', isDemoData: true },
        { id: 'oh-901-2', type: 'settlement', timestamp: daysAgo(1), noteKey: 'admo_hist_partial_settle_demo', isDemoData: true },
      ],
    },
    {
      orderId: 'ORD-ADM-2026-902',
      orderDate: daysAgo(5, 6),
      updatedAt: daysAgo(2, 1),
      customer: {
        fullName: 'Rakesh Kumar Nayak',
        email: '',
        mobile: '9861044556',
        addressLine: 'Sector 19, Rourkela Steel Township',
        landmark: 'Near Ispat Market',
        district: 'Sundargarh',
        state: 'Odisha',
        pinCode: '769005',
      },
      items: [
        {
          productId: 'PRD-DEMO-105',
          nameEn: 'Caramelized Salted Chhena Poda 500g',
          nameOr: 'ନୟାଗଡ଼ ଶୈଳୀ ଛେନାପୋଡ଼',
          quantity: 2,
          unitPrice: 360,
          lineTotal: 720,
          shgId: 'SHG-OD-005',
          applicationId: 'UDY-DEMO-2026-108',
          shgName: 'Ganjam Chhena & Sweets Collective',
          shgDistrict: 'Ganjam',
          image: '/images/chhena-poda.jpg',
        },
      ],
      shgAllocations: [
        {
          shgId: 'SHG-OD-005',
          applicationId: 'UDY-DEMO-2026-108',
          shgName: 'Ganjam Chhena & Sweets Collective',
          district: 'Ganjam',
          itemsSubtotal: 720,
          shipmentStatus: SHIPMENT_STATUS.DELIVERED,
          courierName: 'Mo Bus Express (Demo)',
          trackingId: 'DEMO-TRK-902',
          settlementStatus: PAYMENT_STATUS.PENDING,
          settledAmount: 0,
        },
      ],
      orderStatus: ORDER_STATUS.DELIVERED,
      deliveryStatus: SHIPMENT_STATUS.DELIVERED,
      paymentMethod: 'cod',
      paymentStatus: PAYMENT_STATUS.PENDING,
      financials: {
        itemSubtotal: 720,
        deliveryCharge: 60,
        discount: 0,
        couponDiscount: 0,
        tax: null,
        totalAmount: 780,
        actualPaymentCollected: 0, // Proves Delivered != Paid automatically
        refundAmount: null,
        platformCommission: null,
        actualPlatformRevenue: null,
        shgSettlementAmount: 0,
        pendingSettlementAmount: 720,
      },
      paymentDetails: {
        transactionReference: '',
        paidAt: null,
        refundStatus: null,
        settlementRecords: [],
      },
      shipping: {
        courierPartner: 'Mo Bus Express (Demo)',
        trackingId: 'DEMO-TRK-902',
        dispatchDate: daysAgo(4),
        expectedDeliveryDate: daysAgo(2),
        actualDeliveryDate: daysAgo(2, 1),
        failureReason: '',
        returnReason: '',
        timeline: [
          { status: SHIPMENT_STATUS.NEW_ORDER, timestamp: daysAgo(5, 6), labelKey: 'admo_tl_order_placed' },
          { status: SHIPMENT_STATUS.DISPATCHED, timestamp: daysAgo(4), labelKey: 'admo_tl_dispatched' },
          { status: SHIPMENT_STATUS.DELIVERED, timestamp: daysAgo(2, 1), labelKey: 'admo_tl_delivered' },
        ],
      },
      auditHistory: [
        { id: 'oh-902-1', type: 'delivery', timestamp: daysAgo(2, 1), noteKey: 'admo_hist_deliv_pending_cod', isDemoData: true },
      ],
    },
    {
      orderId: 'ORD-ADM-2026-903',
      orderDate: daysAgo(7, 2),
      updatedAt: daysAgo(3),
      customer: {
        fullName: 'Ananya Pattnaik',
        email: 'ananya.demo@example.in',
        mobile: '9937112233',
        addressLine: 'Link Road, Lane 5',
        landmark: 'Opp. Badambadi Depot',
        district: 'Cuttack',
        state: 'Odisha',
        pinCode: '753012',
      },
      items: [
        {
          productId: 'PRD-DEMO-102',
          nameEn: 'Palm-Leaf Dasavatar Pattachitra Scroll',
          nameOr: 'ତାଳପତ୍ର ଦଶାବତାର ପଟ୍ଟଚିତ୍ର',
          quantity: 1,
          unitPrice: 1850,
          lineTotal: 1850,
          shgId: 'SHG-OD-002',
          applicationId: 'UDY-DEMO-2026-105',
          shgName: 'Raghurajpur Pattachitra Sakhi',
          shgDistrict: 'Puri',
          image: '/images/pattachitra-art.jpg',
        },
      ],
      shgAllocations: [
        {
          shgId: 'SHG-OD-002',
          applicationId: 'UDY-DEMO-2026-105',
          shgName: 'Raghurajpur Pattachitra Sakhi',
          district: 'Puri',
          itemsSubtotal: 1850,
          shipmentStatus: SHIPMENT_STATUS.DELIVERED,
          courierName: 'India Post Parcel (Demo)',
          trackingId: 'DEMO-TRK-903',
          settlementStatus: PAYMENT_STATUS.PENDING,
          settledAmount: 0,
        },
      ],
      orderStatus: ORDER_STATUS.DELIVERED,
      deliveryStatus: SHIPMENT_STATUS.DELIVERED,
      paymentMethod: 'upi',
      paymentStatus: PAYMENT_STATUS.PAID,
      financials: {
        itemSubtotal: 1850,
        deliveryCharge: 0,
        discount: 0,
        couponDiscount: 0,
        tax: null,
        totalAmount: 1850,
        actualPaymentCollected: 1850,
        refundAmount: null,
        platformCommission: 90,
        actualPlatformRevenue: 90,
        shgSettlementAmount: 0, // Proves Payment Collected != SHG Settled
        pendingSettlementAmount: 1760,
      },
      paymentDetails: {
        transactionReference: 'DEMO-UPI-774129',
        paidAt: daysAgo(7, 2),
        refundStatus: null,
        settlementRecords: [],
      },
      shipping: {
        courierPartner: 'India Post Parcel (Demo)',
        trackingId: 'DEMO-TRK-903',
        dispatchDate: daysAgo(6),
        expectedDeliveryDate: daysAgo(3),
        actualDeliveryDate: daysAgo(3),
        failureReason: '',
        returnReason: '',
        timeline: [
          { status: SHIPMENT_STATUS.NEW_ORDER, timestamp: daysAgo(7, 2), labelKey: 'admo_tl_order_placed' },
          { status: SHIPMENT_STATUS.DELIVERED, timestamp: daysAgo(3), labelKey: 'admo_tl_delivered' },
        ],
      },
      auditHistory: [],
    },
    {
      orderId: 'ORD-ADM-2026-904',
      orderDate: daysAgo(1),
      updatedAt: daysAgo(1),
      customer: {
        fullName: 'Madhumita Das',
        email: 'madhumita.d@example.in',
        mobile: '9437888999',
        addressLine: 'Grand Road, Near Gundicha Temple',
        landmark: '',
        district: 'Puri',
        state: 'Odisha',
        pinCode: '752002',
      },
      items: [
        {
          productId: 'PRD-DEMO-103',
          nameEn: 'Sesame Jaggery Arisa Pitha Pack',
          nameOr: 'ରାଶି ଗୁଡ଼ ଆରିସା ପିଠା',
          quantity: 2,
          unitPrice: 280,
          lineTotal: 560,
          shgId: 'SHG-OD-003',
          applicationId: 'UDY-DEMO-2026-101',
          shgName: 'Maa Mangala Women Self-Help Group',
          shgDistrict: 'Puri',
          image: '/images/arisa-pitha.jpg',
        },
      ],
      shgAllocations: [
        {
          shgId: 'SHG-OD-003',
          applicationId: 'UDY-DEMO-2026-101',
          shgName: 'Maa Mangala Women Self-Help Group',
          district: 'Puri',
          itemsSubtotal: 560,
          shipmentStatus: SHIPMENT_STATUS.NEW_ORDER,
          courierName: '',
          trackingId: '',
          settlementStatus: PAYMENT_STATUS.PENDING,
          settledAmount: 0,
        },
      ],
      orderStatus: ORDER_STATUS.NEW,
      deliveryStatus: SHIPMENT_STATUS.NEW_ORDER,
      paymentMethod: 'upi',
      paymentStatus: PAYMENT_STATUS.PAID,
      financials: {
        itemSubtotal: 560,
        deliveryCharge: 40,
        discount: 0,
        couponDiscount: 0,
        tax: null,
        totalAmount: 600,
        actualPaymentCollected: 600,
        refundAmount: null,
        platformCommission: null,
        actualPlatformRevenue: null,
        shgSettlementAmount: 0,
        pendingSettlementAmount: 560,
      },
      paymentDetails: {
        transactionReference: 'DEMO-UPI-992011',
        paidAt: daysAgo(1),
        refundStatus: null,
        settlementRecords: [],
      },
      shipping: {
        courierPartner: '',
        trackingId: '',
        dispatchDate: null,
        expectedDeliveryDate: null,
        actualDeliveryDate: null,
        failureReason: '',
        returnReason: '',
        timeline: [{ status: SHIPMENT_STATUS.NEW_ORDER, timestamp: daysAgo(1), labelKey: 'admo_tl_order_placed' }],
      },
      auditHistory: [],
    },
    {
      orderId: 'ORD-ADM-2026-905',
      orderDate: daysAgo(4),
      updatedAt: daysAgo(3),
      customer: {
        fullName: 'Biswajit Mishra',
        email: 'biswajit.m@example.in',
        mobile: '9861554433',
        addressLine: 'Ainthapali Chowk, Ward 12',
        landmark: '',
        district: 'Sambalpur',
        state: 'Odisha',
        pinCode: '768004',
      },
      items: [
        {
          productId: 'PRD-DEMO-106',
          nameEn: 'Sun-Dried Puri Phula Badi 250g',
          nameOr: 'ପୁରୀ ଫୁଲ ବଡ଼ି',
          quantity: 2,
          unitPrice: 185,
          lineTotal: 370,
          shgId: 'SHG-OD-006',
          applicationId: 'UDY-DEMO-2026-107',
          shgName: 'Cuttack Silver & Spices SHG',
          shgDistrict: 'Cuttack',
          image: '/images/odia-badi.jpg',
        },
      ],
      shgAllocations: [
        {
          shgId: 'SHG-OD-006',
          applicationId: 'UDY-DEMO-2026-107',
          shgName: 'Cuttack Silver & Spices SHG',
          district: 'Cuttack',
          itemsSubtotal: 370,
          shipmentStatus: SHIPMENT_STATUS.PACKED,
          courierName: '',
          trackingId: '',
          settlementStatus: PAYMENT_STATUS.PENDING,
          settledAmount: 0,
        },
      ],
      orderStatus: ORDER_STATUS.PROCESSING,
      deliveryStatus: SHIPMENT_STATUS.PACKED,
      paymentMethod: 'card',
      paymentStatus: PAYMENT_STATUS.PROCESSING,
      financials: {
        itemSubtotal: 370,
        deliveryCharge: 40,
        discount: 0,
        couponDiscount: 0,
        tax: null,
        totalAmount: 410,
        actualPaymentCollected: 0,
        refundAmount: null,
        platformCommission: null,
        actualPlatformRevenue: null,
        shgSettlementAmount: 0,
        pendingSettlementAmount: 0,
      },
      paymentDetails: {
        transactionReference: 'DEMO-CARD-TX-410',
        paidAt: null,
        refundStatus: null,
        settlementRecords: [],
      },
      shipping: {
        courierPartner: '',
        trackingId: '',
        dispatchDate: null,
        expectedDeliveryDate: null,
        actualDeliveryDate: null,
        failureReason: '',
        returnReason: '',
        timeline: [{ status: SHIPMENT_STATUS.PACKED, timestamp: daysAgo(3), labelKey: 'admo_tl_packed' }],
      },
      auditHistory: [],
    },
    {
      orderId: 'ORD-ADM-2026-906',
      orderDate: daysAgo(11),
      updatedAt: daysAgo(9),
      customer: {
        fullName: 'Smita Tripathy',
        email: '',
        mobile: '9437667788',
        addressLine: 'Station Bazar, Balasore',
        landmark: '',
        district: 'Balasore',
        state: 'Odisha',
        pinCode: '756001',
      },
      items: [
        {
          productId: 'PRD-DEMO-104',
          nameEn: 'Homemade Raw Mango Kasundi Jar',
          nameOr: 'ଘରୋଇ ଆମ୍ବ କସୁନ୍ଦି',
          quantity: 1,
          unitPrice: 320,
          lineTotal: 320,
          shgId: 'SHG-OD-004',
          applicationId: 'UDY-DEMO-2026-103',
          shgName: 'Chilika Coastal Pickle Makers',
          shgDistrict: 'Khordha',
          image: '/images/mango-pickle.jpg',
        },
      ],
      shgAllocations: [
        {
          shgId: 'SHG-OD-004',
          applicationId: 'UDY-DEMO-2026-103',
          shgName: 'Chilika Coastal Pickle Makers',
          district: 'Khordha',
          itemsSubtotal: 320,
          shipmentStatus: SHIPMENT_STATUS.DELIVERY_FAILED,
          courierName: 'Coastal Courier (Demo)',
          trackingId: 'DEMO-TRK-906',
          settlementStatus: PAYMENT_STATUS.FAILED,
          settledAmount: 0,
        },
      ],
      orderStatus: ORDER_STATUS.SHIPPED,
      deliveryStatus: SHIPMENT_STATUS.DELIVERY_FAILED,
      paymentMethod: 'upi',
      paymentStatus: PAYMENT_STATUS.PAID,
      financials: {
        itemSubtotal: 320,
        deliveryCharge: 50,
        discount: 0,
        couponDiscount: 0,
        tax: null,
        totalAmount: 370,
        actualPaymentCollected: 370,
        refundAmount: 370,
        platformCommission: null,
        actualPlatformRevenue: null,
        shgSettlementAmount: 0,
        pendingSettlementAmount: 0,
      },
      paymentDetails: {
        transactionReference: 'DEMO-UPI-552100',
        paidAt: daysAgo(11),
        refundStatus: 'refunded',
        settlementRecords: [],
      },
      shipping: {
        courierPartner: 'Coastal Courier (Demo)',
        trackingId: 'DEMO-TRK-906',
        dispatchDate: daysAgo(10),
        expectedDeliveryDate: daysAgo(8),
        actualDeliveryDate: null,
        failureReason: 'Recipient unreachable after 2 delivery attempts.',
        returnReason: '',
        timeline: [
          { status: SHIPMENT_STATUS.DISPATCHED, timestamp: daysAgo(10), labelKey: 'admo_tl_dispatched' },
          { status: SHIPMENT_STATUS.DELIVERY_FAILED, timestamp: daysAgo(9), labelKey: 'admo_tl_failed' },
        ],
      },
      auditHistory: [
        { id: 'oh-906-1', type: 'refund', timestamp: daysAgo(9), noteKey: 'admo_hist_refund_demo', isDemoData: true },
      ],
    },
    {
      orderId: 'ORD-ADM-2026-907',
      orderDate: daysAgo(19),
      updatedAt: daysAgo(17),
      customer: {
        fullName: 'Pradeep Senapati',
        email: 'pradeep.s@example.in',
        mobile: '9437990011',
        addressLine: 'Bhanjpur, Baripada',
        landmark: '',
        district: 'Mayurbhanj',
        state: 'Odisha',
        pinCode: '757002',
      },
      items: [
        {
          productId: 'PRD-DEMO-107',
          nameEn: 'Hand-Braided Sabai Grass Roti Basket',
          nameOr: 'ସବାଇ ଘାସ ରୁଟି ଟୋକେଇ',
          quantity: 1,
          unitPrice: 490,
          lineTotal: 490,
          shgId: 'SHG-OD-009',
          applicationId: 'UDY-DEMO-2026-110',
          shgName: 'Mayurbhanj Sabai Grass Collective',
          shgDistrict: 'Mayurbhanj',
          image: '/images/pattachitra-art.jpg',
        },
      ],
      shgAllocations: [
        {
          shgId: 'SHG-OD-009',
          applicationId: 'UDY-DEMO-2026-110',
          shgName: 'Mayurbhanj Sabai Grass Collective',
          district: 'Mayurbhanj',
          itemsSubtotal: 490,
          shipmentStatus: 'cancelled',
          courierName: '',
          trackingId: '',
          settlementStatus: PAYMENT_STATUS.PENDING,
          settledAmount: 0,
        },
      ],
      orderStatus: ORDER_STATUS.CANCELLED,
      deliveryStatus: 'cancelled',
      paymentMethod: 'cod',
      paymentStatus: PAYMENT_STATUS.FAILED,
      financials: {
        itemSubtotal: 490,
        deliveryCharge: 40,
        discount: 0,
        couponDiscount: 0,
        tax: null,
        totalAmount: 530,
        actualPaymentCollected: 0,
        refundAmount: null,
        platformCommission: null,
        actualPlatformRevenue: null,
        shgSettlementAmount: 0,
        pendingSettlementAmount: 0,
      },
      paymentDetails: {
        transactionReference: '',
        paidAt: null,
        refundStatus: null,
        settlementRecords: [],
      },
      shipping: {
        courierPartner: '',
        trackingId: '',
        dispatchDate: null,
        expectedDeliveryDate: null,
        actualDeliveryDate: null,
        failureReason: '',
        returnReason: 'Buyer cancelled before dispatch.',
        timeline: [],
      },
      auditHistory: [],
    },
    {
      orderId: 'ORD-ADM-2026-908',
      orderDate: daysAgo(25),
      updatedAt: daysAgo(21),
      customer: {
        fullName: 'Tapaswini Mohapatra',
        email: 'tapaswini.m@example.in',
        mobile: '9861009988',
        addressLine: 'Court Peta Square, Berhampur',
        landmark: '',
        district: 'Ganjam',
        state: 'Odisha',
        pinCode: '760004',
      },
      items: [
        {
          productId: 'PRD-DEMO-101',
          nameEn: 'Sambalpuri Pasapalli Cotton Saree',
          nameOr: 'ସମ୍ବଲପୁରୀ ପାଶପାଲି ସୂତା ଶାଢ଼ୀ',
          quantity: 1,
          unitPrice: 3200,
          lineTotal: 3200,
          shgId: 'SHG-OD-001',
          applicationId: 'UDY-DEMO-2026-102',
          shgName: 'Subhadra Ikat Handloom Collective',
          shgDistrict: 'Sambalpur',
          image: '/images/sambalpuri-saree.jpg',
        },
      ],
      shgAllocations: [
        {
          shgId: 'SHG-OD-001',
          applicationId: 'UDY-DEMO-2026-102',
          shgName: 'Subhadra Ikat Handloom Collective',
          district: 'Sambalpur',
          itemsSubtotal: 3200,
          shipmentStatus: SHIPMENT_STATUS.DELIVERED,
          courierName: 'Odisha Craft Express (Demo)',
          trackingId: 'DEMO-TRK-908',
          settlementStatus: PAYMENT_STATUS.PAID,
          settledAmount: 3040,
        },
      ],
      orderStatus: ORDER_STATUS.DELIVERED,
      deliveryStatus: SHIPMENT_STATUS.DELIVERED,
      paymentMethod: 'card',
      paymentStatus: PAYMENT_STATUS.PAID,
      financials: {
        itemSubtotal: 3200,
        deliveryCharge: 0,
        discount: 0,
        couponDiscount: 0,
        tax: null,
        totalAmount: 3200,
        actualPaymentCollected: 3200,
        refundAmount: null,
        platformCommission: 160,
        actualPlatformRevenue: 160,
        shgSettlementAmount: 3040,
        pendingSettlementAmount: 0,
      },
      paymentDetails: {
        transactionReference: 'DEMO-CARD-SETTLED-908',
        paidAt: daysAgo(25),
        refundStatus: null,
        settlementRecords: [
          { id: 'STL-DEMO-908', shgName: 'Subhadra Ikat Handloom Collective', amount: 3040, status: PAYMENT_STATUS.PAID, settledAt: daysAgo(20) },
        ],
      },
      shipping: {
        courierPartner: 'Odisha Craft Express (Demo)',
        trackingId: 'DEMO-TRK-908',
        dispatchDate: daysAgo(24),
        expectedDeliveryDate: daysAgo(21),
        actualDeliveryDate: daysAgo(21),
        failureReason: '',
        returnReason: '',
        timeline: [
          { status: SHIPMENT_STATUS.DISPATCHED, timestamp: daysAgo(24), labelKey: 'admo_tl_dispatched' },
          { status: SHIPMENT_STATUS.DELIVERED, timestamp: daysAgo(21), labelKey: 'admo_tl_delivered' },
        ],
      },
      auditHistory: [
        { id: 'oh-908-1', type: 'settlement', timestamp: daysAgo(20), noteKey: 'admo_hist_full_settle_demo', isDemoData: true },
      ],
    },
  ].map((o) => ({
    ...o,
    isMultiShg: o.shgAllocations.length > 1,
    primaryShgId: o.shgAllocations[0]?.shgId || '',
    primaryShgName: o.shgAllocations[0]?.shgName || '—',
    primaryDistrict: o.shgAllocations[0]?.district || 'Odisha',
    dataSource: ORDER_DATA_SOURCE.ILLUSTRATIVE_DEMO,
    isDemoData: true,
  }))
}

function readAllSellerPayments() {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(SELLER_PAYMENTS_STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

/**
 * Reads genuine browser-only seller orders and customer demo checkout receipts separately
 * with strict SHG applicationId matching and zero fabricated settlements or tracking.
 */
function readCurrentBrowserPrototypeOrders() {
  const sellerApps = readResolvedSellerApplications()
  const sellerProducts = readAllSellerProducts()
  const allPayments = readAllSellerPayments()
  const rawSellerOrders = readAllRawSellerOrders()

  const normalizedSeller = rawSellerOrders
    .filter((o) => o && (o.orderId || o.id))
    .map((order) => {
      const oid = String(order.orderId || order.id)
      const appId = order.applicationId || ''
      const shg = sellerApps.find((a) => a.applicationId === appId) || null
      const shgName = shg?.shgName || order.shgName || '—'
      const shgDistrict = shg?.district || 'Odisha'

      const items = (Array.isArray(order.items) ? order.items : []).map((it) => {
        const matchedProd = it.sellerProductId
          ? sellerProducts.find((p) => p.id === it.sellerProductId && p.applicationId === appId)
          : null
        const qty = Number(it.quantity) || 1
        const unitPrice = Number(it.unitPrice ?? it.price) || 0
        const lineTotal =
          it.subtotal !== undefined && it.subtotal !== null ? Number(it.subtotal) || 0 : qty * unitPrice
        const fallback = getCategoryFallbackImage(matchedProd?.category || it.category || 'other')
        const rawImg = matchedProd?.images?.[0]?.previewUrl || it.image || ''
        const safeImg =
          rawImg.startsWith('data:image/') || rawImg.startsWith('/images/') ? rawImg : fallback

        return {
          productId: matchedProd?.id || it.sellerProductId || '',
          nameEn: matchedProd?.nameEn || it.nameEn || it.name || 'Item',
          nameOr: matchedProd?.nameOr || it.nameOr || '',
          quantity: qty,
          unitPrice,
          lineTotal,
          shgId: appId,
          applicationId: appId,
          shgName,
          shgDistrict,
          image: safeImg,
        }
      })

      const itemSubtotal = computeOrderItemsGross(order)
      const deliveryCharge = Number(order.deliveryCharge) || 0
      const discount = Number(order.discount) || 0
      const couponDiscount = Number(order.couponDiscount) || 0
      const totalAmount =
        order.totalAmount !== undefined && order.totalAmount !== null
          ? Number(order.totalAmount) || 0
          : Math.max(0, itemSubtotal + deliveryCharge - discount - couponDiscount)

      // Strict order-matched settlement records scoped to applicationId
      const matchedPayments = allPayments.filter(
        (p) => (p.orderId === oid || p.orderId === order.id) && (!appId || p.applicationId === appId)
      )
      const paidRecords = matchedPayments.filter((p) => p.status === PAYMENT_STATUS.PAID)
      const settledAmount = paidRecords.reduce((s, p) => s + (Number(p.amount) || 0), 0)
      const isPaid = paidRecords.length > 0
      const paymentStatus = isPaid
        ? PAYMENT_STATUS.PAID
        : matchedPayments[0]?.status || PAYMENT_STATUS.PENDING

      const shipmentStatus = resolveShipmentStatus(order)
      const ship = order.shipping && typeof order.shipping === 'object' ? order.shipping : {}

      const statusNorm = order.status === 'completed' ? ORDER_STATUS.DELIVERED : order.status || ORDER_STATUS.NEW

      return {
        orderId: oid,
        orderDate: order.orderDate || '',
        updatedAt: order.updatedAt || '',
        customer: {
          fullName: order.customer?.name || order.customerName || '—',
          email: order.customer?.email || order.email || '',
          mobile: order.customer?.mobile || order.mobile || '',
          addressLine: order.customer?.address || order.customer?.addressLine || '',
          landmark: order.customer?.landmark || '',
          district: order.customer?.district || '',
          state: order.customer?.state || 'Odisha',
          pinCode: order.customer?.pinCode || '',
        },
        items,
        shgAllocations: [
          {
            shgId: appId,
            applicationId: appId,
            shgName,
            district: shgDistrict,
            itemsSubtotal: itemSubtotal,
            shipmentStatus,
            courierName: ship.courierName || '',
            trackingId: ship.trackingNumber || '',
            settlementStatus: isPaid ? PAYMENT_STATUS.PAID : PAYMENT_STATUS.PENDING,
            settledAmount,
          },
        ],
        orderStatus: statusNorm,
        deliveryStatus: shipmentStatus,
        paymentMethod: order.paymentMethod || '',
        paymentStatus,
        financials: {
          itemSubtotal,
          deliveryCharge,
          discount,
          couponDiscount,
          tax: null,
          totalAmount,
          // Prototype never assumes collected payment unless verified payment record confirms it
          actualPaymentCollected: isPaid ? settledAmount : 0,
          refundAmount: null,
          platformCommission: null,
          actualPlatformRevenue: null,
          shgSettlementAmount: isPaid ? settledAmount : 0,
          pendingSettlementAmount:
            statusNorm === ORDER_STATUS.DELIVERED && !isPaid ? itemSubtotal : 0,
        },
        paymentDetails: {
          transactionReference: paidRecords[0]?.transactionRef || '',
          paidAt: paidRecords[0]?.paymentDate || null,
          refundStatus: null,
          settlementRecords: paidRecords.map((pr, idx) => ({
            id: pr.id || `PAY-${idx}`,
            shgName,
            amount: Number(pr.amount) || 0,
            status: pr.status,
            settledAt: pr.paymentDate || '',
          })),
        },
        shipping: {
          courierPartner: ship.courierName || '',
          trackingId: ship.trackingNumber || '',
          dispatchDate: ship.dispatchedAt || null,
          expectedDeliveryDate: ship.expectedDeliveryDate || null,
          actualDeliveryDate: ship.deliveredAt || null,
          failureReason: ship.failureReason || '',
          returnReason: ship.returnReason || '',
          timeline: Array.isArray(ship.shipmentHistory) ? ship.shipmentHistory : [],
        },
        auditHistory: Array.isArray(order.statusHistory) ? order.statusHistory : [],
        isMultiShg: false,
        primaryShgId: appId,
        primaryShgName: shgName,
        primaryDistrict: shgDistrict,
        dataSource: ORDER_DATA_SOURCE.LOCAL_PROTOTYPE,
        isDemoData: false,
      }
    })

  // Also inspect customer-checkout demo orders if they don't duplicate an existing seller orderId
  const existingIds = new Set(normalizedSeller.map((o) => o.orderId))
  let checkoutOrders = []
  try {
    const rawC = typeof window !== 'undefined' ? window.localStorage.getItem(CHECKOUT_DEMO_ORDERS_KEY) : ''
    const parsedC = rawC ? JSON.parse(rawC) : []
    checkoutOrders = Array.isArray(parsedC) ? parsedC : []
  } catch {
    checkoutOrders = []
  }

  const normalizedCheckout = checkoutOrders
    .filter((co) => co && co.orderId && !existingIds.has(co.orderId))
    .map((co) => {
      const items = (Array.isArray(co.items) ? co.items : []).map((it) => {
        const qty = Number(it.quantity) || 1
        const unitPrice = Number(it.price) || 0
        return {
          productId: String(it.id || ''),
          nameEn: it.name || 'Item',
          nameOr: it.nameOr || '',
          quantity: qty,
          unitPrice,
          lineTotal: qty * unitPrice,
          shgId: '',
          applicationId: '',
          shgName: it.shgName || '—',
          shgDistrict: it.district || 'Odisha',
          image: it.image || it.fallbackImage || '/images/traditional-pitha-platter.jpg',
        }
      })

      // Group multi-SHG customer checkout items without duplicating full order total
      const shgMap = new Map()
      items.forEach((it) => {
        if (!shgMap.has(it.shgName)) {
          shgMap.set(it.shgName, {
            shgId: '',
            applicationId: '',
            shgName: it.shgName,
            district: it.shgDistrict,
            itemsSubtotal: 0,
            shipmentStatus: SHIPMENT_STATUS.NEW_ORDER,
            courierName: '',
            trackingId: '',
            settlementStatus: PAYMENT_STATUS.PENDING,
            settledAmount: 0,
          })
        }
        shgMap.get(it.shgName).itemsSubtotal += it.lineTotal
      })
      const shgAllocations = Array.from(shgMap.values())

      return {
        orderId: co.orderId,
        orderDate: co.confirmedAt || '',
        updatedAt: co.confirmedAt || '',
        customer: {
          fullName: co.customer?.fullName || '—',
          email: co.customer?.email || '',
          mobile: co.customer?.mobile || '',
          addressLine: co.address?.addressLine || '',
          landmark: co.address?.landmark || '',
          district: co.address?.district || '',
          state: co.address?.state || 'Odisha',
          pinCode: co.address?.pinCode || '',
        },
        items,
        shgAllocations,
        orderStatus: ORDER_STATUS.NEW,
        deliveryStatus: SHIPMENT_STATUS.NEW_ORDER,
        paymentMethod: co.paymentMethod || 'upi',
        paymentStatus: PAYMENT_STATUS.PENDING,
        financials: {
          itemSubtotal: Number(co.subtotal) || 0,
          deliveryCharge: Number(co.deliveryCharge) || 0,
          discount: Number(co.bundleDiscount) || 0,
          couponDiscount: Number(co.couponDiscount) || 0,
          tax: null,
          totalAmount: Number(co.totalPayable) || 0,
          actualPaymentCollected: 0,
          refundAmount: null,
          platformCommission: null,
          actualPlatformRevenue: null,
          shgSettlementAmount: 0,
          pendingSettlementAmount: 0,
        },
        paymentDetails: {
          transactionReference: '',
          paidAt: null,
          refundStatus: null,
          settlementRecords: [],
        },
        shipping: {
          courierPartner: '',
          trackingId: '',
          dispatchDate: null,
          expectedDeliveryDate: null,
          actualDeliveryDate: null,
          failureReason: '',
          returnReason: '',
          timeline: [],
        },
        auditHistory: [],
        isMultiShg: shgAllocations.length > 1,
        primaryShgId: '',
        primaryShgName: shgAllocations[0]?.shgName || '—',
        primaryDistrict: shgAllocations[0]?.district || 'Odisha',
        dataSource: ORDER_DATA_SOURCE.LOCAL_PROTOTYPE,
        isDemoData: false,
      }
    })

  return [...normalizedSeller, ...normalizedCheckout]
}

function summarizeOrdersKpisAndFinance(list) {
  const kpis = {
    total: list.length,
    newCount: list.filter((o) => o.orderStatus === ORDER_STATUS.NEW).length,
    processingCount: list.filter((o) => o.orderStatus === ORDER_STATUS.PROCESSING).length,
    shippedCount: list.filter((o) => o.orderStatus === ORDER_STATUS.SHIPPED).length,
    deliveredCount: list.filter((o) => o.orderStatus === ORDER_STATUS.DELIVERED).length,
    cancelledCount: list.filter((o) => o.orderStatus === ORDER_STATUS.CANCELLED).length,
    actualPaidSettlements: list.reduce((s, o) => s + (o.financials.shgSettlementAmount || 0), 0),
    pendingSettlements: list.reduce((s, o) => s + (o.financials.pendingSettlementAmount || 0), 0),
  }

  const hasCollectedPlatformFees = list.some((o) => o.financials.actualPlatformRevenue !== null)
  const financialSummary = {
    grossOrderValue: list.reduce((s, o) => s + (o.financials.totalAmount || 0), 0),
    actualCollections: list.reduce((s, o) => s + (o.financials.actualPaymentCollected || 0), 0),
    refunds: list.reduce((s, o) => s + (o.financials.refundAmount || 0), 0),
    actualShgSettlements: kpis.actualPaidSettlements,
    actualPlatformRevenue: hasCollectedPlatformFees
      ? list.reduce((s, o) => s + (o.financials.actualPlatformRevenue || 0), 0)
      : null,
  }

  return { kpis, financialSummary }
}

/**
 * Fetches Platform Orders cleanly separated by `dataSource`. Live Backend remains default.
 */
export function fetchAdminOrdersDirectory({
  dataSource = ORDER_DATA_SOURCE.LIVE_BACKEND,
  referenceMs = Date.now(),
} = {}) {
  if (dataSource === ORDER_DATA_SOURCE.LOCAL_PROTOTYPE) {
    const orders = readCurrentBrowserPrototypeOrders()
    const { kpis, financialSummary } = summarizeOrdersKpisAndFinance(orders)
    return {
      dataSource: ORDER_DATA_SOURCE.LOCAL_PROTOTYPE,
      backendConnected: isSupabaseConfigured,
      status: 'ok',
      canMutate: false,
      orders,
      kpis,
      financialSummary,
    }
  }

  if (dataSource === ORDER_DATA_SOURCE.ILLUSTRATIVE_DEMO) {
    const orders = buildIllustrativeDemoOrders(referenceMs)
    const { kpis, financialSummary } = summarizeOrdersKpisAndFinance(orders)
    return {
      dataSource: ORDER_DATA_SOURCE.ILLUSTRATIVE_DEMO,
      backendConnected: isSupabaseConfigured,
      status: 'ok',
      canMutate: true, // Isolated demo investigation preview only
      orders,
      kpis,
      financialSummary,
    }
  }

  return {
    dataSource: ORDER_DATA_SOURCE.LIVE_BACKEND,
    backendConnected: isSupabaseConfigured,
    status: 'unavailable',
    canMutate: false,
    orders: [],
    kpis: {
      total: null,
      newCount: null,
      processingCount: null,
      shippedCount: null,
      deliveredCount: null,
      cancelledCount: null,
      actualPaidSettlements: null,
      pendingSettlements: null,
    },
    financialSummary: {
      grossOrderValue: null,
      actualCollections: null,
      refunds: null,
      actualShgSettlements: null,
      actualPlatformRevenue: null,
    },
  }
}

export function fetchAdminOrderById(orderId, sourceHint = ORDER_DATA_SOURCE.LIVE_BACKEND) {
  if (!orderId) return { status: 'not_found', order: null, canMutate: false }

  if (sourceHint === ORDER_DATA_SOURCE.ILLUSTRATIVE_DEMO) {
    const found = buildIllustrativeDemoOrders().find((o) => o.orderId === orderId)
    return found
      ? { status: 'ok', order: found, canMutate: true, dataSource: ORDER_DATA_SOURCE.ILLUSTRATIVE_DEMO }
      : { status: 'not_found', order: null, canMutate: false, dataSource: ORDER_DATA_SOURCE.ILLUSTRATIVE_DEMO }
  }

  if (sourceHint === ORDER_DATA_SOURCE.LOCAL_PROTOTYPE) {
    const found = readCurrentBrowserPrototypeOrders().find((o) => o.orderId === orderId)
    return found
      ? { status: 'ok', order: found, canMutate: false, dataSource: ORDER_DATA_SOURCE.LOCAL_PROTOTYPE }
      : { status: 'not_found', order: null, canMutate: false, dataSource: ORDER_DATA_SOURCE.LOCAL_PROTOTYPE }
  }

  return {
    status: 'unavailable',
    order: null,
    canMutate: false,
    dataSource: ORDER_DATA_SOURCE.LIVE_BACKEND,
  }
}

/**
 * Generates RFC-4180 escaped CSV with UTF-8 BOM support for filtered orders without exposing
 * customer email, phone numbers, street addresses, or payment secrets.
 */
export function buildAdminOrdersCsv(orders, dataSource, filterNote = '') {
  const esc = (v) => {
    const s = String(v ?? '')
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const sourceBanner =
    dataSource === ORDER_DATA_SOURCE.ILLUSTRATIVE_DEMO
      ? 'ILLUSTRATIVE DEMO DATA (NOT REAL TRANSACTIONS)'
      : 'BROWSER PROTOTYPE DATA (CURRENT BROWSER ONLY)'

  const lines = [
    ['UDYAMINI SUPER ADMIN ORDERS EXPORT'],
    ['Data Source', sourceBanner],
    ['Active Filter Note', filterNote || 'All filtered records'],
    [],
    [
      'Order ID',
      'Order Date',
      'Customer Name',
      'Multi-SHG Order',
      'Primary SHG / Sellers',
      'District',
      'Order Status',
      'Delivery Status',
      'Payment Method',
      'Payment Status',
      'Total Order Amount (INR)',
      'Actual Payment Collected (INR)',
      'SHG Settled (INR)',
    ],
    ...orders.map((o) => [
      o.orderId,
      o.orderDate,
      o.customer.fullName,
      o.isMultiShg ? `Yes (${o.shgAllocations.length} SHGs)` : 'No',
      o.shgAllocations.map((s) => s.shgName).join(' | '),
      o.primaryDistrict,
      o.orderStatus,
      o.deliveryStatus,
      o.paymentMethod || '—',
      o.paymentStatus,
      o.financials.totalAmount,
      o.financials.actualPaymentCollected,
      o.financials.shgSettlementAmount,
    ]),
  ]

  return '\uFEFF' + lines.map((r) => r.map(esc).join(',')).join('\n')
}

/**
 * Future Supabase server-authorized order investigation entrypoint.
 */
export async function submitServerOrderAdminAction({ orderId, action, reason, notes }) {
  if (!isSupabaseConfigured || !supabase) {
    return {
      ok: false,
      error: 'Centralized Supabase backend and server super_admin RPC are not configured.',
    }
  }
  const { data, error } = await supabase.rpc('review_platform_order', {
    p_order_id: orderId,
    p_action: action,
    p_reason: reason || null,
    p_notes: notes || null,
  })
  if (error || !data) {
    return { ok: false, error: error?.message || 'Unauthorized order governance call.' }
  }
  return { ok: true, data }
}
