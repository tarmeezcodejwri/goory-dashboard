'use client'

import { X, Loader2 } from 'lucide-react'
import {
  Dialog,
  DialogContent,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { formatCurrency, formatDate } from '@/lib/utils'
import type { Order, OrderStatus } from '@/types'
import { useState, useEffect } from 'react'
import { OrderService } from '@/lib/api-services'
import { useToast } from '@/hooks/use-toast'
import { ApiError } from '@/lib/api-client'

interface OrderDetailsModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  order: Order | null
  onSave?: () => void
}

const statusLabels: Record<OrderStatus, string> = {
  pending: 'معلق',
  processing: 'قيد المعالجة',
  shipped: 'مشحون',
  delivered: 'تم التوصيل',
  cancelled: 'ملغي',
}
const nextStatuses: Partial<Record<OrderStatus, OrderStatus[]>> = {
  pending: ['processing', 'cancelled'],
  processing: ['shipped'],
  shipped: ['delivered'],
}

export function OrderDetailsModal(props: OrderDetailsModalProps) {
  if (!props.open || !props.order) return null
  return <OrderDetailsDialog key={props.order.id} {...props} order={props.order} />
}

function OrderDetailsDialog({ open, onOpenChange, order, onSave }: OrderDetailsModalProps & { order: Order }) {
  const { toast } = useToast()
  const [selectedStatus, setStatus] = useState<string>()
  const [cancellationReason, setCancellationReason] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  // Full order with items (list endpoint doesn't include items)
  const [fullOrder, setFullOrder] = useState<Order | null>(null)
  const [loadError, setLoadError] = useState<string>()
  const [loadAttempt, setLoadAttempt] = useState(0)
  const isFetchingOrder = !fullOrder && !loadError
  const { id } = order

  // Fetch full order with items when modal opens
  useEffect(() => {
    const controller = new AbortController()
    OrderService.getById(id, controller.signal)
      .then((res) => {
        if (controller.signal.aborted) return
        if (!res.success || !res.data) throw new Error(res.message || 'استجابة الطلب غير مكتملة')
        setFullOrder(res.data)
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setLoadError(error instanceof Error ? error.message : 'تعذّر تحميل الطلب')
      })
    return () => controller.abort()
  }, [id, loadAttempt])

  // Use full order if available, otherwise fall back to list-level order
  const displayOrder = fullOrder ?? order
  const status = selectedStatus ?? displayOrder.status
  const allowed = fullOrder ? nextStatuses[fullOrder.status] ?? [] : []
  const timelineSteps = [
    { label: 'تم إنشاء الطلب', date: formatDate(displayOrder.createdAt), done: true },
    { label: 'تم تأكيد الدفع', date: displayOrder.paymentStatus === 'paid' ? 'تم الدفع' : '', done: displayOrder.paymentStatus === 'paid' },
    { label: 'الشحن والتوصيل', date: statusLabels[displayOrder.status], done: displayOrder.status === 'delivered' || displayOrder.status === 'shipped' },
  ]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="p-0 overflow-hidden gap-0 flex flex-col max-h-[90vh]"
        style={{
          maxWidth: '800px',
          width: '95vw',
          borderRadius: '16px',
          boxShadow: '0px 8px 40px rgba(0,0,0,0.12)',
        }}
        dir="rtl"
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-4 sm:px-5 py-3 sm:py-4 border-b flex-shrink-0"
          style={{ borderColor: '#E2E4E9' }}
        >
          <div className="flex items-center gap-2">
            <button
              onClick={() => onOpenChange(false)}
              className="flex items-center justify-center w-7 h-7 rounded-md hover:bg-slate-100 transition-colors"
            >
              <X className="h-4 w-4" style={{ color: '#9CA3AF' }} />
            </button>
            <Select value={status} disabled={!allowed.length || isSaving} onValueChange={(value) => setStatus(value ?? undefined)}>
              <SelectTrigger
                className="h-[32px] px-2 sm:px-3 text-[12px] w-auto gap-1"
                style={{ border: '1px solid #E2E4E9', borderRadius: '8px' }}
              >
                <SelectValue placeholder="اختر الحاله" />
              </SelectTrigger>
              <SelectContent dir="rtl">
                {[displayOrder.status, ...allowed].map((value) => (
                  <SelectItem key={value} value={value}>{statusLabels[value]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[14px] sm:text-[16px] font-bold" style={{ color: '#1B2A8C' }}>
              طلب #{displayOrder.orderNumber.replace('#', '')}
            </span>
          </div>
        </div>

        {/* Two column body — stacks on mobile */}
        <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x sm:divide-x-reverse overflow-y-auto flex-1" style={{ borderColor: '#E2E4E9' }}>
          {/* Left: order items + totals */}
          <div className="px-5 py-5 space-y-4">
            <h3 className="text-[14px] font-bold text-right" style={{ color: '#1B2A8C' }}>
              عناصر الطلب
            </h3>

            {/* Items table */}
            <div className="overflow-hidden rounded-lg" style={{ border: '1px solid #E2E4E9' }}>
              {isFetchingOrder ? (
                <div className="flex items-center justify-center py-6">
                  <Loader2 className="h-5 w-5 animate-spin" style={{ color: '#1B2A8C' }} />
                  <span className="mr-2 text-[12px]" style={{ color: '#6A7282' }}>جاري تحميل عناصر الطلب...</span>
                </div>
              ) : loadError ? (
                <div role="alert" className="space-y-2 p-4 text-sm">
                  <p>تعذّر تحميل تفاصيل الطلب. {loadError}</p>
                  <Button variant="outline" onClick={() => { setLoadError(undefined); setLoadAttempt((attempt) => attempt + 1) }}>
                    إعادة المحاولة
                  </Button>
                </div>
              ) : (
              <table className="w-full">
                <thead style={{ backgroundColor: '#F9FAFB' }}>
                  <tr>
                    <th className="py-2.5 px-3 text-right text-[11px] font-medium" style={{ color: '#6A7282' }}>الإجمالي</th>
                    <th className="py-2.5 px-3 text-right text-[11px] font-medium" style={{ color: '#6A7282' }}>الكمية</th>
                    <th className="py-2.5 px-3 text-right text-[11px] font-medium" style={{ color: '#6A7282' }}>المنتج</th>
                  </tr>
                </thead>
                <tbody>
                  {displayOrder.items.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="py-4 text-center text-[12px]" style={{ color: '#9CA3AF' }}>
                        لا توجد عناصر في هذا الطلب
                      </td>
                    </tr>
                  ) : (
                  displayOrder.items.map((item) => (
                    <tr key={item.id} style={{ borderTop: '1px solid #F3F4F6' }}>
                      <td className="py-2.5 px-3 text-[12px] font-medium text-right" style={{ color: '#111827' }}>
                        {formatCurrency(item.total)}
                      </td>
                      <td className="py-2.5 px-3 text-[12px] text-right" style={{ color: '#374151' }}>
                        {item.quantity}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-2 justify-end">
                          <div className="text-right">
                            <p className="text-[12px] font-medium" style={{ color: '#111827' }}>{item.productName}</p>
                          </div>
                          <div
                            className="w-8 h-8 rounded-lg flex-shrink-0"
                            style={{ backgroundColor: '#F3F4F6', border: '1px solid #E2E4E9' }}
                          />
                        </div>
                      </td>
                    </tr>
                  ))
                  )}
                </tbody>
              </table>
              )}
            </div>

            {/* Totals */}
            <div
              className="rounded-lg p-4 space-y-2"
              style={{ border: '1px solid #E2E4E9', backgroundColor: '#FAFAFA' }}
            >
              {[
                { label: 'المجموع الفرعي', value: fullOrder ? formatCurrency(fullOrder.subtotal) : '—' },
                { label: 'الخصم', value: fullOrder ? formatCurrency(fullOrder.discount) : '—' },
                { label: 'الضريبة', value: fullOrder ? formatCurrency(fullOrder.tax) : '—' },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between">
                  <span className="text-[12px]" style={{ color: '#374151' }}>{row.value}</span>
                  <span className="text-[12px]" style={{ color: '#6A7282' }}>{row.label}</span>
                </div>
              ))}
              <div
                className="flex items-center justify-between pt-2"
                style={{ borderTop: '1px solid #E2E4E9' }}
              >
                <span className="text-[14px] font-bold" style={{ color: '#1B2A8C' }}>
                  {formatCurrency(displayOrder.total)}
                </span>
                <span className="text-[13px] font-bold" style={{ color: '#111827' }}>
                  الإجمالي النهائي
                </span>
              </div>
            </div>

            {/* Cancellation reason — shown when status is cancelled */}
            {status === 'cancelled' && allowed.includes('cancelled') && (
              <div className="space-y-1">
                <p className="text-[11px] text-right" style={{ color: '#6A7282' }}>
                  سبب الإلغاء (مطلوب)
                </p>
                <Input
                  value={cancellationReason}
                  aria-label="سبب الإلغاء"
                  onChange={(e) => setCancellationReason(e.target.value)}
                  placeholder="أدخل سبب إلغاء الطلب..."
                  className="text-[12px] h-8"
                  style={{ border: '1px solid #E2E4E9', borderRadius: '6px', direction: 'rtl' }}
                />
              </div>
            )}

            {/* Actions row */}
            {allowed.includes('cancelled') && <div className="flex gap-2">
              <Button
                variant="outline"
                className="flex-1 h-[38px] text-[12px]"
                style={{ borderColor: '#EF4444', color: '#EF4444', borderRadius: '8px' }}
                onClick={() => setStatus('cancelled')}
                disabled={isSaving}
              >
                إلغاء الطلب
              </Button>
            </div>}
          </div>

          {/* Right: Customer + Shipping + Timeline */}
          <div className="px-5 py-5 space-y-4">
            {/* Customer info */}
            <div
              className="rounded-lg p-4 space-y-2"
              style={{ border: '1px solid #E2E4E9', backgroundColor: '#FAFAFA' }}
            >
              <h3 className="text-[14px] font-bold text-right" style={{ color: '#111827' }}>
                {displayOrder.customerName}
              </h3>
              <p className="text-[12px] text-right" style={{ color: '#6A7282' }}>
                {displayOrder.paymentMethod ? `طريقة الدفع: ${displayOrder.paymentMethod}` : ''}
              </p>
            </div>

            {/* Shipping & Tracking */}
            <div
              className="rounded-lg p-4 space-y-2"
              style={{ border: '1px solid #E2E4E9', backgroundColor: '#FAFAFA' }}
            >
              <h3 className="text-[13px] font-bold text-right" style={{ color: '#111827' }}>
                الشحن والتتبع
              </h3>
              <p className="text-[12px] text-right" style={{ color: '#374151' }}>
                {displayOrder.shippingAddress || 'لا يوجد عنوان شحن'}
              </p>
              <div className="flex items-center gap-2">
                <span className="text-[12px]" style={{ color: '#6A7282' }}>رقم التتبع</span>
                <bdi className="text-[12px] text-slate-700">{displayOrder.trackingNumber || 'غير متاح'}</bdi>
              </div>
            </div>

            {/* Order timeline */}
            <div
              className="rounded-lg p-4 space-y-3"
              style={{ border: '1px solid #E2E4E9', backgroundColor: '#FAFAFA' }}
            >
              <h3 className="text-[13px] font-bold text-right" style={{ color: '#111827' }}>
                مسار الطلب
              </h3>
              <div className="space-y-3">
                {timelineSteps.map((step, i) => (
                  <div key={i} className="flex items-start gap-3 justify-end">
                    <div className="text-right flex-1">
                      <p className="text-[12px] font-medium" style={{ color: '#111827' }}>{step.label}</p>
                      <p className="text-[11px]" style={{ color: '#9CA3AF' }}>{step.date}</p>
                    </div>
                    <div
                      className="w-4 h-4 rounded-full flex-shrink-0 mt-0.5"
                      style={{ backgroundColor: step.done ? '#10B981' : '#D1D5DB' }}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div
          className="flex flex-col-reverse sm:flex-row items-center gap-2 sm:gap-2.5 px-4 sm:px-5 py-3 sm:py-4 border-t flex-shrink-0"
          style={{ borderColor: '#E2E4E9', backgroundColor: '#F9FAFB' }}
        >
          <Button
            onClick={async () => {
              setIsSaving(true)
              try {
                const response = await OrderService.updateStatus(
                  order.id,
                  status,
                  status === 'cancelled' ? cancellationReason.trim() : undefined
                )
                if (!response.success || !response.data) throw new Error(response.message || 'تعذّر تأكيد تحديث الطلب')
                toast.success('تم تحديث حالة الطلب بنجاح')
                onSave?.()
                onOpenChange(false)
              } catch (error) {
                const fieldError = error instanceof ApiError ? Object.values(error.errors ?? {})[0]?.[0] : undefined
                toast.error('فشل تحديث حالة الطلب', fieldError || (error instanceof Error ? error.message : 'يرجى المحاولة مرة أخرى'))
              } finally {
                setIsSaving(false)
              }
            }}
            disabled={isSaving || !allowed.some((value) => value === status) || (status === 'cancelled' && !cancellationReason.trim())}
            className="h-[38px] px-4 sm:px-5 text-[13px] font-medium w-full sm:w-auto"
            style={{ backgroundColor: '#1B2A8C', borderRadius: '8px', color: '#FFFFFF', border: 'none' }}
          >
            {isSaving ? 'جاري الحفظ...' : 'حفظ'}
          </Button>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="h-[38px] px-4 sm:px-5 text-[13px] font-medium w-full sm:w-auto"
            style={{ borderColor: '#E2E4E9', color: '#374151', backgroundColor: '#FFFFFF', borderRadius: '8px' }}
          >
            إغلاق
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
