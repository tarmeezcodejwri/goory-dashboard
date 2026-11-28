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
  Invoice,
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
  async getAll(): Promise<ApiResponseEnvelope<Product[]>> {
    const res = await fetchAllPages('/products?per_page=100');
    return {
      ...res,
      data: Array.isArray(res.data) ? res.data.map(mapProduct) : [],
    };
  },

  async getById(id: string): Promise<ApiResponseEnvelope<Product>> {
    const res = await apiRequest<unknown>(`/products/${id}`);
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

  async update(id: string, payload: Partial<Product> | FormData): Promise<ApiResponseEnvelope<Product>> {
    const res = await apiRequest<unknown>(`/products/${id}`, {
      method: payload instanceof FormData ? 'POST' : 'PUT',
      body: payload instanceof FormData ? payload : JSON.stringify(payload),
    });
    return { ...res, data: res.data ? mapProduct(res.data) : undefined };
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
    dateFrom?: string;
    dateTo?: string;
    perPage?: number;
  }): Promise<ApiResponseEnvelope<Order[]>> {
    const query = new URLSearchParams();
    if (params?.status) query.set('status', params.status);
    if (params?.dateFrom) query.set('date_from', params.dateFrom);
    if (params?.dateTo) query.set('date_to', params.dateTo);
    if (params?.perPage) query.set('per_page', String(params.perPage));
    const qs = query.toString();
    const res = await apiRequest<unknown[]>(qs ? `/orders?${qs}` : '/orders');
    return {
      ...res,
      data: Array.isArray(res.data) ? res.data.map(mapOrder) : [],
    };
  },

  async getById(id: string): Promise<ApiResponseEnvelope<Order>> {
    const res = await apiRequest<unknown>(`/orders/${id}`);
    return { ...res, data: res.data ? mapOrder(res.data) : undefined };
  },

  /**
   * Update order status.
   * @param cancellationReason — required by backend when status = 'cancelled'
   */
  async updateStatus(
    id: string,
    status: string,
    cancellationReason?: string
  ): Promise<ApiResponseEnvelope<Order>> {
    const backendStatus = status === 'processing' ? 'confirmed' : status;
    const body: Record<string, unknown> = { status: backendStatus };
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
    paymentStatus: 'pending' | 'paid' | 'failed' | 'refunded'
  ): Promise<ApiResponseEnvelope<Order>> {
    const res = await apiRequest<unknown>(`/orders/${id}/payment-status`, {
      method: 'PATCH',
      body: JSON.stringify({ paymentStatus }),
    });
    return { ...res, data: res.data ? mapOrder(res.data) : undefined };
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// 3. CLIENT/CUSTOMER SERVICE
// ─────────────────────────────────────────────────────────────────────────────
export const ClientService = {
  async getAll(perPage?: number): Promise<ApiResponseEnvelope<Customer[]>> {
    const qs = perPage ? `?per_page=${perPage}` : '';
    const res = await apiRequest<unknown[]>(`/clients${qs}`);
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
  async getAbandonedCarts(): Promise<ApiResponseEnvelope<any[]>> {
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
export const CouponService = {
  async getAll(): Promise<ApiResponseEnvelope<Coupon[]>> {
    const res = await apiRequest<unknown[]>('/discount-codes');
    return {
      ...res,
      data: Array.isArray(res.data) ? res.data.map(mapCoupon) : [],
    };
  },

  async create(payload: Partial<Coupon>): Promise<ApiResponseEnvelope<Coupon>> {
    const apiPayload = {
      code: payload.code,
      type: payload.discountType === 'fixed' ? 'amount' : 'percentage',
      value: payload.discountValue,
      minOrderAmount: payload.minOrderValue,
      usageLimit: payload.usageLimit,
      isActive: payload.status !== 'inactive',
      startDate: payload.validFrom ? (payload.validFrom instanceof Date ? payload.validFrom.toISOString().split('T')[0] : String(payload.validFrom)) : undefined,
      expireAt: payload.validUntil ? (payload.validUntil instanceof Date ? payload.validUntil.toISOString().split('T')[0] : String(payload.validUntil)) : undefined,
    };
    const res = await apiRequest<unknown>('/discount-codes', {
      method: 'POST',
      body: JSON.stringify(apiPayload),
    });
    return { ...res, data: res.data ? mapCoupon(res.data) : undefined };
  },

  async update(id: string, payload: Partial<Coupon>): Promise<ApiResponseEnvelope<Coupon>> {
    const apiPayload = {
      code: payload.code,
      type: payload.discountType === 'fixed' ? 'amount' : 'percentage',
      value: payload.discountValue,
      minOrderAmount: payload.minOrderValue,
      usageLimit: payload.usageLimit,
      isActive: payload.status !== 'inactive',
      startDate: payload.validFrom ? (payload.validFrom instanceof Date ? payload.validFrom.toISOString().split('T')[0] : String(payload.validFrom)) : undefined,
      expireAt: payload.validUntil ? (payload.validUntil instanceof Date ? payload.validUntil.toISOString().split('T')[0] : String(payload.validUntil)) : undefined,
    };
    const res = await apiRequest<unknown>(`/discount-codes/${id}`, {
      method: 'PUT',
      body: JSON.stringify(apiPayload),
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
    perPage?: number;
  }): Promise<ApiResponseEnvelope<Review[]>> {
    const query = new URLSearchParams();
    if (params?.status) query.set('status', params.status);
    if (params?.perPage) query.set('per_page', String(params.perPage));
    const qs = query.toString();
    const res = await apiRequest<unknown[]>(qs ? `/reviews?${qs}` : '/reviews');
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

  /**
   * ❌ DELETE /reviews/{id} does NOT exist on backend.
   * Backend only supports: index, show, update (no destroy).
   * This throws a clear error so the UI can handle gracefully.
   */
  async delete(_reviewId: string): Promise<ApiResponseEnvelope<void>> {
    throw new Error(
      'حذف التقييمات غير مدعوم في الخادم حالياً. يمكنك رفض التقييم بدلاً من حذفه.'
    );
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// 6. CATEGORIES SERVICE
// ─────────────────────────────────────────────────────────────────────────────
export const CategoryService = {
  async getAll(): Promise<ApiResponseEnvelope<Category[]>> {
    const res = await fetchAllPages('/categories?per_page=100');
    return {
      ...res,
      data: Array.isArray(res.data) ? res.data.map(mapCategory) : [],
    };
  },

  async create(payload: FormData | Partial<Category>): Promise<ApiResponseEnvelope<Category>> {
    let body: any;
    let headers: any = {};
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
      headers,
    });
    return { ...res, data: res.data ? mapCategory(res.data) : undefined };
  },

  async update(id: string, payload: FormData | Partial<Category>): Promise<ApiResponseEnvelope<Category>> {
    let body: any;
    let headers: any = {};
    if (payload instanceof FormData) {
      body = payload;
      // PUT requests with file upload inside FormData often need POST with _method=PUT in Laravel
      if (!payload.has('_method')) {
        payload.append('_method', 'PUT');
      }
      const res = await apiRequest<unknown>(`/categories/${id}`, {
        method: 'POST',
        body,
        headers,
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
        headers,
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
export const BrandService = {
  async getAll(): Promise<ApiResponseEnvelope<Brand[]>> {
    const res = await fetchAllPages('/brands?per_page=100');
    return {
      ...res,
      data: Array.isArray(res.data) ? res.data.map(mapBrand) : [],
    };
  },

  async create(payload: Partial<Brand>): Promise<ApiResponseEnvelope<Brand>> {
    const apiPayload = {
      ...payload,
      nameAr: payload.name,
      nameEn: payload.name,
      descriptionAr: payload.description,
      descriptionEn: payload.description,
    };
    const res = await apiRequest<unknown>('/brands', {
      method: 'POST',
      body: JSON.stringify(apiPayload),
    });
    return { ...res, data: res.data ? mapBrand(res.data) : undefined };
  },

  async update(id: string, payload: Partial<Brand>): Promise<ApiResponseEnvelope<Brand>> {
    const apiPayload = {
      ...payload,
      nameAr: payload.name,
      nameEn: payload.name,
      descriptionAr: payload.description,
      descriptionEn: payload.description,
    };
    const res = await apiRequest<unknown>(`/brands/${id}`, {
      method: 'PUT',
      body: JSON.stringify(apiPayload),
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
//
// ⚠️  IMPORTANT: There are NO /settings/payment-methods or /settings/shipping-zones
// endpoints — payment methods are seeded by the backend, shipping zones are not
// implemented. Those CRUD functions have been removed.
//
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
      form.append('logo', payload.logo);
      if (payload.metaDescription) form.append('meta_description', payload.metaDescription);
      if (payload.email) form.append('email', payload.email);
      if (payload.phone) form.append('phone', payload.phone);
      return apiRequest<void>('/settings/store-brand', {
        method: 'PUT',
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
  async getOtoSettings(): Promise<
    ApiResponseEnvelope<{ apiKey: string; shippingAddress: string }>
  > {
    return apiRequest<{ apiKey: string; shippingAddress: string }>('/settings/oto');
  },

  /** PUT /settings/oto */
  async updateOto(payload: {
    apiKey: string;
    shippingAddress: string;
  }): Promise<ApiResponseEnvelope<void>> {
    return apiRequest<void>('/settings/oto', {
      method: 'PUT',
      body: JSON.stringify(payload),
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
  async update(id: string, payload: Partial<Banner>): Promise<ApiResponseEnvelope<Banner>> {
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
export const PageService = {
  async getAll(): Promise<ApiResponseEnvelope<PageContent[]>> {
    const res = await apiRequest<unknown[]>('/pages');
    return {
      ...res,
      data: Array.isArray(res.data) ? res.data.map(mapPage) : [],
    };
  },

  async create(payload: Partial<PageContent>): Promise<ApiResponseEnvelope<PageContent>> {
    const res = await apiRequest<unknown>('/pages', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return { ...res, data: res.data ? mapPage(res.data) : undefined };
  },

  async update(
    id: string,
    payload: Partial<PageContent>
  ): Promise<ApiResponseEnvelope<PageContent>> {
    const res = await apiRequest<unknown>(`/pages/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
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
export const SidebarService = {
  async getAll(): Promise<ApiResponseEnvelope<any[]>> {
    return apiRequest<any[]>('/sidebar-items');
  },

  async create(payload: any): Promise<ApiResponseEnvelope<any>> {
    return apiRequest<any>('/sidebar-items', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async update(id: string, payload: any): Promise<ApiResponseEnvelope<any>> {
    return apiRequest<any>(`/sidebar-items/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async delete(id: string): Promise<ApiResponseEnvelope<void>> {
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
  async getStats(): Promise<ApiResponseEnvelope<DashboardStats>> {
    const res = await apiRequest<unknown>('/dashboard');
    return {
      ...res,
      data: res.data ? mapDashboardStats(res.data) : undefined,
    };
  },
};
