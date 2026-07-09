import { apiRequest, ApiResponseEnvelope } from './api-client';
import type {
  Product,
  Order,
  Customer,
  Coupon,
  Review,
  Category,
  Term,
  PaymentMethod,
  ShippingZone,
  Invoice,
  SystemSettings,
  Banner,
  PageContent,
  Notification,
  Brand
} from '@/types';

// ─────────────────────────────────────────────────────────────────────────────
// 1. PRODUCT SERVICE
// ─────────────────────────────────────────────────────────────────────────────
export const ProductService = {
  async getAll(): Promise<ApiResponseEnvelope<Product[]>> {
    return apiRequest<Product[]>('/products');
  },

  async getById(id: string): Promise<ApiResponseEnvelope<Product>> {
    return apiRequest<Product>(`/products/${id}`);
  },

  async create(payload: Partial<Product>): Promise<ApiResponseEnvelope<Product>> {
    const apiPayload = {
      ...payload,
      nameAr: payload.name,
      nameEn: payload.name,
      descriptionAr: payload.description,
      descriptionEn: payload.description,
    };
    return apiRequest<Product>('/products', {
      method: 'POST',
      body: JSON.stringify(apiPayload),
    });
  },

  async update(id: string, payload: Partial<Product>): Promise<ApiResponseEnvelope<Product>> {
    const apiPayload = {
      ...payload,
      nameAr: payload.name,
      nameEn: payload.name,
      descriptionAr: payload.description,
      descriptionEn: payload.description,
    };
    return apiRequest<Product>(`/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(apiPayload),
    });
  },

  async delete(id: string): Promise<ApiResponseEnvelope<void>> {
    return apiRequest<void>(`/products/${id}`, {
      method: 'DELETE',
    });
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// 2. ORDER SERVICE
// ─────────────────────────────────────────────────────────────────────────────
export const OrderService = {
  async getAll(): Promise<ApiResponseEnvelope<Order[]>> {
    return apiRequest<Order[]>('/orders');
  },

  async getById(id: string): Promise<ApiResponseEnvelope<Order>> {
    return apiRequest<Order>(`/orders/${id}`);
  },

  async updateStatus(id: string, status: string): Promise<ApiResponseEnvelope<Order>> {
    return apiRequest<Order>(`/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// 3. CLIENT/CUSTOMER SERVICE
// ─────────────────────────────────────────────────────────────────────────────
export const ClientService = {
  async getAll(): Promise<ApiResponseEnvelope<Customer[]>> {
    return apiRequest<Customer[]>('/clients');
  },

  async getById(id: string): Promise<ApiResponseEnvelope<Customer>> {
    return apiRequest<Customer>(`/clients/${id}`);
  },

  async update(id: string, payload: Partial<Customer>): Promise<ApiResponseEnvelope<Customer>> {
    return apiRequest<Customer>(`/clients/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async toggleActive(id: string): Promise<ApiResponseEnvelope<Customer>> {
    return apiRequest<Customer>(`/clients/${id}/toggle-active`, {
      method: 'PATCH',
    });
  },

  async getAbandonedCarts(): Promise<ApiResponseEnvelope<any[]>> {
    return apiRequest<any[]>('/clients/abandoned-carts');
  },

  async manualWalletTransaction(
    clientId: string,
    payload: { amount: number; type: 'credit' | 'debit'; description: string }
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
    return apiRequest<Coupon[]>('/discount-codes');
  },

  async create(payload: Partial<Coupon>): Promise<ApiResponseEnvelope<Coupon>> {
    return apiRequest<Coupon>('/discount-codes', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async update(id: string, payload: Partial<Coupon>): Promise<ApiResponseEnvelope<Coupon>> {
    return apiRequest<Coupon>(`/discount-codes/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async delete(id: string): Promise<ApiResponseEnvelope<void>> {
    return apiRequest<void>(`/discount-codes/${id}`, {
      method: 'DELETE',
    });
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// 5. REVIEW SERVICE
// ─────────────────────────────────────────────────────────────────────────────
export const ReviewService = {
  async getAll(): Promise<ApiResponseEnvelope<Review[]>> {
    return apiRequest<Review[]>('/reviews');
  },

  async reply(reviewId: string, replyText: string): Promise<ApiResponseEnvelope<void>> {
    return apiRequest<void>(`/reviews/${reviewId}/reply`, {
      method: 'POST',
      body: JSON.stringify({ reply: replyText }),
    });
  },

  async delete(reviewId: string): Promise<ApiResponseEnvelope<void>> {
    return apiRequest<void>(`/reviews/${reviewId}`, {
      method: 'DELETE',
    });
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// 6. CATEGORIES SERVICE
// ─────────────────────────────────────────────────────────────────────────────
export const CategoryService = {
  async getAll(): Promise<ApiResponseEnvelope<Category[]>> {
    return apiRequest<Category[]>('/categories');
  },

  async create(payload: Partial<Category>): Promise<ApiResponseEnvelope<Category>> {
    const apiPayload = {
      ...payload,
      nameAr: payload.name,
      nameEn: payload.name,
      descriptionAr: payload.description,
      descriptionEn: payload.description,
    };
    return apiRequest<Category>('/categories', {
      method: 'POST',
      body: JSON.stringify(apiPayload),
    });
  },

  async update(id: string, payload: Partial<Category>): Promise<ApiResponseEnvelope<Category>> {
    const apiPayload = {
      ...payload,
      nameAr: payload.name,
      nameEn: payload.name,
      descriptionAr: payload.description,
      descriptionEn: payload.description,
    };
    return apiRequest<Category>(`/categories/${id}`, {
      method: 'PUT',
      body: JSON.stringify(apiPayload),
    });
  },

  async delete(id: string): Promise<ApiResponseEnvelope<void>> {
    return apiRequest<void>(`/categories/${id}`, {
      method: 'DELETE',
    });
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// 7. BRAND SERVICE
// ─────────────────────────────────────────────────────────────────────────────
export const BrandService = {
  async getAll(): Promise<ApiResponseEnvelope<Brand[]>> {
    return apiRequest<Brand[]>('/brands');
  },

  async create(payload: Partial<Brand>): Promise<ApiResponseEnvelope<Brand>> {
    const apiPayload = {
      ...payload,
      nameAr: payload.name,
      nameEn: payload.name,
      descriptionAr: payload.description,
      descriptionEn: payload.description,
    };
    return apiRequest<Brand>('/brands', {
      method: 'POST',
      body: JSON.stringify(apiPayload),
    });
  },

  async update(id: string, payload: Partial<Brand>): Promise<ApiResponseEnvelope<Brand>> {
    const apiPayload = {
      ...payload,
      nameAr: payload.name,
      nameEn: payload.name,
      descriptionAr: payload.description,
      descriptionEn: payload.description,
    };
    return apiRequest<Brand>(`/brands/${id}`, {
      method: 'PUT',
      body: JSON.stringify(apiPayload),
    });
  },

  async delete(id: string): Promise<ApiResponseEnvelope<void>> {
    return apiRequest<void>(`/brands/${id}`, {
      method: 'DELETE',
    });
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// 8. SETTINGS SERVICE
// ─────────────────────────────────────────────────────────────────────────────
export const SettingsService = {
  async getSystemSettings(): Promise<ApiResponseEnvelope<any>> {
    return apiRequest<any>('/settings');
  },

  async getSettings(): Promise<
    ApiResponseEnvelope<{
      taxSettings: { taxRate: number };
      walletSettings: { isActive: boolean };
      paymentMethods: PaymentMethod[];
      shippingZones: ShippingZone[];
    }>
  > {
    return apiRequest<any>('/settings');
  },

  async updateTax(taxRate: number): Promise<ApiResponseEnvelope<void>> {
    return apiRequest<void>('/settings/tax', {
      method: 'PUT',
      body: JSON.stringify({ tax_rate: taxRate }),
    });
  },

  async updateStoreBrand(payload: any): Promise<ApiResponseEnvelope<void>> {
    return apiRequest<void>('/settings/store-brand', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async updateOto(payload: any): Promise<ApiResponseEnvelope<void>> {
    return apiRequest<void>('/settings/oto', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async togglePaymentMethod(id: string): Promise<ApiResponseEnvelope<void>> {
    return apiRequest<void>(`/settings/payment-methods/${id}`, {
      method: 'PATCH',
    });
  },

  async toggleWallet(): Promise<ApiResponseEnvelope<void>> {
    return apiRequest<void>('/settings/wallet', {
      method: 'PATCH',
    });
  },

  // ── General system settings ─────────────────────────────
  async update(payload: any): Promise<ApiResponseEnvelope<void>> {
    return apiRequest<void>('/settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  // ── Payment Methods ─────────────────────────────────────
  async getPaymentMethods(): Promise<ApiResponseEnvelope<PaymentMethod[]>> {
    return apiRequest<PaymentMethod[]>('/settings/payment-methods');
  },

  async createPaymentMethod(payload: Partial<PaymentMethod>): Promise<ApiResponseEnvelope<PaymentMethod>> {
    return apiRequest<PaymentMethod>('/settings/payment-methods', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updatePaymentMethod(id: string, payload: Partial<PaymentMethod>): Promise<ApiResponseEnvelope<PaymentMethod>> {
    return apiRequest<PaymentMethod>(`/settings/payment-methods/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async deletePaymentMethod(id: string): Promise<ApiResponseEnvelope<void>> {
    return apiRequest<void>(`/settings/payment-methods/${id}`, {
      method: 'DELETE',
    });
  },

  // ── Shipping Zones ──────────────────────────────────────
  async getShippingZones(): Promise<ApiResponseEnvelope<ShippingZone[]>> {
    return apiRequest<ShippingZone[]>('/settings/shipping-zones');
  },

  async createShippingZone(payload: Partial<ShippingZone>): Promise<ApiResponseEnvelope<ShippingZone>> {
    return apiRequest<ShippingZone>('/settings/shipping-zones', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateShippingZone(id: string, payload: Partial<ShippingZone>): Promise<ApiResponseEnvelope<ShippingZone>> {
    return apiRequest<ShippingZone>(`/settings/shipping-zones/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async deleteShippingZone(id: string): Promise<ApiResponseEnvelope<void>> {
    return apiRequest<void>(`/settings/shipping-zones/${id}`, {
      method: 'DELETE',
    });
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// 9. NOTIFICATION SERVICE
// ─────────────────────────────────────────────────────────────────────────────
export const NotificationService = {
  async getAll(): Promise<ApiResponseEnvelope<Notification[]>> {
    return apiRequest<Notification[]>('/notifications');
  },

  async create(payload: Partial<Notification>): Promise<ApiResponseEnvelope<Notification>> {
    return apiRequest<Notification>('/notifications', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async update(id: string, payload: Partial<Notification>): Promise<ApiResponseEnvelope<Notification>> {
    return apiRequest<Notification>(`/notifications/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async delete(id: string): Promise<ApiResponseEnvelope<void>> {
    return apiRequest<void>(`/notifications/${id}`, {
      method: 'DELETE',
    });
  },

  async createInApp(payload: any): Promise<ApiResponseEnvelope<void>> {
    return apiRequest<void>('/in-app-messages', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// 10. BANNER SERVICE
// ─────────────────────────────────────────────────────────────────────────────
export const BannerService = {
  async getAll(): Promise<ApiResponseEnvelope<Banner[]>> {
    return apiRequest<Banner[]>('/banners');
  },

  async create(payload: Partial<Banner>): Promise<ApiResponseEnvelope<Banner>> {
    return apiRequest<Banner>('/banners', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async update(id: string, payload: Partial<Banner>): Promise<ApiResponseEnvelope<Banner>> {
    return apiRequest<Banner>(`/banners/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async delete(id: string): Promise<ApiResponseEnvelope<void>> {
    return apiRequest<void>(`/banners/${id}`, {
      method: 'DELETE',
    });
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// 11. PAGE SERVICE
// ─────────────────────────────────────────────────────────────────────────────
export const PageService = {
  async getAll(): Promise<ApiResponseEnvelope<PageContent[]>> {
    return apiRequest<PageContent[]>('/pages');
  },

  async create(payload: Partial<PageContent>): Promise<ApiResponseEnvelope<PageContent>> {
    return apiRequest<PageContent>('/pages', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async update(id: string, payload: Partial<PageContent>): Promise<ApiResponseEnvelope<PageContent>> {
    return apiRequest<PageContent>(`/pages/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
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
  async getStats(): Promise<ApiResponseEnvelope<any>> {
    return apiRequest<any>('/dashboard');
  },
};
