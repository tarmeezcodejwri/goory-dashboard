/**
 * api-mappers.ts
 * ──────────────
 * Transforms raw API responses (after toCamelCase conversion in api-client)
 * into the typed models the UI expects.
 *
 * WHY: Backend field names don't perfectly match our TypeScript types.
 * Instead of scattering ad-hoc fixes across every page, we centralise all
 * normalization here — one function per entity.
 */

import type {
  Product,
  ProductBadge,
  ProductHighlight,
  ProductOption,
  Order,
  DeliveryGroup,
  OrderItem,
  Customer,
  Category,
  Brand,
  Review,
  ReviewReply,
  Coupon,
  Banner,
  Notification,
  PageContent,
} from '@/types';

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────
const num = (v: unknown): number => parseFloat(String(v ?? 0)) || 0;
const str = (v: unknown): string => (v == null ? '' : String(v));
const bool = (v: unknown): boolean => Boolean(v);
const optionalAmount = (value: unknown): number | undefined => {
  if (typeof value !== 'number' && (typeof value !== 'string' || !value.trim())) return;
  const amount = Number(value);
  return Number.isFinite(amount) ? amount : undefined;
};
const arr = <T>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);

// ─────────────────────────────────────────────────────────────────────────────
// Product
// API returns: nameAr, nameEn, basePrice, costPrice, salePrice, isOnSale,
//   effectivePrice, quantity, primaryImageUrl, activeOnApp, activeOnWebsite,
//   sku, barcode, brand{}, category{nameAr,nameEn,...}, productType
// ─────────────────────────────────────────────────────────────────────────────
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapProduct(raw: any): Product {
  const category = raw.category ?? {};
  const categoryName =
    str(category.nameAr) ||
    str(category.nameEn) ||
    str(category.name) ||
    str(raw.categoryName) ||
    '';

  const isActive = bool(raw.activeOnApp) || bool(raw.activeOnWebsite);
  const status: Product['status'] = isActive ? 'active' : 'inactive';
  const name = str(raw.nameAr) || str(raw.nameEn) || str(raw.name) || '';
  const price = num(raw.effectivePrice ?? raw.basePrice ?? raw.price);

  // Map badges sub-entity
  const badges: ProductBadge[] = arr<Record<string, unknown>>(raw.badges).map((b) => ({
    id: str(b.id),
    labelAr: str(b.labelAr),
    labelEn: str(b.labelEn),
    color: b.color ? str(b.color) : undefined,
  }));

  // Map highlights sub-entity
  const highlights: ProductHighlight[] = arr<Record<string, unknown>>(raw.highlights).map((h) => ({
    id: str(h.id),
    textAr: str(h.textAr),
    textEn: str(h.textEn),
    sortOrder: num(h.sortOrder),
  }));

  // Map options sub-entity
  const options: ProductOption[] = arr<Record<string, unknown>>(raw.options).map((o) => ({
    id: str(o.id),
    name: str(o.name),
    price: num(o.price),
    cashPrice: optionalAmount(o.cashPrice),
    tabbyPrice: optionalAmount(o.tabbyPrice),
    costPrice: o.costPrice != null ? num(o.costPrice) : undefined,
    salePrice: o.salePrice != null ? num(o.salePrice) : undefined,
    sku: o.sku ? str(o.sku) : undefined,
    quantity: num(o.quantity),
    lowStockThreshold: o.lowStockThreshold != null ? num(o.lowStockThreshold) : undefined,
  }));

  return {
    id: str(raw.id),
    name,
    nameAr: str(raw.nameAr),
    nameEn: str(raw.nameEn),
    description: str(raw.description),
    metaDescription: raw.metaDescription ? str(raw.metaDescription) : undefined,
    price,
    basePrice: optionalAmount(raw.basePrice),
    cashPrice: optionalAmount(raw.cashPrice),
    tabbyPrice: optionalAmount(raw.tabbyPrice),
    compareAtPrice: raw.salePrice ? num(raw.salePrice) : undefined,
    cost: num(raw.costPrice ?? raw.cost),
    sku: str(raw.sku),
    barcode: raw.barcode ? str(raw.barcode) : undefined,
    stock: num(raw.quantity ?? raw.stock),
    lowStockThreshold: num(raw.lowStockThreshold ?? 10),
    categoryId: str(raw.categoryId ?? category.id ?? ''),
    categoryName,
    categoryIds: Array.isArray(raw.categories)
      ? raw.categories.map((c: { id?: unknown }) => str(c.id))
      : undefined,
    image: str(raw.primaryImageUrl ?? raw.image ?? ''),
    images: arr<string>(raw.images),
    status,
    isFeatured: bool(raw.isFeatured),
    tags: arr<string>(raw.tags),
    weight: raw.weight != null ? num(raw.weight) : undefined,
    weightUnit: raw.weightUnit ? str(raw.weightUnit) : undefined,
    createdAt: new Date(raw.createdAt ?? Date.now()),
    updatedAt: new Date(raw.updatedAt ?? Date.now()),
    siteEnabled: bool(raw.activeOnWebsite ?? raw.siteEnabled),
    appEnabled: bool(raw.activeOnApp ?? raw.appEnabled),
    iconType: str(raw.productType) === 'mobile' ? 'phone' : 'file',
    productType: str(raw.productType || 'other') as 'sim' | 'mobile' | 'other',
    brandId: str(raw.brandId ?? raw.brand?.id ?? ''),
    // Toggles
    isVatIncluded: bool(raw.isVatIncluded),
    hasExtraSim: bool(raw.hasExtraSim),
    requiresShipping: bool(raw.requiresShipping),
    maxQuantityPerOrder: raw.maxQuantityPerOrder != null ? num(raw.maxQuantityPerOrder) : undefined,
    saleStartAt: raw.saleStartAt ? str(raw.saleStartAt) : undefined,
    saleEndAt: raw.saleEndAt ? str(raw.saleEndAt) : undefined,
    // Sub-entities
    badges: badges.length > 0 ? badges : undefined,
    highlights: highlights.length > 0 ? highlights : undefined,
    options: options.length > 0 ? options : undefined,
    simPlan: raw.simPlan ?? undefined,
  };
}


// ─────────────────────────────────────────────────────────────────────────────
// Order Item
// API returns: productId, optionId, productName, brandName, primaryImage, fallbackImage,
//   skuSnapshot, unitPrice, quantity, totalAmount
// ─────────────────────────────────────────────────────────────────────────────
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapOrderItem(raw: any): OrderItem {
  return {
    id: str(raw.id),
    productId: str(raw.productId),
    productName: str(raw.productName),
    imageUrl: str(raw.primaryImage).trim() || undefined,
    fallbackImageUrl: str(raw.fallbackImage).trim() || undefined,
    quantity: num(raw.quantity),
    price: num(raw.unitPrice ?? raw.price),
    total: num(raw.totalAmount ?? raw.total),
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Order
// API list: orderNumber, clientName, clientPhone, shippingAddress,
//   paymentMethodName, subtotal, discountAmount, totalAmount,
//   paymentStatus, orderStatus, salesChannel, cancellationReason, createdAt, itemPreviews[], itemsCount
// API show: + items[] and shipment
// ─────────────────────────────────────────────────────────────────────────────
function formatShippingAddress(address: unknown): string {
  if (typeof address === 'string') return address.trim();
  if (!address || typeof address !== 'object' || Array.isArray(address)) return '';

  const parts = address as Record<string, unknown>;
  return [parts.addressLine1 ?? parts.address, parts.addressLine2, parts.city, parts.postalCode, parts.country]
    .filter((part): part is string | number => typeof part === 'string' || typeof part === 'number')
    .map((part) => String(part).trim())
    .filter(Boolean)
    .join('، ');
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function formatBranch(branch: any): string | undefined {
  return branch ? [branch.nameAr, branch.addressAr].filter(Boolean).map(String).join(' — ') : undefined
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapOrder(raw: any): Order {
  const mappedStatus = _mapOrderStatus(str(raw.orderStatus ?? raw.status ?? 'pending'));

  return {
    id: str(raw.id),
    orderNumber: str(raw.orderNumber),
    customerName: str(raw.clientName ?? raw.customerName ?? ''),
    customerId: str(raw.clientId ?? raw.customerId ?? ''),
    customerPhone: str(raw.clientPhone ?? raw.customerPhone ?? ''),
    storefrontUrl: str(raw.storefrontUrl ?? ''),
    items: arr<OrderItem>(raw.items).map(mapOrderItem),
    itemPreviews: Array.isArray(raw.itemPreviews) ? raw.itemPreviews.map(mapOrderItem) : undefined,
    subtotal: num(raw.subtotal),
    tax: num(raw.taxAmount ?? raw.tax),
    shippingCost: num(raw.shippingAmount ?? raw.shippingCost ?? 0),
    discount: num(raw.discountAmount ?? raw.discount ?? 0),
    total: num(raw.totalAmount ?? raw.total),
    walletAmount: num(raw.walletAmount ?? 0),
    amountDue: raw.amountDue == null ? undefined : num(raw.amountDue),
    status: mappedStatus,
    previousStatus: raw.previousStatus ? _mapOrderStatus(str(raw.previousStatus)) : undefined,
    paymentStatus: (raw.paymentStatus ?? 'pending') as Order['paymentStatus'],
    paymentMethod: str(raw.paymentMethodName ?? raw.paymentMethod ?? ''),
    fulfillmentMethod: (['shipping', 'pickup', 'digital'] as const).find((m) => m === raw.fulfillmentMethod) ?? 'shipping',
    pickupBranch: formatBranch(raw.pickupBranch),
    deliveryGroups: Array.isArray(raw.deliveryGroups)
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ? raw.deliveryGroups.map((group: any): DeliveryGroup => ({
          code: group.code === 'sim' ? 'sim' : 'shipping',
          method: group.method ?? null,
          fee: num(group.fee ?? 0),
          status: _mapOrderStatus(str(group.status)),
          pickupBranch: formatBranch(group.pickupBranch),
        }))
      : undefined,
    simDelivery: (['local_delivery', 'nationwide_shipping', 'branch_pickup', 'esim'] as const).find((m) => m === raw.simDelivery?.method)
      ? {
          method: raw.simDelivery.method,
          city: raw.simDelivery.city ? str(raw.simDelivery.city) : undefined,
          questionAnswer: raw.simDelivery.questionAnswer === 'yes' || raw.simDelivery.questionAnswer === 'no' ? raw.simDelivery.questionAnswer : undefined,
          policyVersion: raw.simDelivery.policyVersion == null ? undefined : num(raw.simDelivery.policyVersion),
          policyAcceptedAt: raw.simDelivery.policyAcceptedAt ? new Date(raw.simDelivery.policyAcceptedAt) : undefined,
          fee: raw.simDelivery.fee == null ? undefined : num(raw.simDelivery.fee),
        }
      : undefined,
    shippingAddress: formatShippingAddress(raw.shippingAddress),
    notes: raw.notes ? str(raw.notes) : undefined,
    trackingNumber: str(raw.shipment?.trackingNumber ?? raw.trackingNumber) || undefined,
    itemsCount: num(raw.itemsCount ?? arr(raw.items).length),
    date: new Date(raw.createdAt ?? Date.now()),
    createdAt: new Date(raw.createdAt ?? Date.now()),
    updatedAt: new Date(raw.updatedAt ?? raw.createdAt ?? Date.now()),
    tabbyPlan: raw.tabbyPlan ? {
      count: optionalAmount(raw.tabbyPlan.count),
      installmentAmount: optionalAmount(raw.tabbyPlan.installmentAmount),
      downpayment: optionalAmount(raw.tabbyPlan.downpayment),
    } : undefined,
    paymentMethodCode: raw.paymentMethodCode ? str(raw.paymentMethodCode) : undefined,
    paymentGateway: raw.paymentGateway ? str(raw.paymentGateway) : null,
    gatewayRefundAmount: raw.gatewayRefundAmount == null ? undefined : num(raw.gatewayRefundAmount),
    paymentException: raw.paymentException ? str(raw.paymentException) : null,
    shipment: raw.shipment
      ? {
          canCancel: raw.shipment.canCancel === true,
          otoShipmentId: raw.shipment.otoShipmentId ? str(raw.shipment.otoShipmentId) : undefined,
          trackingNumber: raw.shipment.trackingNumber ? str(raw.shipment.trackingNumber) : undefined,
          carrier: raw.shipment.carrier ? str(raw.shipment.carrier) : undefined,
          trackingUrl: raw.shipment.trackingUrl ? str(raw.shipment.trackingUrl) : undefined,
          labelUrl: raw.shipment.labelUrl ? str(raw.shipment.labelUrl) : undefined,
          otoStatus: raw.shipment.otoStatus ? str(raw.shipment.otoStatus) : undefined,
        }
      : null,
    paymentProofs: Array.isArray(raw.paymentProofs)
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ? raw.paymentProofs.map((proof: any) => ({
          id: str(proof.id),
          originalName: str(proof.originalName),
          mimeType: str(proof.mimeType),
          size: num(proof.size),
          status: str(proof.status),
          createdAt: new Date(proof.createdAt ?? Date.now()),
        }))
      : undefined,
    paymentRefunds: Array.isArray(raw.paymentRefunds)
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ? raw.paymentRefunds.map((refund: any) => ({
          id: str(refund.id),
          amount: num(refund.amount),
          status: (['pending', 'succeeded', 'failed', 'unknown'] as const).find((s) => s === refund.status) ?? 'unknown',
          reason: refund.reason ? str(refund.reason) : undefined,
          failureMessage: refund.failureMessage ? str(refund.failureMessage) : undefined,
          resolvedAt: refund.resolvedAt ? new Date(refund.resolvedAt) : undefined,
          createdAt: new Date(refund.createdAt ?? Date.now()),
        }))
      : undefined,
    events: Array.isArray(raw.events)
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ? raw.events.map((event: any) => ({
          id: str(event.id),
          type: str(event.type),
          actorType: str(event.actorType),
          adminName: event.adminName ? str(event.adminName) : undefined,
          amount: event.amount == null ? undefined : num(event.amount),
          fromStatus: event.fromStatus ? str(event.fromStatus) : undefined,
          toStatus: event.toStatus ? str(event.toStatus) : undefined,
          reason: event.reason ? str(event.reason) : undefined,
          createdAt: new Date(event.createdAt ?? Date.now()),
        }))
      : undefined,
  };
}

function _mapOrderStatus(status: string): Order['status'] {
  const valid: Order['status'][] = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
  if (status === 'confirmed') return 'processing';
  return valid.includes(status as Order['status'])
    ? (status as Order['status'])
    : 'pending';
}

// ─────────────────────────────────────────────────────────────────────────────
// Customer
// API returns: name, phone, email, imageUrl, isActive,
//   totalOrders, walletBalance, createdAt
// ─────────────────────────────────────────────────────────────────────────────
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapCustomer(raw: any): Customer {
  const status: Customer['status'] = bool(raw.isActive) ? 'active' : 'inactive';

  return {
    id: str(raw.id),
    name: str(raw.name),
    email: str(raw.email ?? ''),
    phone: str(raw.phone ?? ''),
    registrationMethod: ['phone', 'email', 'google'].includes(raw.registrationMethod) ? raw.registrationMethod : undefined,
    emailVerified: !!raw.emailVerifiedAt,
    phoneVerified: !!raw.phoneVerifiedAt,
    possibleDuplicate: bool(raw.possibleDuplicate),
    storefrontUrl: str(raw.storefrontUrl ?? ''),
    avatar: raw.imageUrl ? str(raw.imageUrl) : undefined,
    addresses: arr(raw.addresses),
    ordersCount: num(raw.totalOrders ?? raw.ordersCount ?? 0),
    totalSpent: optionalAmount(raw.totalSpent),
    walletBalance: optionalAmount(raw.walletBalance),
    averageOrderValue: num(raw.averageOrderValue ?? 0),
    lastOrderDate: raw.lastOrderDate ? new Date(raw.lastOrderDate) : undefined,
    status,
    notes: raw.notes ? str(raw.notes) : undefined,
    tags: arr<string>(raw.tags),
    createdAt: new Date(raw.createdAt ?? Date.now()),
    updatedAt: new Date(raw.updatedAt ?? raw.createdAt ?? Date.now()),
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Category
// API returns: nameAr, nameEn, imageUrl, parentId, isActive,
//   displayOrder, children
// ─────────────────────────────────────────────────────────────────────────────
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapCategory(raw: any): Category & { isActive: boolean; iconType: 'phone' | 'file' } {
  return {
    id: str(raw.id),
    name: str(raw.nameAr) || str(raw.nameEn) || str(raw.name) || '',
    nameAr: str(raw.nameAr),
    nameEn: str(raw.nameEn),
    parentId: raw.parentId == null ? null : str(raw.parentId),
    description: str(raw.description ?? ''),
    image: str(raw.imageUrl ?? raw.image ?? ''),
    order: num(raw.displayOrder ?? raw.order ?? 0),
    productsCount: num(raw.productsCount ?? 0),
    createdAt: new Date(raw.createdAt ?? Date.now()),
    isActive: bool(raw.isActive ?? true),
    iconType: 'file',
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Brand
// API returns: name, logoUrl, (no description/status from list)
// ─────────────────────────────────────────────────────────────────────────────
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapBrand(raw: any): Brand {
  return {
    id: str(raw.id),
    name: str(raw.name),
    nameAr: str(raw.nameAr ?? raw.name),
    nameEn: str(raw.nameEn ?? raw.name),
    displayOrder: num(raw.displayOrder),
    description: raw.description ? str(raw.description) : undefined,
    logo: raw.logoUrl ? str(raw.logoUrl) : raw.logo ? str(raw.logo) : undefined,
    status: bool(raw.isActive ?? true) ? 'active' : 'inactive',
    createdAt: new Date(raw.createdAt ?? Date.now()),
    updatedAt: new Date(raw.updatedAt ?? raw.createdAt ?? Date.now()),
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Review
// API returns: reviewer{name}, product{id,nameEn,nameAr},
//   rating, content, status, reply{id,content,createdAt}, createdAt
// ─────────────────────────────────────────────────────────────────────────────
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapReview(raw: any): Review {
  const reviewer = raw.reviewer ?? {};
  const product = raw.product ?? {};
  const reply = raw.reply ?? null;

  let mappedReply: ReviewReply | undefined;
  if (reply) {
    mappedReply = {
      id: str(reply.id),
      text: str(reply.content ?? reply.text ?? ''),
      repliedBy: str(reply.repliedBy ?? 'الإدارة'),
      repliedAt: new Date(reply.createdAt ?? Date.now()),
    };
  }

  return {
    id: str(raw.id),
    productId: str(product.id ?? raw.productId ?? ''),
    productName:
      str(product.nameAr) || str(product.nameEn) || str(raw.productName) || '',
    productImage: str(raw.productImage ?? product.imageUrl ?? ''),
    customerId: str(reviewer.id ?? raw.customerId ?? ''),
    customerName: str(reviewer.name ?? raw.customerName ?? ''),
    rating: num(raw.rating),
    title: str(raw.title ?? ''),
    comment: str(raw.content ?? raw.comment ?? ''),
    isVerifiedPurchase: bool(raw.isVerifiedPurchase),
    helpful: num(raw.helpful),
    notHelpful: num(raw.notHelpful),
    reply: mappedReply,
    status: (raw.status ?? 'pending') as Review['status'],
    createdAt: new Date(raw.createdAt ?? Date.now()),
    updatedAt: new Date(raw.updatedAt ?? raw.createdAt ?? Date.now()),
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Coupon
// ─────────────────────────────────────────────────────────────────────────────
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapCoupon(raw: any): Coupon {
  const isAct = raw.isActive !== false;
  return {
    id: str(raw.id),
    code: str(raw.code),
    description: raw.description ? str(raw.description) : undefined,
    discountType: raw.type === 'amount' ? 'fixed' : 'percentage',
    discountValue: num(raw.value ?? 0),
    minOrderValue: num(raw.minOrderAmount ?? 0),
    usageLimit: raw.usageLimit ? num(raw.usageLimit) : undefined,
    perClientLimit: raw.perClientLimit ? num(raw.perClientLimit) : undefined,
    usageCount: num(raw.usageCount ?? 0),
    validFrom: raw.startDate ? new Date(raw.startDate) : null,
    validUntil: raw.expireAt ? new Date(raw.expireAt) : null,
    status: isAct ? 'active' : 'inactive',
    createdAt: new Date(raw.createdAt ?? Date.now()),
    updatedAt: new Date(raw.updatedAt ?? raw.createdAt ?? Date.now()),
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Banner
// ─────────────────────────────────────────────────────────────────────────────
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapBanner(raw: any): Banner {
  return {
    id: str(raw.id),
    title: str(raw.title ?? ''),
    image: str(raw.imageUrl ?? raw.image ?? ''),
    placement: str(raw.placement ?? 'home_slider'),
    linkType: raw.linkType ?? (raw.link ? 'url' : null),
    linkId: str(raw.linkId),
    link: str(raw.link ?? raw.url ?? ''),
    order: num(raw.sortOrder),
    status: bool(raw.isActive ?? (raw.status === 'active')) ? 'active' : 'inactive',
    createdAt: new Date(raw.createdAt ?? Date.now()),
    updatedAt: new Date(raw.updatedAt ?? raw.createdAt ?? Date.now()),
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Page Content
// ─────────────────────────────────────────────────────────────────────────────
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapPage(raw: any): PageContent {
  const isAct = bool(raw.isActive ?? raw.visible ?? true);
  return {
    id: str(raw.id),
    title: str(raw.titleAr) || str(raw.titleEn) || str(raw.title) || '',
    titleAr: str(raw.titleAr),
    titleEn: str(raw.titleEn),
    subtitle: raw.subtitle ? str(raw.subtitle) : 'صفحة تعريفية',
    slug: str(raw.slug),
    content: str(raw.contentAr) || str(raw.contentEn) || str(raw.content) || '',
    contentAr: str(raw.contentAr),
    contentEn: str(raw.contentEn),
    visible: isAct,
    sortOrder: num(raw.sortOrder ?? raw.order ?? 0),
    status: isAct ? 'published' : 'draft',
    updatedAt: new Date(raw.updatedAt ?? Date.now()),
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Notification
// API: title, content (not message)
// ─────────────────────────────────────────────────────────────────────────────
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapNotification(raw: any): Notification {
  return {
    id: str(raw.id),
    title: str(raw.title),
    message: str(raw.content ?? raw.message ?? ''),
    type: (raw.type ?? 'push') as Notification['type'],
    status: (raw.status ?? 'active') as Notification['status'],
    scheduledAt: raw.scheduledAt ? new Date(raw.scheduledAt) : undefined,
    createdAt: new Date(raw.createdAt ?? Date.now()),
    updatedAt: new Date(raw.updatedAt ?? raw.createdAt ?? Date.now()),
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Dashboard Stats
// API: { orders:{active_count, total_revenue, pending_count},
//        clients:{active_count}, inventory:{total_quantity},
//        sales_breakdown:{by_product[], by_category[]},
//        conversion_rate, recent_orders[] }
// ─────────────────────────────────────────────────────────────────────────────
export interface RevenueHistory {
  asOf: string;
  hours: Record<number, number>;
  days: Record<string, number>;
}

export interface LowStockItem {
  id: string;
  name: string;
  remaining: number;
}

export interface DashboardStats {
  totalOrders: number;
  pendingOrders: number;
  totalRevenue: number;
  activeClients: number;
  totalInventory: number;
  conversionRate: number;
  recentOrders: Order[];
  revenueHistory?: RevenueHistory;
  lowStock?: LowStockItem[];
  salesByProduct: Array<{
    productId: string;
    productName: string;
    orderCount: number;
    revenue: number;
  }>;
  salesByCategory: Array<{
    categoryId: string;
    categoryName: string;
    orderCount: number;
    revenue: number;
  }>;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapDashboardStats(raw: any): DashboardStats {
  const orders = raw.orders ?? {};
  const clients = raw.clients ?? {};
  const inventory = raw.inventory ?? {};
  const salesBreakdown = raw.salesBreakdown ?? {};

  type RecentOrder = Record<string, unknown> & { client?: { name?: string; id?: number }; createdAt?: string }
  const recentOrders: Order[] = arr<RecentOrder>(raw.recentOrders).map((o) => ({
    id: str(o.id),
    orderNumber: str(o.orderNumber ?? `#${o.id}`),
    customerName: str(o.client?.name ?? o.clientName ?? ''),
    customerId: str(o.client?.id ?? o.clientId ?? ''),
    items: [],
    subtotal: 0,
    tax: 0,
    shippingCost: 0,
    discount: 0,
    total: num(o.total ?? o.totalAmount ?? 0),
    status: _mapOrderStatus(str(o.status ?? o.orderStatus ?? 'pending')),
    paymentStatus: 'pending' as Order['paymentStatus'],
    paymentMethod: '',
    shippingAddress: '',
    itemsCount: 0,
    date: new Date(o.createdAt ?? Date.now()),
    createdAt: new Date(o.createdAt ?? Date.now()),
    updatedAt: new Date(o.createdAt ?? Date.now()),
  }));

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const salesByProduct = arr<any>(salesBreakdown.byProduct).map((p: any) => ({
    productId: str(p.productId),
    productName:
      (p.productName && typeof p.productName === 'object'
        ? str(p.productName.ar) || str(p.productName.en)
        : str(p.productName)) || '',
    orderCount: num(p.orderCount),
    revenue: num(p.revenue),
  }));

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const salesByCategory = arr<any>(salesBreakdown.byCategory).map((c: any) => ({
    categoryId: str(c.categoryId),
    categoryName:
      (c.categoryName && typeof c.categoryName === 'object'
        ? str(c.categoryName.ar) || str(c.categoryName.en)
        : str(c.categoryName)) || '',
    orderCount: num(c.orderCount),
    revenue: num(c.revenue),
  }));

  return {
    totalOrders: num(orders.activeCount ?? 0),
    pendingOrders: num(orders.pendingCount ?? 0),
    totalRevenue: num(orders.totalRevenue ?? 0),
    activeClients: num(clients.activeCount ?? 0),
    totalInventory: num(inventory.totalQuantity ?? 0),
    conversionRate: num(raw.conversionRate ?? 0),
    recentOrders,
    revenueHistory: raw.revenueHistory?.asOf ? raw.revenueHistory : undefined,
    lowStock: Array.isArray(raw.lowStock) ? arr<LowStockItem>(raw.lowStock).map((item) => ({
      id: str(item.id),
      name: str(item.name),
      remaining: num(item.remaining),
    })) : undefined,
    salesByProduct,
    salesByCategory,
  };
}
