import type { AdminRole, AdminUser } from './admin-access'
import { apiRequest } from './api-client'

interface StaffFields {
  name: string
  email: string
  role: AdminRole
  isActive?: boolean
  password?: string
  passwordConfirmation?: string
}

export const StaffService = {
  list: (page: number, signal: AbortSignal) => apiRequest<AdminUser[]>(`/staff?page=${page}`, { signal }),
  get: (id: string, signal: AbortSignal) => apiRequest<AdminUser>(`/staff/${encodeURIComponent(id)}`, { signal }),
  create: (fields: StaffFields) => apiRequest<AdminUser>('/staff', {
    method: 'POST',
    body: JSON.stringify(fields),
  }),
  update: (id: number, fields: StaffFields) => apiRequest<AdminUser>(`/staff/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(fields),
  }),
}
