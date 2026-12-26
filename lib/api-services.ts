import { apiRequest, ApiResponseEnvelope } from './api-client';
import {
  mapProduct,
  mapOrder,
  mapCustomer,
  mapCategory,
  mapBrand,
  mapReview,
  mapCoupon,
  mapBanner,
  mapNotification,
  mapPage,
  mapDashboardStats,
  type DashboardStats,
} from './api-mappers';
import type {
  Product,
  Order,
  Customer,
  Coupon,
  Review,
  Category,
  Term,
  Banner,
  PageContent,
  Notification,
  Brand
} from '@/types';

/**
 * Fetch every page of a paginated admin collection (the API caps per_page at 100).
 * Returns the first page's envelope with `data` holding the rows of all pages.
 */
async function fetchAllPages(path: string): Promise<ApiResponseEnvelope<unknown[]>> {
  const separator = path.includes('?') ? '&' : '?';
  const first = await apiRequest<unknown[]>(`${path}${separator}page=1`);
  const rows = Array.isArray(first.data) ? [...first.data] : [];
  const lastPage = first.meta?.lastPage ?? 1;

  for (let page = 2; page <= lastPage; page++) {
    const next = await apiRequest<unknown[]>(`${path}${separator}page=${page}`);
    if (Array.isArray(next.data)) rows.push(...next.data);
  }

  return { ...first, data: rows };
}

export interface OldStoreImportReport {
  brands: { created: number; skipped: number };
  categories: { created: number; skipped: number };
  products: { created: number; skipped: number; errors: number };
  options: { created: number; skipped: number; errors: number };
  parse: { skippedRows: number; errorRows: number };
  errorDetails: unknown[];
  skippedDetails: unknown[];
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. PRODUCT SERVICE
// ─────────────────────────────────────────────────────────────────────────────
export const ProductService = {
  async getPage(
    filters: { page: number; search?: string; status?: string; sort?: string; direction?: 'asc' | 'desc' },
    signal: AbortSignal,
  ): Promise<ApiResponseEnvelope<Product[]>> {
    const params = new URLSearchParams({ page: String(filters.page), per_page: '10' });
    if (filters.search) params.set('search', filters.search);
    if (filters.status) params.set('status', filters.status);
    if (filters.sort) params.set('sort', filters.sort);
    if (filters.direction) params.set('direction', filters.direction);
    const res = await apiRequest<unknown[]>(`/products?${params}`, { signal });
    return {
      ...res,
      data: Array.isArray(res.data) ? res.data.map(mapProduct) : [],
    };
  },

  async getById(id: string, signal?: AbortSignal): Promise<ApiResponseEnvelope<Product>> {
    const res = await apiRequest<unknown>(`/products/${id}`, { signal });
    return { ...res, data: res.data ? mapProduct(res.data) : undefined };
  },

  /**
   * Create a product.
   * The api-client automatically converts camelCase keys → snake_case.
   * Expected backend fields: name_ar, name_en, base_price, quantity, description, sku, etc.
   */
  async create(payload: Partial<Product> | FormData): Promise<ApiResponseEnvelope<Product>> {
    const res = await apiRequest<unknown>('/products', {
      method: 'POST',
      body: payload instanceof FormData ? payload : JSON.stringify(payload),
    });
    return { ...res, data: res.data ? mapProduct(res.data) : undefined };
  },

  async update(id: string, payload: Partial<Product> & { activeOnApp?: boolean; activeOnWebsite?: boolean } | FormData): Promise<ApiResponseEnvelope<Product>> {
    const res = await apiRequest<unknown>(`/products/${id}`, {
      method: payload instanceof FormData ? 'POST' : 'PUT',
      body: payload instanceof FormData ? payload : JSON.stringify(payload),
    });
    return { ...res, data: res.data ? mapProduct(res.data) : undefined };
  },

  async saveFromEditor(payload: FormData, id?: string): Promise<Product> {
    if (id) payload.set('_method', 'PUT');
    const path = id ? `/products/${id}/editor` : '/products/editor';
    const response = await apiRequest<unknown>(path, { method: 'POST', body: payload });
    const product = response.data ? mapProduct(response.data) : undefined;
    if (!response.success || !product?.id || (id && product.id !== id)) {
      throw new Error(response.message || 'تعذّر تأكيد حفظ المنتج');
    }
    return product;
  },

  async delete(id: string): Promise<ApiResponseEnvelope<void>> {
    return apiRequest<void>(`/products/${id}`, { method: 'DELETE' });
  },

  /**
   * Bulk-import products from a CSV / XLSX file.
   * POST /products/import — multipart/form-data with field name "file".
   * Returns: { created, updated, errors, skipped_rows, error_details }
   */
  async importProducts(file: File): Promise<ApiResponseEnvelope<{
    created: number;
    updated: number;
    errors: number;
    skipped_rows: number;
    error_details: unknown[];
  }>> {
    const form = new FormData();
    form.append('file', file);
    return apiRequest(`/products/import`, { method: 'POST', body: form });
  },

  /**
   * Import a Salla (old store) products export.
   * POST /import/old-store — creates missing brands, categories, products and options.
   */
  async importOldStore(file: File): Promise<ApiResponseEnvelope<OldStoreImportReport>> {
    const form = new FormData();
    form.append('file', file);
    return apiRequest(`/import/old-store`, { method: 'POST', body: form });
  },

  // ── Sub-entity: Badges ──────────────────────────────────────────────────────
  async createBadge(
    productId: string,
    payload: { label_ar: string; label_en: string; color?: string }
  ): Promise<ApiResponseEnvelope<unknown>> {
    return apiRequest<unknown>(`/products/${productId}/badges`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async deleteBadge(badgeId: string): Promise<ApiResponseEnvelope<void>> {
    return apiRequest<void>(`/badges/${badgeId}`, { method: 'DELETE' });
  },

  // ── Sub-entity: Highlights ──────────────────────────────────────────────────
  async createHighlight(
    productId: string,
    payload: { text_ar: string; text_en: string; sort_order: number }
  ): Promise<ApiResponseEnvelope<unknown>> {
    return apiRequest<unknown>(`/products/${productId}/highlights`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async deleteHighlight(highlightId: string): Promise<ApiResponseEnvelope<void>> {
    return apiRequest<void>(`/highlights/${highlightId}`, { method: 'DELETE' });
  },

  // ── Sub-entity: Options (Variants) ─────────────────────────────────────────
  async createOption(
    productId: string,
    payload: { name: string; price: number; quantity?: number; sku?: string; cost_price?: number }
  ): Promise<ApiResponseEnvelope<unknown>> {
    return apiRequest<unknown>(`/products/${productId}/options`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async deleteOption(optionId: string): Promise<ApiResponseEnvelope<void>> {
    return apiRequest<void>(`/options/${optionId}`, { method: 'DELETE' });
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// 2. ORDER SERVICE
// ─────────────────────────────────────────────────────────────────────────────
export const OrderService = {
  async getAll(params?: {
    status?: string;
    search?: string;
    paymentMethod?: string;
    salesChannel?: string;
    dateFrom?: string;
    dateTo?: string;
    page?: number;
    perPage?: number;
  }, signal?: AbortSignal): Promise<ApiResponseEnvelope<Order[]>> {
    const query = new URLSearchParams();
    if (params?.status) query.set('status', params.status === 'processing' ? 'confirmed' : params.status);
    if (params?.search) query.set('search', params.search);
    if (params?.paymentMethod) query.set('payment_method', params.paymentMethod);
    if (params?.salesChannel) query.set('sales_channel', params.salesChannel);
    if (params?.dateFrom) query.set('date_from', params.dateFrom);
    if (params?.dateTo) query.set('date_to', params.dateTo);
    if (params?.page) query.set('page', String(params.page));
    if (params?.perPage) query.set('per_page', String(params.perPage));
    const qs = query.toString();
    const res = await apiRequest<unknown[]>(qs ? `/orders?${qs}` : '/orders', { signal });
    return {
      ...res,
      data: Array.isArray(res.data) ? res.data.map(mapOrder) : [],
    };
  },

  async getById(id: string, signal?: AbortSignal): Promise<ApiResponseEnvelope<Order>> {
    const res = await apiRequest<unknown>(`/orders/${id}`, { signal });
    return { ...res, data: res.data ? mapOrder(res.data) : undefined };
  },

  /**
   * Update order status.
   * @param cancellationReason — required by backend when status = 'cancelled'
   */
  async revertStatus(id: string) {
    return apiRequest<unknown>(`/orders/${id}/revert`, { method: 'POST' });
  },

  async updateStatus(
    id: string,
    status: string,
    cancellationReason?: string,
    shipment?: { carrier: string; trackingNumber: string; trackingUrl: string | null }
  ): Promise<ApiResponseEnvelope<Order>> {
    const backendStatus = status === 'processing' ? 'confirmed' : status;
    const body: Record<string, unknown> = { status: backendStatus };
    if (shipment) body.shipment = shipment;
    if (cancellationReason) {
      body.cancellationReason = cancellationReason;
    }
    const res = await apiRequest<unknown>(`/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
    return { ...res, data: res.data ? mapOrder(res.data) : undefined };
  },

  /**
   * Update payment status.
   * PATCH /orders/{id}/payment-status
   */
  async updatePaymentStatus(
    id: string,
    paymentStatus: 'pending' | 'paid' | 'failed' | 'refunded',
    reason: string
  ): Promise<ApiResponseEnvelope<Order>> {
    const res = await apiRequest<unknown>(`/orders/${id}/payment-status`, {
      method: 'PATCH',
      body: JSON.stringify({ paymentStatus, reason }),
    });
    return { ...res, data: res.data ? mapOrder(res.data) : undefined };
  },

  /**
   * Bank-transfer review outcome (finance). The reason is shown to the customer.
   * POST /orders/{id}/bank-transfer-review
   */
  async reviewBankTransfer(
    id: string,
    decision: 'approve' | 'reject',
    reason: string
  ): Promise<ApiResponseEnvelope<Order>> {
    const res = await apiRequest<unknown>(`/orders/${id}/bank-transfer-review`, {
      method: 'POST',
      body: JSON.stringify({ decision, reason }),
    });
    return { ...res, data: res.data ? mapOrder(res.data) : undefined };
  },

  /** Customer-visible tracking. PUT /orders/{id}/shipment */
  async updateShipment(
    id: string,
    payload: { carrier: string | null; trackingNumber: string | null; trackingUrl: string | null }
  ): Promise<ApiResponseEnvelope<unknown>> {
    return apiRequest<unknown>(`/orders/${id}/shipment`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  /**
   * A bank-transfer receipt, fetched with the admin token (the file is never public).
   * GET /orders/{id}/payment-proofs/{proofId}/file — finance only.
   */
  async getPaymentProofFile(id: string, proofId: string): Promise<Blob> {
    const base = `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/v1/admin`;
    const token = typeof window === 'undefined' ? null : localStorage.getItem('admin_token');
    const response = await fetch(`${base}/orders/${id}/payment-proofs/${proofId}/file`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!response.ok) {
      throw new Error(response.status === 403 ? 'لا تملك صلاحية عرض الإيصال' : `تعذّر تحميل الإيصال (${response.status})`);
    }
    return response.blob();
  },

  /** Cancel the OTO shipment. DELETE /orders/{id}/shipment */
  async cancelShipment(id: string): Promise<ApiResponseEnvelope<unknown>> {
    return apiRequest<unknown>(`/orders/${id}/shipment`, { method: 'DELETE' });
  },

  /**
   * Refund through the payment provider (finance). Omit amount for the full
   * remaining balance. POST /orders/{id}/refund
   */
  async refund(id: string, amount?: number, reason?: string): Promise<ApiResponseEnvelope<{ refundedAmount: number; totalRefunded: number }>> {
    return apiRequest<{ refundedAmount: number; totalRefunded: number }>(`/orders/${id}/refund`, {
      method: 'POST',
      body: JSON.stringify({ ...(amount ? { amount } : {}), ...(reason ? { reason } : {}) }),
    });
  },

  /**
   * Record what the gateway's own records show for a refund attempt left
   * pending/unknown (finance). POST /orders/{id}/refunds/{refundId}/resolve
   */
  async resolveRefund(id: string, refundId: string, outcome: 'succeeded' | 'failed', note: string): Promise<ApiResponseEnvelope<unknown>> {
    return apiRequest<unknown>(`/orders/${id}/refunds/${refundId}/resolve`, {
      method: 'POST',
      body: JSON.stringify({ outcome, note }),
    });
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// 3. CLIENT/CUSTOMER SERVICE
// ─────────────────────────────────────────────────────────────────────────────
export const ClientService = {
  async getAll(params?: { page?: number; perPage?: number; search?: string; duplicates?: boolean } | number, signal?: AbortSignal): Promise<ApiResponseEnvelope<Customer[]>> {
    const options = typeof params === 'number' ? { perPage: params } : params;
    const query = new URLSearchParams();
    if (options?.search) query.set('search', options.search);
    if (options?.page) query.set('page', String(options.page));
    if (options?.perPage) query.set('per_page', String(options.perPage));
    if (options?.duplicates) query.set('duplicates', '1');
    const qs = query.toString();
    const res = await apiRequest<unknown[]>(qs ? `/clients?${qs}` : '/clients', { signal });
    return {
      ...res,
      data: Array.isArray(res.data) ? res.data.map(mapCustomer) : [],
    };
  },

  async getById(id: string): Promise<ApiResponseEnvelope<Customer>> {
    const res = await apiRequest<unknown>(`/clients/${id}`);
    return { ...res, data: res.data ? mapCustomer(res.data) : undefined };
  },

  async update(
    id: string,
    payload: Partial<Customer>
  ): Promise<ApiResponseEnvelope<Customer>> {
    const res = await apiRequest<unknown>(`/clients/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return { ...res, data: res.data ? mapCustomer(res.data) : undefined };
  },

  async toggleActive(id: string): Promise<ApiResponseEnvelope<Customer>> {
    const res = await apiRequest<unknown>(`/clients/${id}/toggle-active`, {
      method: 'PATCH',
    });
    return { ...res, data: res.data ? mapCustomer(res.data) : undefined };
  },

  /**
   * Fetch a client's order history.
   * GET /clients/{id}/orders
   */
  async getClientOrders(clientId: string): Promise<ApiResponseEnvelope<Order[]>> {
    const res = await apiRequest<unknown[]>(`/clients/${clientId}/orders`);
    return {
      ...res,
      data: Array.isArray(res.data) ? res.data.map(mapOrder) : [],
    };
  },

  /**
   * ⚠️ NOTE: GET /clients/abandoned-carts does NOT exist on backend.
   * This stub throws a clear error so the UI can handle it gracefully.
   */
  async getAbandonedCarts(): Promise<ApiResponseEnvelope<unknown[]>> {
    throw new Error(
      'نقطة نهاية السلات المتروكة غير متوفرة في الخادم حالياً. يرجى التواصل مع الفريق التقني.'
    );
  },

  async manualWalletTransaction(
    clientId: string,
    payload: { amount: number; type: 'credit' | 'debit'; reason: string }
  ): Promise<ApiResponseEnvelope<void>> {
    return apiRequest<void>(`/clients/${clientId}/wallet`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// 4. COUPON SERVICE
// ─────────────────────────────────────────────────────────────────────────────
function couponPayload(payload: Partial<Coupon>) {
  return {
    code: payload.code,
    type: payload.discountType === 'fixed' ? 'amount' : payload.discountType,
    value: payload.discountValue,
    minOrderAmount: payload.minOrderValue,
    usageLimit: payload.usageLimit,
    perClientLimit: payload.perClientLimit,
    isActive: payload.status === undefined ? undefined : payload.status === 'active',
    startDate: payload.validFrom instanceof Date ? payload.validFrom.toISOString().slice(0, 10) : payload.validFrom,
    expireAt: payload.validUntil instanceof Date ? payload.validUntil.toISOString() : payload.validUntil,
  };
}

export const CouponService = {
  async getAll(page = 1, signal?: AbortSignal): Promise<ApiResponseEnvelope<Coupon[]>> {
    const res = await apiRequest<unknown[]>(`/discount-codes?page=${page}&per_page=10`, { signal });
    return {
      ...res,
      data: Array.isArray(res.data) ? res.data.map(mapCoupon) : [],
    };
  },

  async create(payload: Partial<Coupon>): Promise<ApiResponseEnvelope<Coupon>> {
    const res = await apiRequest<unknown>('/discount-codes', {
      method: 'POST',
      body: JSON.stringify(couponPayload(payload)),
    });
    return { ...res, data: res.data ? mapCoupon(res.data) : undefined };
  },

  async update(id: string, payload: Partial<Coupon>): Promise<ApiResponseEnvelope<Coupon>> {
    const res = await apiRequest<unknown>(`/discount-codes/${id}`, {
      method: 'PUT',
      body: JSON.stringify(couponPayload(payload)),
    });
    return { ...res, data: res.data ? mapCoupon(res.data) : undefined };
  },

  async delete(id: string): Promise<ApiResponseEnvelope<void>> {
    return apiRequest<void>(`/discount-codes/${id}`, { method: 'DELETE' });
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// 5. REVIEW SERVICE
// ─────────────────────────────────────────────────────────────────────────────
export const ReviewService = {
  async getAll(params?: {
    status?: 'pending' | 'approved' | 'rejected';
    page?: number;
    perPage?: number;
  }, signal?: AbortSignal): Promise<ApiResponseEnvelope<Review[]>> {
    const query = new URLSearchParams();
    if (params?.status) query.set('status', params.status);
    if (params?.page) query.set('page', String(params.page));
    if (params?.perPage) query.set('per_page', String(params.perPage));
    const qs = query.toString();
    const res = await apiRequest<unknown[]>(qs ? `/reviews?${qs}` : '/reviews', { signal });
    return {
      ...res,
      data: Array.isArray(res.data) ? res.data.map(mapReview) : [],
    };
  },

  /**
   * ✅ FIX: Backend expects { content } not { reply }
   * POST /reviews/{id}/reply
   */
  async reply(reviewId: string, replyText: string): Promise<ApiResponseEnvelope<void>> {
    return apiRequest<void>(`/reviews/${reviewId}/reply`, {
      method: 'POST',
      body: JSON.stringify({ content: replyText }), // ✅ was: { reply: replyText }
    });
  },

  /**
   * Approve or reject a review.
   * PUT /reviews/{id}
   */
  async update(
    reviewId: string,
    status: 'approved' | 'rejected'
  ): Promise<ApiResponseEnvelope<void>> {
    return apiRequest<void>(`/reviews/${reviewId}`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
  },

};

// ─────────────────────────────────────────────────────────────────────────────
// 6. CATEGORIES SERVICE
// ─────────────────────────────────────────────────────────────────────────────
export const CategoryService = {
  async reorder(ids: string[]): Promise<ApiResponseEnvelope<void>> {
    return apiRequest<void>('/categories/reorder', { method: 'PUT', body: JSON.stringify({ ids }) });
  },

  async getAll(): Promise<ApiResponseEnvelope<ReturnType<typeof mapCategory>[]>> {
    const res = await fetchAllPages('/categories?per_page=100');
    return {
      ...res,
      data: Array.isArray(res.data) ? res.data.map(mapCategory) : [],
    };
  },

  async create(payload: FormData | Partial<Category>): Promise<ApiResponseEnvelope<Category>> {
    let body: string | FormData;
    if (payload instanceof FormData) {
      body = payload;
    } else {
      body = JSON.stringify({
        ...payload,
        nameAr: payload.name,
        nameEn: payload.name,
        descriptionAr: payload.description,
        descriptionEn: payload.description,
      });
    }
    const res = await apiRequest<unknown>('/categories', {
      method: 'POST',
      body,
    });
    return { ...res, data: res.data ? mapCategory(res.data) : undefined };
  },

  async update(id: string, payload: FormData | (Partial<Category> & { isActive?: boolean; displayOrder?: number })): Promise<ApiResponseEnvelope<Category>> {
    let body: string | FormData;
    if (payload instanceof FormData) {
      body = payload;
      // PUT requests with file upload inside FormData often need POST with _method=PUT in Laravel
      if (!payload.has('_method')) {
        payload.append('_method', 'PUT');
      }
      const res = await apiRequest<unknown>(`/categories/${id}`, {
        method: 'POST',
        body,
      });
      return { ...res, data: res.data ? mapCategory(res.data) : undefined };
    } else {
      body = JSON.stringify({
        ...payload,
        nameAr: payload.name,
        nameEn: payload.name,
        descriptionAr: payload.description,
        descriptionEn: payload.description,
      });
      const res = await apiRequest<unknown>(`/categories/${id}`, {
        method: 'PUT',
        body,
      });
      return { ...res, data: res.data ? mapCategory(res.data) : undefined };
    }
  },

  async delete(id: string): Promise<ApiResponseEnvelope<void>> {
    return apiRequest<void>(`/categories/${id}`, { method: 'DELETE' });
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// 7. BRAND SERVICE
// ─────────────────────────────────────────────────────────────────────────────
export interface BrandWrite {
  name: string;
  /** Null shows `name`. */
  nameAr: string | null;
  nameEn: string | null;
  displayOrder: number;
}

export const BrandService = {
  async getAll(): Promise<ApiResponseEnvelope<Brand[]>> {
    const res = await fetchAllPages('/brands?per_page=100');
    return {
      ...res,
      data: Array.isArray(res.data) ? res.data.map(mapBrand) : [],
    };
  },

  async create(payload: BrandWrite): Promise<ApiResponseEnvelope<Brand>> {
    const res = await apiRequest<unknown>('/brands', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return { ...res, data: res.data ? mapBrand(res.data) : undefined };
  },

  async update(id: string, payload: BrandWrite): Promise<ApiResponseEnvelope<Brand>> {
    const res = await apiRequest<unknown>(`/brands/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return { ...res, data: res.data ? mapBrand(res.data) : undefined };
  },

  async delete(id: string): Promise<ApiResponseEnvelope<void>> {
    return apiRequest<void>(`/brands/${id}`, { method: 'DELETE' });
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// 8. SETTINGS SERVICE
// ─────────────────────────────────────────────────────────────────────────────
//
// ⚠️  IMPORTANT: The backend has NO unified GET/PUT /settings endpoint.
// There are 4 separate GET + PUT endpoints:
//   GET/PUT /settings/wallet
//   GET/PUT /settings/tax
//   GET/PUT /settings/store-brand
//   GET/PUT /settings/oto
//   GET/PUT /settings/bank-transfer
//
// Payment methods have their own endpoint (PaymentMethodService in storefront-service.ts).
// ⚠️  IMPORTANT: There is NO /settings/shipping-zones endpoint — shipping zones are not
// implemented.
//
interface OtoSettings {
  shippingAddress: string;
  hasApiKey: boolean;
  hasWebhookSecret: boolean;
  pickupLocationCode: string | null;
  createShipment: boolean;
}

export const SettingsService = {
  // ── Wallet ──────────────────────────────────────────────────
  /** GET /settings/wallet → { id: number, is_active: boolean } */
  async getWalletSettings(): Promise<ApiResponseEnvelope<{ id: number; isActive: boolean }>> {
    return apiRequest<{ id: number; isActive: boolean }>('/settings/wallet');
  },

  /**
   * ✅ FIX: Backend requires PUT (not PATCH) + body { is_active: boolean }
   * PUT /settings/wallet
   */
  async updateWallet(isActive: boolean): Promise<ApiResponseEnvelope<void>> {
    return apiRequest<void>('/settings/wallet', {
      method: 'PUT',
      body: JSON.stringify({ isActive }), // api-client converts → is_active
    });
  },

  // ── Tax ─────────────────────────────────────────────────────
  /** GET /settings/tax */
  async getTaxSettings(): Promise<
    ApiResponseEnvelope<{
      taxNumber: string | null;
      showInOrders: boolean;
      percentage: number;
    }>
  > {
    return apiRequest<{
      taxNumber: string | null;
      showInOrders: boolean;
      percentage: number;
    }>('/settings/tax');
  },

  /**
   * ✅ FIX: Backend expects { tax_number, show_in_orders, percentage }
   * Old code sent { tax_rate } → 422 every time
   * PUT /settings/tax
   */
  async updateTax(payload: {
    taxNumber?: string | null;
    showInOrders: boolean;
    percentage: number;
  }): Promise<ApiResponseEnvelope<void>> {
    return apiRequest<void>('/settings/tax', {
      method: 'PUT',
      body: JSON.stringify(payload), // api-client converts camelCase → snake_case
    });
  },

  // ── Store Brand ─────────────────────────────────────────────
  /** GET /settings/store-brand → { id, name, logo_url, meta_description, email, phone } */
  async getStoreBrandSettings(): Promise<
    ApiResponseEnvelope<{
      id: number;
      name: string;
      logoUrl: string | null;
      metaDescription: string | null;
      email: string | null;
      phone: string | null;
    }>
  > {
    return apiRequest<{
      id: number;
      name: string;
      logoUrl: string | null;
      metaDescription: string | null;
      email: string | null;
      phone: string | null;
    }>('/settings/store-brand');
  },

  /**
   * PUT /settings/store-brand
   * ⚠️ Use FormData if uploading a logo file (set body to FormData, not JSON)
   */
  async updateStoreBrand(payload: {
    name?: string;
    logo?: File | null;
    metaDescription?: string | null;
    email?: string | null;
    phone?: string | null;
  }): Promise<ApiResponseEnvelope<void>> {
    // If logo is a File, use multipart/form-data
    if (payload.logo instanceof File) {
      const form = new FormData();
      if (payload.name) form.append('name', payload.name);
      form.append('_method', 'PUT');
      form.append('logo', payload.logo);
      if (payload.metaDescription) form.append('meta_description', payload.metaDescription);
      if (payload.email) form.append('email', payload.email);
      form.append('phone', payload.phone ?? '');
      return apiRequest<void>('/settings/store-brand', {
        method: 'POST',
        body: form,
      });
    }
    return apiRequest<void>('/settings/store-brand', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  // ── OTO ─────────────────────────────────────────────────────
  /** GET /settings/oto */
  async getOtoSettings(): Promise<ApiResponseEnvelope<OtoSettings>> {
    return apiRequest<OtoSettings>('/settings/oto');
  },

  async updateOto(payload: {
    apiKey?: string;
    webhookSecret?: string;
    shippingAddress: string;
    pickupLocationCode: string | null;
    createShipment: boolean;
  }): Promise<ApiResponseEnvelope<OtoSettings>> {
    return apiRequest<OtoSettings>('/settings/oto', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  // ── Bank transfer ───────────────────────────────────────────
  /** GET /settings/bank-transfer → { id, bank_name, account_holder, iban } (all nullable) */
  async getBankTransferSettings(): Promise<
    ApiResponseEnvelope<{ bankName: string | null; accountHolder: string | null; iban: string | null }>
  > {
    return apiRequest<{ bankName: string | null; accountHolder: string | null; iban: string | null }>(
      '/settings/bank-transfer'
    );
  },

  /**
   * PUT /settings/bank-transfer
   * The account shown to customers who choose "تحويل بنكي". The backend strips spaces
   * from the IBAN and rejects anything that isn't a 24-character Saudi IBAN.
   */
  async updateBankTransfer(payload: {
    bankName: string | null;
    accountHolder: string | null;
    iban: string | null;
  }): Promise<ApiResponseEnvelope<void>> {
    return apiRequest<void>('/settings/bank-transfer', {
      method: 'PUT',
      body: JSON.stringify(payload), // api-client converts camelCase → snake_case
    });
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// 9. NOTIFICATION SERVICE
// ─────────────────────────────────────────────────────────────────────────────
//
// ⚠️  Backend only supports: index (GET), store (POST)
// PUT /notifications/{id} and DELETE /notifications/{id} do NOT exist.
// Those methods have been removed.
//
export const NotificationService = {
  async getAll(): Promise<ApiResponseEnvelope<Notification[]>> {
    const res = await apiRequest<unknown[]>('/notifications');
    return {
      ...res,
      data: Array.isArray(res.data) ? res.data.map(mapNotification) : [],
    };
  },

  /**
   * ✅ FIX: Backend expects { title, content } not { title, message }
   * POST /notifications
   */
  async create(payload: {
    title: string;
    message: string; // kept as 'message' in the frontend type for UI compatibility
    type?: string;
    status?: string;
  }): Promise<ApiResponseEnvelope<Notification>> {
    const res = await apiRequest<unknown>('/notifications', {
      method: 'POST',
      body: JSON.stringify({
        title: payload.title,
        content: payload.message, // ✅ map message → content (what backend expects)
      }),
    });
    return { ...res, data: res.data ? mapNotification(res.data) : undefined };
  },

  async createInApp(payload: Record<string, unknown>): Promise<ApiResponseEnvelope<void>> {
    return apiRequest<void>('/in-app-messages', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  // ── Removed (non-existent endpoints) ─────────────────────────
  // update()  → PUT /notifications/{id}    — 404
  // delete()  → DELETE /notifications/{id} — 404
};

// ─────────────────────────────────────────────────────────────────────────────
// 10. BANNER SERVICE
// ─────────────────────────────────────────────────────────────────────────────
export const BannerService = {
  async getAll(): Promise<ApiResponseEnvelope<Banner[]>> {
    const res = await apiRequest<unknown[]>('/banners');
    return {
      ...res,
      data: Array.isArray(res.data) ? res.data.map(mapBanner) : [],
    };
  },

  async reorder(ids: number[], previousIds: number[]): Promise<ApiResponseEnvelope<Banner[]>> {
    const res = await apiRequest<unknown[]>('/banners/reorder', {
      method: 'PUT',
      body: JSON.stringify({ ids, previousIds }),
    });
    return { ...res, data: Array.isArray(res.data) ? res.data.map(mapBanner) : undefined };
  },

  /** Create banner with image file upload (multipart/form-data) */
  async createFormData(fd: FormData): Promise<ApiResponseEnvelope<Banner>> {
    const res = await apiRequest<unknown>('/banners', {
      method: 'POST',
      body: fd,
      // Do NOT set Content-Type — browser sets it with boundary automatically
    });
    return { ...res, data: res.data ? mapBanner(res.data) : undefined };
  },

  /**
   * Update banner with optional image replacement.
   * Uses POST + _method=PUT (Laravel method spoofing) because browsers
   * cannot send multipart/form-data with the PUT verb.
   * The caller must append _method='PUT' to the FormData before calling.
   */
  async updateFormData(id: string, fd: FormData): Promise<ApiResponseEnvelope<Banner>> {
    const res = await apiRequest<unknown>(`/banners/${id}`, {
      method: 'POST',
      body: fd,
    });
    return { ...res, data: res.data ? mapBanner(res.data) : undefined };
  },

  /** Toggle is_active or update sort_order without touching the image (JSON) */
  async update(id: string, payload: Partial<Banner> & { isActive?: boolean }): Promise<ApiResponseEnvelope<Banner>> {
    const res = await apiRequest<unknown>(`/banners/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return { ...res, data: res.data ? mapBanner(res.data) : undefined };
  },

  async delete(id: string): Promise<ApiResponseEnvelope<void>> {
    return apiRequest<void>(`/banners/${id}`, { method: 'DELETE' });
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// 11. PAGE SERVICE
// ─────────────────────────────────────────────────────────────────────────────
type PageWrite = Pick<PageContent, 'titleAr' | 'titleEn' | 'contentAr' | 'contentEn' | 'slug' | 'sortOrder' | 'visible'>;

function pagePayload({ titleAr, titleEn, contentAr, contentEn, slug, sortOrder, visible }: Partial<PageWrite>) {
  return { titleAr, titleEn, contentAr, contentEn, slug, sortOrder, isActive: visible };
}

export const PageService = {
  async getAll(signal?: AbortSignal): Promise<ApiResponseEnvelope<PageContent[]>> {
    const res = await apiRequest<unknown[]>('/pages', { signal });
    return {
      ...res,
      data: Array.isArray(res.data) ? res.data.map(mapPage) : [],
    };
  },

  async create(payload: PageWrite): Promise<ApiResponseEnvelope<PageContent>> {
    const res = await apiRequest<unknown>('/pages', {
      method: 'POST',
      body: JSON.stringify(pagePayload(payload)),
    });
    return { ...res, data: res.data ? mapPage(res.data) : undefined };
  },

  async update(
    id: string,
    payload: Partial<PageWrite>
  ): Promise<ApiResponseEnvelope<PageContent>> {
    const res = await apiRequest<unknown>(`/pages/${id}`, {
      method: 'PUT',
      body: JSON.stringify(pagePayload(payload)),
    });
    return { ...res, data: res.data ? mapPage(res.data) : undefined };
  },

  async delete(id: string): Promise<ApiResponseEnvelope<void>> {
    return apiRequest<void>(`/pages/${id}`, {
      method: 'DELETE',
    });
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// 12. SIDEBAR SERVICE
// ─────────────────────────────────────────────────────────────────────────────
export interface SidebarItem {
  id: number;
  titleAr: string;
  titleEn: string;
  icon: string | null;
  link: string | null;
  sortOrder: number;
  isActive: boolean;
  parentId: number | null;
}

type SidebarUpdate = Partial<Pick<SidebarItem, 'titleAr' | 'titleEn' | 'icon' | 'link' | 'isActive'>>;

export const SidebarService = {
  async getAll(signal?: AbortSignal): Promise<ApiResponseEnvelope<SidebarItem[]>> {
    return apiRequest<SidebarItem[]>('/sidebar-items', { signal });
  },

  async update(id: number, payload: SidebarUpdate): Promise<ApiResponseEnvelope<SidebarItem>> {
    return apiRequest<SidebarItem>(`/sidebar-items/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async reorder(ids: number[]): Promise<ApiResponseEnvelope<SidebarItem[]>> {
    return apiRequest<SidebarItem[]>('/sidebar-items/reorder', {
      method: 'PUT',
      body: JSON.stringify({ ids }),
    });
  },

  async delete(id: number): Promise<ApiResponseEnvelope<void>> {
    return apiRequest<void>(`/sidebar-items/${id}`, {
      method: 'DELETE',
    });
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// 13. TERM SERVICE
// ─────────────────────────────────────────────────────────────────────────────
//
// ⚠️  NOTE: /terms endpoints do NOT exist on the backend. No controller or routes
// have been implemented. All calls below will return 404. The backend team needs
// to add these endpoints if this feature is required.
//
export const TermService = {
  async getAll(): Promise<ApiResponseEnvelope<Term[]>> {
    return apiRequest<Term[]>('/terms');
  },

  async create(payload: Partial<Term>): Promise<ApiResponseEnvelope<Term>> {
    return apiRequest<Term>('/terms', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async update(id: string, payload: Partial<Term>): Promise<ApiResponseEnvelope<Term>> {
    return apiRequest<Term>(`/terms/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async delete(id: string): Promise<ApiResponseEnvelope<void>> {
    return apiRequest<void>(`/terms/${id}`, {
      method: 'DELETE',
    });
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// 14. DASHBOARD SERVICE
// ─────────────────────────────────────────────────────────────────────────────
export const DashboardService = {
  async getStats(signal?: AbortSignal): Promise<ApiResponseEnvelope<DashboardStats>> {
    const res = await apiRequest<unknown>('/dashboard', { signal });
    return {
      ...res,
      data: res.data ? mapDashboardStats(res.data) : undefined,
    };
  },
};
