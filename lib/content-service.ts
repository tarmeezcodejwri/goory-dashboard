import { apiRequest } from './api-client'

// Branches and popups (Settings → manager only, enforced by the API's `settings` permission).
// apiRequest converts request bodies to snake_case and responses to camelCase.

export interface Branch {
  id: number
  nameAr: string
  nameEn: string | null
  addressAr: string
  addressEn: string | null
  phone: string | null
  workingHoursAr: string | null
  workingHoursEn: string | null
  latitude: number | null
  longitude: number | null
  isOpen: boolean
  sortOrder?: number
}

export type BranchWrite = Omit<Branch, 'id'>

export const BranchService = {
  list: (signal?: AbortSignal) => apiRequest<Branch[]>('/branches', { signal }),
  create: (fields: BranchWrite) => apiRequest<Branch>('/branches', { method: 'POST', body: JSON.stringify(fields) }),
  update: (id: number, fields: Partial<BranchWrite>) =>
    apiRequest<Branch>(`/branches/${id}`, { method: 'PUT', body: JSON.stringify(fields) }),
  remove: (id: number) => apiRequest<void>(`/branches/${id}`, { method: 'DELETE' }),
}

export type PopupFrequency = 'once_per_session' | 'once_per_visit' | 'always'

export interface Popup {
  id: number
  imageUrl: string | null
  title: string | null
  buttonText: string | null
  link: string | null
  displayFrequency: PopupFrequency
  startDate: string | null
  endDate: string | null
  isActive: boolean
  discountCodeId: number | null
  discountCode?: { id: number; code: string } | null
}

export interface PopupWrite {
  image?: File | null
  title: string
  buttonText: string
  link: string
  displayFrequency: PopupFrequency
  startDate: string
  endDate: string
  isActive: boolean
}

function popupFormData(fields: Partial<PopupWrite>, method?: 'PUT'): FormData {
  const data = new FormData()
  if (method) data.append('_method', method)
  if (fields.image) data.append('image', fields.image)
  const text: [keyof PopupWrite, string][] = [
    ['title', 'title'], ['buttonText', 'button_text'], ['link', 'link'],
    ['displayFrequency', 'display_frequency'], ['startDate', 'start_date'], ['endDate', 'end_date'],
  ]
  for (const [key, name] of text) {
    const value = fields[key]
    if (value !== undefined) data.append(name, String(value ?? ''))
  }
  if (fields.isActive !== undefined) data.append('is_active', fields.isActive ? '1' : '0')
  return data
}

export const PopupService = {
  list: (signal?: AbortSignal) => apiRequest<Popup[]>('/popups', { signal }),
  create: (fields: PopupWrite) => apiRequest<Popup>('/popups', { method: 'POST', body: popupFormData(fields) }),
  // Multipart updates go through POST + _method=PUT (Laravel method spoofing).
  update: (id: number, fields: Partial<PopupWrite>) =>
    apiRequest<Popup>(`/popups/${id}`, { method: 'POST', body: popupFormData(fields, 'PUT') }),
  setActive: (id: number, isActive: boolean) =>
    apiRequest<Popup>(`/popups/${id}`, { method: 'PUT', body: JSON.stringify({ isActive }) }),
  remove: (id: number) => apiRequest<void>(`/popups/${id}`, { method: 'DELETE' }),
}
