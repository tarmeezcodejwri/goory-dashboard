import { apiRequest } from './api-client'

// Customer merchandise returns (API `orders` permission: manager, editor, support).
// A decision only changes the request's status; refunds stay on the finance-gated refund action.

export type ReturnStatus = 'pending' | 'approved' | 'rejected' | 'completed' | 'cancelled'
export type ReturnReason = 'defective' | 'damaged' | 'wrong_item' | 'not_as_described' | 'changed_mind' | 'other'

export interface ReturnRequest {
  id: number
  orderId: number
  orderNumber?: string | null
  status: ReturnStatus
  reason: ReturnReason
  details: string | null
  decisionNote: string | null
  decidedAt: string | null
  completedAt: string | null
  createdAt: string
  items: {
    id: number
    orderItemId: number
    quantity: number
    productId: number | null
    productName: string | null
    unitPrice: string | null
    imageUrl: string | null
  }[]
  client?: { id: number; name: string; phone: string } | null
  decidedBy?: { id: number; name: string } | null
}

export const RETURN_STATUS_LABELS: Record<ReturnStatus, string> = {
  pending: 'قيد المراجعة',
  approved: 'مقبول — بانتظار الاستلام',
  rejected: 'مرفوض',
  completed: 'مكتمل',
  cancelled: 'ملغي',
}

export const RETURN_REASON_LABELS: Record<ReturnReason, string> = {
  defective: 'المنتج لا يعمل / به عيب',
  damaged: 'وصل تالفًا',
  wrong_item: 'وصل منتج مختلف',
  not_as_described: 'لا يطابق الوصف',
  changed_mind: 'غيّرت رأيي',
  other: 'سبب آخر',
}

/** Staff decisions available from each status. */
export const RETURN_ACTIONS: Partial<Record<ReturnStatus, { status: ReturnStatus; label: string }[]>> = {
  pending: [
    { status: 'approved', label: 'قبول الإرجاع' },
    { status: 'rejected', label: 'رفض الإرجاع' },
  ],
  approved: [{ status: 'completed', label: 'تم استلام المنتج — إكمال' }],
}

export const ReturnsService = {
  list: (params: { page: number; status?: ReturnStatus }, signal?: AbortSignal) => {
    const query = new URLSearchParams({ page: String(params.page), per_page: '15' })
    if (params.status) query.set('status', params.status)
    return apiRequest<ReturnRequest[]>(`/returns?${query}`, { signal })
  },
  forOrder: (orderId: string | number, signal?: AbortSignal) =>
    apiRequest<ReturnRequest[]>(`/orders/${orderId}/returns`, { signal }),
  decide: (id: number, status: ReturnStatus, decisionNote?: string) =>
    apiRequest<ReturnRequest>(`/returns/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, decisionNote: decisionNote?.trim() || null }),
    }),
}
