// ============================================================
// Types — Arabic RTL E-Commerce Dashboard
// ============================================================

// ─── Product ─────────────────────────────────────────────────
export type ProductStatus = 'active' | 'inactive'

// ─── Product Sub-entities ────────────────────────────────────
export interface ProductBadge {
  id: string
  labelAr: string
  labelEn: string
  color?: string
}

export interface ProductHighlight {
  id: string
  textAr: string
  textEn: string
  sortOrder: number
}

export interface ProductOption {
  id: string
  name: string
  price: number
  cashPrice?: number
  tabbyPrice?: number
  costPrice?: number
  salePrice?: number
  sku?: string
  quantity: number
  lowStockThreshold?: number
}

/** What a SIM product includes. A null allowance hasn't been filled in, or is unlimited. */
export interface SimPlan {
  carrierId: number | null
  planType: 'data' | 'data_voice'
  isPrepaid: boolean
  validityDays: number | null
  dataGb: number | null
  socialDataGb: number | null
  minutes: number | null
  unlimitedData: boolean
  unlimitedSocial: boolean
  unlimitedMinutes: boolean
}

export interface Product {
  id: string
  name: string
  nameAr?: string
  nameEn?: string
  description: string
  metaDescription?: string
  price: number
  compareAtPrice?: number
  basePrice?: number
  cashPrice?: number
  tabbyPrice?: number
  cost: number
  sku: string
  barcode?: string
  stock: number
  lowStockThreshold: number
  categoryId: string
  categoryName: string
  /** Every category, the main one included. Undefined when the API does not send them. */
  categoryIds?: string[]
  image: string
  images: string[]
  status: ProductStatus
  isFeatured: boolean
  tags: string[]
  weight?: number
  weightUnit?: string
  createdAt: Date
  updatedAt: Date
  siteEnabled?: boolean
  appEnabled?: boolean
  iconType?: 'phone' | 'file'
  productType?: 'sim' | 'mobile' | 'other'
  brandId?: string
  // Inventory / Pricing toggles
  isVatIncluded?: boolean
  hasExtraSim?: boolean
  requiresShipping?: boolean
  maxQuantityPerOrder?: number
  saleStartAt?: string
  saleEndAt?: string
  // Sub-entities (available after getById)
  badges?: ProductBadge[]
  highlights?: ProductHighlight[]
  options?: ProductOption[]
  simPlan?: SimPlan
}

// ─── Order ───────────────────────────────────────────────────
export type OrderStatus = 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled'
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded'

export interface OrderPaymentSummary {
  paidOrderValue: number
  gatewayRefundsOnPaidOrders: number
  netPaidOrderValue: number
}

export interface OrderItem {
  id: string
  productId: string
  productName: string
  imageUrl?: string
  fallbackImageUrl?: string
  quantity: number
  price: number
  total: number
}

/** One part of an order that is delivered its own way */
export interface DeliveryGroup {
  code: 'sim' | 'shipping'
  method: 'local_delivery' | 'nationwide_shipping' | 'branch_pickup' | 'esim' | 'shipping' | null
  fee: number
  status: OrderStatus
  /** "Branch name — address" when this part is picked up */
  pickupBranch?: string
}

export interface Order {
  previousStatus?: OrderStatus
  id: string
  orderNumber: string
  customerName: string
  customerId: string
  customerPhone?: string
  storefrontUrl?: string
  items: OrderItem[]
  itemPreviews?: OrderItem[]
  subtotal: number
  tax: number
  shippingCost: number
  discount: number
  total: number
  /** Wallet credit applied at checkout */
  walletAmount?: number
  /** total − walletAmount: what COD / bank transfer still has to collect */
  amountDue?: number
  status: OrderStatus
  paymentStatus: PaymentStatus
  paymentMethod: string
  /** shipping | pickup | digital — older orders are 'shipping' */
  fulfillmentMethod?: 'shipping' | 'pickup' | 'digital'
  /** "Branch name — address" for pickup orders */
  pickupBranch?: string
  /** Set only for SIM deliveries; values are the order snapshot, not the current settings */
  simDelivery?: {
    method: 'local_delivery' | 'nationwide_shipping' | 'branch_pickup' | 'esim'
    city?: string
    questionAnswer?: 'yes' | 'no'
    policyVersion?: number
    policyAcceptedAt?: Date
    /** The SIM's own fee; shippingCost is the whole order's */
    fee?: number
  }
  /** Absent on orders placed before delivery groups */
  deliveryGroups?: DeliveryGroup[]
  shippingAddress: string
  notes?: string
  trackingNumber?: string
  itemsCount: number
  date: Date
  createdAt: Date
  updatedAt: Date
  tabbyPlan?: { count?: number; installmentAmount?: number; downpayment?: number }
  /** Stable method code from the order snapshot. */
  paymentMethodCode?: string
  /** edfapay | tabby | moyasar | cod | bank_transfer | null */
  paymentGateway?: string | null
  /** Money already returned through the payment provider */
  gatewayRefundAmount?: number
  /** e.g. 'paid_after_cancellation' — needs a finance decision */
  paymentException?: string | null
  shipment?: OrderShipment | null
  /** Payment / fulfilment history (order details only) */
  events?: OrderEvent[]
  /** Bank-transfer receipts the customer uploaded, newest first (order details only) */
  paymentProofs?: OrderPaymentProof[]
  /** Gateway refund attempts, oldest first (order details, admin only) */
  paymentRefunds?: OrderPaymentRefund[]
}

/**
 * pending: sent, no answer recorded yet; unknown: the gateway gave no usable
 * answer. Both block a new refund until finance resolves them.
 */
export type PaymentRefundStatus = 'pending' | 'succeeded' | 'failed' | 'unknown'

export interface OrderPaymentRefund {
  id: string
  amount: number
  status: PaymentRefundStatus
  reason?: string
  failureMessage?: string
  resolvedAt?: Date
  createdAt: Date
}

export interface OrderPaymentProof {
  id: string
  originalName: string
  mimeType: string
  size: number
  /** pending | approved | rejected */
  status: string
  createdAt: Date
}

export interface OrderShipment {
  canCancel?: boolean
  otoShipmentId?: string
  trackingNumber?: string
  carrier?: string
  trackingUrl?: string
  labelUrl?: string
  otoStatus?: string
}

export interface OrderEvent {
  id: string
  /** manual_payment_status | bank_transfer_approved | bank_transfer_rejected | gateway_refund | payment_expired | shipment_updated | shipment_cancelled */
  type: string
  actorType: string
  adminName?: string
  amount?: number
  fromStatus?: string
  toStatus?: string
  reason?: string
  createdAt: Date
}

// ─── Customer ────────────────────────────────────────────────
export type CustomerStatus = 'active' | 'inactive' | 'blocked'

export interface Address {
  id: string
  label: string
  street: string
  city: string
  state: string
  country: string
  postalCode: string
  isDefault: boolean
}

export interface Customer {
  registrationMethod?: 'phone' | 'email' | 'google'
  emailVerified?: boolean
  phoneVerified?: boolean
  possibleDuplicate?: boolean
  id: string
  name: string
  email: string
  phone: string
  storefrontUrl?: string
  avatar?: string
  addresses: Address[]
  ordersCount: number
  totalSpent?: number
  walletBalance?: number
  averageOrderValue: number
  lastOrderDate?: Date
  status: CustomerStatus
  notes?: string
  tags: string[]
  createdAt: Date
  updatedAt: Date
}

// ─── Coupon ──────────────────────────────────────────────────
export type CouponDiscountType = 'percentage' | 'fixed'
export type CouponStatus = 'active' | 'inactive' | 'expired'

export interface Coupon {
  id: string
  code: string
  description?: string
  discountType: CouponDiscountType
  discountValue: number
  minOrderValue: number
  maxDiscountValue?: number
  usageLimit?: number | null
  perClientLimit?: number | null
  usageCount: number
  validFrom: Date | null
  validUntil: Date | null
  status: CouponStatus
  createdAt: Date
  updatedAt: Date
}

// ─── Review ──────────────────────────────────────────────────
export type ReviewStatus = 'pending' | 'approved' | 'rejected'

export interface ReviewReply {
  id: string
  text: string
  repliedBy: string
  repliedAt: Date
}

export interface Review {
  id: string
  productId: string
  productName: string
  productImage: string
  customerId: string
  customerName: string
  rating: number
  title: string
  comment: string
  isVerifiedPurchase: boolean
  helpful: number
  notHelpful: number
  reply?: ReviewReply
  status: ReviewStatus
  createdAt: Date
  updatedAt: Date
}

// ─── Category ────────────────────────────────────────────────
export interface Category {
  parentId?: string | null
  nameAr?: string
  nameEn?: string
  id: string
  name: string
  description: string
  image: string
  order: number
  productsCount: number
  createdAt: Date
}

// ─── Invoice ─────────────────────────────────────────────────
export type InvoiceStatus = 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled'

export interface InvoiceItem {
  id: string
  description: string
  quantity: number
  unitPrice: number
  total: number
}

export interface Invoice {
  id: string
  invoiceNumber: string
  orderId: string
  orderNumber: string
  customerName: string
  customerId: string
  items: InvoiceItem[]
  subtotal: number
  taxRate: number
  taxAmount: number
  discount: number
  total: number
  status: InvoiceStatus
  dueDate: Date
  paidAt?: Date
  notes?: string
  createdAt: Date
  updatedAt: Date
}

// ─── Term ────────────────────────────────────────────────────
export interface Term {
  id: string
  key: string
  value: string
  category: string
  visible: boolean
  createdAt: Date
  updatedAt: Date
}

// ─── Brand ───────────────────────────────────────────────────
export interface Brand {
  id: string
  name: string
  /** Same as `name` until one is entered. */
  nameAr: string
  nameEn: string
  displayOrder: number
  description?: string
  logo?: string
  status: 'active' | 'inactive'
  createdAt: Date
  updatedAt: Date
}

// ─── Settings ────────────────────────────────────────────────
export interface PaymentMethod {
  id: string
  name: string
  type: string
  details: string
  status: 'active' | 'inactive'
}

export interface ShippingZone {
  id: string
  name: string
  price: number
  estimatedDays: number
  status: 'active' | 'inactive'
}

export interface SidebarMenuItem {
  href: string
  label: string
  icon: string
  visible: boolean
}

export interface SystemSettings {
  language: string
  currency: string
  notifications: boolean
  maintenanceMode: boolean
}

// ─── Banner ──────────────────────────────────────────────────
export type BannerLinkType = 'product' | 'category' | 'collection' | 'url'

export interface Banner {
  id: string
  title: string
  image: string
  placement: string
  /** product, category and collection open `linkId`; url opens `link`; null isn't tappable. */
  linkType: BannerLinkType | null
  linkId: string
  link: string
  order: number
  status: 'active' | 'inactive'
  createdAt: Date
  updatedAt: Date
}

// ─── Page Content ────────────────────────────────────────────
export interface PageContent {
  id: string
  title: string
  titleAr?: string
  titleEn?: string
  subtitle?: string
  slug: string
  content: string
  contentAr?: string
  contentEn?: string
  visible: boolean
  sortOrder?: number
  status: 'published' | 'draft'
  updatedAt: Date
}

// ─── Chart Data ──────────────────────────────────────────────
export interface ChartData {
  name: string
  value: number
}

export interface ReportCard {
  title: string
  value: number
  change: number
  icon: string
  type: 'revenue' | 'expenses' | 'profit' | 'orders'
}

// ─── Abandoned Cart ──────────────────────────────────────────
export interface AbandonedCart {
  id: string
  customerId: string
  customerName: string
  customerPhone: string
  productName: string
  productPrice: number
  abandonedAt: Date
  createdAt: Date
}

// ─── Notification ─────────────────────────────────────────────
export type NotificationType = 'email' | 'push' | 'sms'
export type NotificationStatus = 'active' | 'paused'

export interface Notification {
  id: string
  title: string
  message: string
  type: NotificationType
  status: NotificationStatus
  scheduledAt?: Date
  createdAt: Date
  updatedAt: Date
}

// ─── Modal Props ─────────────────────────────────────────────
export interface ModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export interface ModalWithInitialData<T> extends ModalProps {
  initialData?: Partial<T>
}
