import { apiRequest, camelToSnake, type ApiResponseEnvelope } from './api-client'
import { mapProduct } from './api-mappers'
import type { Product, SimPlan } from '@/types'

// What the mobile app shows besides products: collections, carriers and SIM plans
// (`catalog` permission, writes need `catalog.write`), home sections and payment
// methods (`settings` permission).
// apiRequest converts request bodies to snake_case and responses to camelCase.

/** Multipart body for forms with an image. An empty text field clears the value; a missing file keeps the current one. */
function multipart(fields: object, method?: 'PUT'): FormData {
  const data = new FormData()
  // Multipart updates go through POST + _method=PUT (Laravel method spoofing).
  if (method) data.append('_method', method)
  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined) continue
    if (value instanceof File) data.append(camelToSnake(key), value)
    else data.append(camelToSnake(key), typeof value === 'boolean' ? String(Number(value)) : String(value ?? ''))
  }
  return data
}

/**
 * The API fills an empty English value with the Arabic one. Forms show such a value as
 * empty, so saving doesn't turn the fallback into a stored copy of the Arabic text.
 */
export function withoutFallback(value: string | null | undefined, fallback: string | null | undefined): string {
  return !value || value === fallback ? '' : value
}

// ── Collections ──────────────────────────────────────────────────────────────

export interface Collection {
  id: number
  slug: string
  titleAr: string
  titleEn: string
  startsAt: string | null
  endsAt: string | null
  isActive: boolean
  /** Only in the list. */
  productsCount?: number
}

export interface CollectionWrite {
  titleAr: string
  titleEn: string | null
  startsAt: string | null
  endsAt: string | null
  isActive: boolean
}

export interface CollectionWithProducts extends Collection {
  products: Product[]
}

function withProducts(response: ApiResponseEnvelope<Collection & { products?: unknown[] }>): ApiResponseEnvelope<CollectionWithProducts> {
  const { data } = response
  return { ...response, data: data && { ...data, products: (data.products ?? []).map(mapProduct) } }
}

export const CollectionService = {
  list: (signal?: AbortSignal) => apiRequest<Collection[]>('/collections', { signal }),
  get: async (id: string, signal?: AbortSignal) =>
    withProducts(await apiRequest<Collection>(`/collections/${id}`, { signal })),
  /** The slug is set once: the app and home sections refer to it. */
  create: (fields: CollectionWrite & { slug: string }) =>
    apiRequest<Collection>('/collections', { method: 'POST', body: JSON.stringify(fields) }),
  update: (id: number, fields: Partial<CollectionWrite>) =>
    apiRequest<Collection>(`/collections/${id}`, { method: 'PUT', body: JSON.stringify(fields) }),
  /** Replaces the collection's products, in the order given. */
  setProducts: async (id: string, productIds: string[]) =>
    withProducts(await apiRequest<Collection>(`/collections/${id}/products`, {
      method: 'PUT',
      body: JSON.stringify({ productIds: productIds.map(Number) }),
    })),
  remove: (id: number) => apiRequest<void>(`/collections/${id}`, { method: 'DELETE' }),
}

// ── Carriers and SIM plans ───────────────────────────────────────────────────

export interface Carrier {
  id: number
  nameAr: string
  nameEn: string
  logoUrl: string | null
  taglineAr: string | null
  taglineEn: string | null
  displayOrder: number
  isActive: boolean
}

export interface CarrierWrite {
  nameAr: string
  nameEn: string
  taglineAr: string
  taglineEn: string
  displayOrder: number
  isActive: boolean
  logo?: File
}

export const CarrierService = {
  list: (signal?: AbortSignal) => apiRequest<Carrier[]>('/carriers', { signal }),
  create: (fields: CarrierWrite) => apiRequest<Carrier>('/carriers', { method: 'POST', body: multipart(fields) }),
  update: (id: number, fields: CarrierWrite) =>
    apiRequest<Carrier>(`/carriers/${id}`, { method: 'POST', body: multipart(fields, 'PUT') }),
  setActive: (id: number, isActive: boolean) =>
    apiRequest<Carrier>(`/carriers/${id}`, { method: 'PUT', body: JSON.stringify({ isActive }) }),
  remove: (id: number) => apiRequest<void>(`/carriers/${id}`, { method: 'DELETE' }),
}

export const SimPlanService = {
  save: (productId: string, plan: SimPlan) =>
    apiRequest<SimPlan>(`/products/${productId}/sim-plan`, { method: 'PUT', body: JSON.stringify(plan) }),
  remove: (productId: string) => apiRequest<void>(`/products/${productId}/sim-plan`, { method: 'DELETE' }),
}

// ── Home sections ────────────────────────────────────────────────────────────

export interface HomeSection {
  id: number
  type: 'banners' | 'categories' | 'carriers' | 'brands' | 'products'
  titleAr: string | null
  titleEn: string | null
  /** Where the items come from: a banner placement, or GET /products filters. */
  source: Record<string, string | number | boolean> | null
  itemLimit: number
  startsAt: string | null
  endsAt: string | null
  isActive: boolean
}

export type HomeSectionWrite = Pick<HomeSection, 'titleAr' | 'titleEn' | 'itemLimit' | 'startsAt' | 'endsAt' | 'isActive'>

export const HomeSectionService = {
  list: (signal?: AbortSignal) => apiRequest<HomeSection[]>('/home-sections', { signal }),
  update: (id: number, fields: Partial<HomeSectionWrite>) =>
    apiRequest<HomeSection>(`/home-sections/${id}`, { method: 'PUT', body: JSON.stringify(fields) }),
  /** Section ids from top to bottom. */
  reorder: (ids: number[]) =>
    apiRequest<HomeSection[]>('/home-sections/reorder', { method: 'PUT', body: JSON.stringify({ ids }) }),
}

// ── Payment methods ──────────────────────────────────────────────────────────

export interface PaymentMethodSetting {
  productTypes?: string[] | null
  installmentCount?: number | null
  id: number
  /** Decides how the payment is processed; fixed. */
  code: string
  name: string
  nameEn: string
  iconUrl: string | null
  isActive: boolean
}

export interface PaymentMethodWrite {
  productTypes: string
  installmentCount?: string
  name: string
  nameEn: string
  isActive: boolean
  icon?: File
}

export const PaymentMethodService = {
  list: (signal?: AbortSignal) => apiRequest<PaymentMethodSetting[]>('/payment-methods', { signal }),
  update: (id: number, fields: PaymentMethodWrite) =>
    apiRequest<PaymentMethodSetting>(`/payment-methods/${id}`, { method: 'POST', body: multipart(fields, 'PUT') }),
  setActive: (id: number, isActive: boolean) =>
    apiRequest<PaymentMethodSetting>(`/payment-methods/${id}`, { method: 'PUT', body: JSON.stringify({ isActive }) }),
}
