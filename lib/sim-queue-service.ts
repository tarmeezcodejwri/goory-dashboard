import { apiRequest } from './api-client'

// SIM execution queue (API `orders` permission: manager, editor, support).

export type SimQueueStatus = 'waiting' | 'in_progress' | 'done' | 'removed'
export type SimQueueView = SimQueueStatus | 'active'

export interface SimQueueEntry {
  id: number
  status: SimQueueStatus
  position: number | null
  queuedAt: string
  startedAt: string | null
  startedBy: string | null
  completedAt: string | null
  completedBy: string | null
  order: {
    id: number
    orderNumber: string
    clientName: string
    clientPhone: string
    deliveryMethod: string
    city: string | null
    branchName: string | null
    questionAnswer: 'yes' | 'no' | null
  }
  products: { name: string; quantity: number; carrier: string | null }[]
}

export interface SimQueueSummary {
  waiting: number
  inProgress: number
  doneToday: number
  cities: string[]
  branches: { id: number; name: string }[]
  carriers: { id: number; name: string }[]
}

export interface SimQueueFilters {
  status: SimQueueView
  city?: string
  branchId?: string
  deliveryMethod?: string
  carrierId?: string
}

export const SimQueueService = {
  list: (page: number, search: string, filters: SimQueueFilters, signal?: AbortSignal) => {
    const query = new URLSearchParams({ page: String(page), per_page: '15', status: filters.status })
    if (search) query.set('search', search)
    if (filters.city) query.set('city', filters.city)
    if (filters.branchId) query.set('branch_id', filters.branchId)
    if (filters.deliveryMethod) query.set('delivery_method', filters.deliveryMethod)
    if (filters.carrierId) query.set('carrier_id', filters.carrierId)
    return apiRequest<SimQueueEntry[]>(`/sim-queue?${query}`, { signal })
  },
  summary: (signal?: AbortSignal) => apiRequest<SimQueueSummary>('/sim-queue/summary', { signal }),
  start: (id: number) => apiRequest<SimQueueEntry>(`/sim-queue/${id}/start`, { method: 'POST' }),
  revert: (id: number) => apiRequest<SimQueueEntry>(`/sim-queue/${id}/revert`, { method: 'POST' }),
  complete: (id: number) => apiRequest<SimQueueEntry>(`/sim-queue/${id}/complete`, { method: 'POST' }),
}
