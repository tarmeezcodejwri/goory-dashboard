'use client'

import { CircleX, X, Loader2 } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import { WhatsAppMessage } from '@/components/modals/whatsapp-message'
import { Button } from '@/components/ui/button'
import { OrderItemThumbnail } from '@/components/shared/order-item-thumbnail'
import { CurrencyAmount } from '@/components/shared/currency-amount'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { formatDate } from '@/lib/utils'
import type { Order, OrderStatus } from '@/types'
import { useState, useEffect } from 'react'
import { OrderService } from '@/lib/api-services'
import { useToast } from '@/hooks/use-toast'
import { ApiError } from '@/lib/api-client'
import { OrderActionsPanel } from '@/components/modals/order-actions-panel'
import { OrderReturnsPanel } from '@/components/shared/order-returns-panel'
import { separateParcel } from '@/lib/delivery-groups'

interface OrderDetailsModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  order: Order | null
  onSave?: () => void
}

const SIM_DELIVERY_LABELS: Record<NonNullable<NonNullable<Order['simDelivery']>['method']>, string> = {
  local_delivery: 'توصيل محلي',
  nationwide_shipping: 'شحن لباقي المدن',
  branch_pickup: 'استلام من الفرع',
  esim: 'شريحة إلكترونية',
}

const FULFILLMENT_LABELS: Record<NonNullable<Order['fulfillmentMethod']>, string> = {
  shipping: 'توصيل إلى العنوان',
  pickup: 'استلام من الفرع',
  digital: 'منتج رقمي (بدون شحن)',
}

const defaultStatusLabels: Record<OrderStatus, string> = {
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
  const [cancellationOpen, setCancellationOpen] = useState(false)
  const [cancellationError, setCancellationError] = useState<string>()
  const [isSaving, setIsSaving] = useState(false)
  // Full order with every line item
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
  const [tracking, setTracking] = useState<{ carrier: string; trackingNumber: string; trackingUrl: string | null }>()
  const pickup = displayOrder.fulfillmentMethod === 'pickup'
  const digital = displayOrder.fulfillmentMethod === 'digital'
  const deliveryTitle = pickup ? 'الاستلام من الفرع' : digital ? 'التسليم الإلكتروني' : 'الشحن والتوصيل'
  const statusLabels = pickup ? { ...defaultStatusLabels, shipped: 'جاهز للاستلام', delivered: 'تم الاستلام' }
    : displayOrder.fulfillmentMethod === 'digital' ? { ...defaultStatusLabels, shipped: 'قيد التنفيذ', delivered: 'تم التنفيذ' } : defaultStatusLabels
  // With the SIM handed over apart, the status control moves the parcel, not the order.
  const separate = separateParcel(displayOrder)
  const movable = separate && displayOrder.status !== 'cancelled' ? separate.parcel.status : displayOrder.status
  const status = selectedStatus ?? movable
  const requiresPayment = displayOrder.paymentStatus !== 'paid' && (
    displayOrder.paymentMethodCode === 'bank_transfer' ||
    ['edfapay', 'tabby', 'moyasar'].includes(displayOrder.paymentGateway ?? '') ||
    displayOrder.paymentStatus === 'refunded' || displayOrder.paymentStatus === 'failed'
  )
  const allowed = (fullOrder ? [...(nextStatuses[movable] ?? []), ...(fullOrder.previousStatus ? [fullOrder.previousStatus] : [])] : [])
    .filter((next) => !requiresPayment || next === 'cancelled')
    // A handed-over SIM cannot be taken back, so the server refuses to cancel.
    .filter((next) => next !== 'cancelled' || separate?.sim.status !== 'delivered')
  const timelineSteps = [
    { label: 'تم إنشاء الطلب', date: formatDate(displayOrder.createdAt), done: true },
    { label: 'تم تأكيد الدفع', date: displayOrder.paymentStatus === 'paid' ? 'تم الدفع' : '', done: displayOrder.paymentStatus === 'paid' },
    { label: deliveryTitle, date: statusLabels[displayOrder.status], done: displayOrder.status === 'delivered' || displayOrder.status === 'shipped' },
  ]

  function closeCancellation() {
    setCancellationOpen(false)
    setCancellationReason('')
    setCancellationError(undefined)
  }

  async function saveStatus(nextStatus: string) {
    setIsSaving(true)
    setCancellationError(undefined)
    try {
      if (nextStatus === fullOrder?.previousStatus) {
        await OrderService.revertStatus(order.id)
        toast.success('تم الرجوع إلى الحالة السابقة')
        onSave?.()
        onOpenChange(false)
        return
      }
      const response = await OrderService.updateStatus(
        order.id,
        nextStatus,
        nextStatus === 'cancelled' ? cancellationReason.trim() : undefined,
        nextStatus === 'shipped' && tracking && (tracking.carrier || tracking.trackingNumber || tracking.trackingUrl) ? tracking : undefined,
      )
      if (!response.success || !response.data) throw new Error(response.message || 'تعذّر تأكيد تحديث الطلب')
      toast.success(nextStatus === 'cancelled' ? 'تم إلغاء الطلب' : 'تم تحديث حالة الطلب بنجاح')
      onSave?.()
      onOpenChange(false)
    } catch (error) {
      const fieldError = error instanceof ApiError ? Object.values(error.errors ?? {})[0]?.[0] : undefined
      const message = fieldError || (error instanceof Error ? error.message : 'يرجى المحاولة مرة أخرى')
      if (nextStatus === 'cancelled') setCancellationError(message)
      else toast.error('فشل تحديث حالة الطلب', message)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => { if (!isSaving) onOpenChange(nextOpen) }}>
      <DialogContent
        showCloseButton={false}
        className="max-h-[calc(100dvh-24px)] w-[calc(100vw-24px)] max-w-[840px] gap-0 p-0 sm:max-h-[90dvh]"
        dir="rtl"
      >
        {/* Header */}
        <div
          className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-goory-border px-3 py-3 sm:px-5 sm:py-4"
        >
          <DialogTitle className="text-base font-bold text-goory-blue">طلب <bdi>#{displayOrder.orderNumber.replace('#', '')}</bdi></DialogTitle>
          <div className="flex items-center gap-1.5">
            <Select items={statusLabels} value={status} disabled={!allowed.length || isSaving} onValueChange={(value) => {
              if (value === 'cancelled' && allowed.includes('cancelled')) setCancellationOpen(true)
              else setStatus(value ?? undefined)
            }}>
              <SelectTrigger
                aria-label={separate ? 'حالة الشحنة' : 'حالة الطلب'}
                title={requiresPayment ? 'يجب التحقق من السداد قبل تنفيذ الطلب' : undefined}
                className="h-9 w-auto gap-1 px-2 text-xs sm:px-3"
                style={{ border: '1px solid #E2E4E9', borderRadius: '8px' }}
              >
                <SelectValue placeholder="اختر الحاله" />
              </SelectTrigger>
              <SelectContent dir="rtl">
                {[movable, ...allowed].map((value) => (
                  <SelectItem key={value} value={value}>{statusLabels[value]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button type="button" variant="ghost" size="icon" aria-label="إغلاق الطلب" disabled={isSaving} onClick={() => onOpenChange(false)}>
              <X className="size-4 text-goory-muted" />
            </Button>
          </div>
        </div>

        {/* Two column body — stacks on mobile */}
        <div className="grid min-h-0 grid-cols-1 overflow-y-auto overscroll-contain sm:grid-cols-2">
          {/* Left: order items + totals */}
          <div className="min-w-0 space-y-4 px-3 py-4 sm:order-2 sm:px-5">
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
                        <CurrencyAmount value={item.total} />
                        <div className="text-xs text-slate-500">للوحدة <CurrencyAmount value={item.price} /></div>
                      </td>
                      <td className="py-2.5 px-3 text-[12px] text-right" style={{ color: '#374151' }}>
                        {item.quantity}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-2 justify-end">
                          <div className="text-right">
                            <p className="text-[12px] font-medium" style={{ color: '#111827' }}>{item.productName}</p>
                          </div>
                          <OrderItemThumbnail item={item} decorative />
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
                { label: 'المجموع الفرعي', value: fullOrder?.subtotal },
                { label: 'الخصم', value: fullOrder?.discount },
                { label: 'الضريبة', value: fullOrder?.tax },
                { label: displayOrder.simDelivery ? 'رسوم التسليم' : 'الشحن', value: fullOrder?.shippingCost },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between">
                  <span className="text-[12px]" style={{ color: '#374151' }}>
                    {row.value == null ? '—' : <CurrencyAmount value={row.value} />}
                  </span>
                  <span className="text-[12px]" style={{ color: '#6A7282' }}>{row.label}</span>
                </div>
              ))}
              <div
                className="flex items-center justify-between pt-2"
                style={{ borderTop: '1px solid #E2E4E9' }}
              >
                <span className="text-[14px] font-bold" style={{ color: '#1B2A8C' }}>
                  <CurrencyAmount value={displayOrder.total} />
                </span>
                <span className="text-[13px] font-bold" style={{ color: '#111827' }}>
                  الإجمالي النهائي
                </span>
              </div>
              {!!fullOrder?.walletAmount && fullOrder.walletAmount > 0 && (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-[12px]" style={{ color: '#374151' }}>
                      - <CurrencyAmount value={fullOrder.walletAmount} />
                    </span>
                    <span className="text-[12px]" style={{ color: '#6A7282' }}>مدفوع من المحفظة</span>
                  </div>
                  {/* What cash on delivery or a bank transfer must still collect */}
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-bold" style={{ color: '#1B2A8C' }}>
                      <CurrencyAmount value={fullOrder.amountDue ?? displayOrder.total} />
                    </span>
                    <span className="text-[12px] font-bold" style={{ color: '#111827' }}>المبلغ المستحق</span>
                  </div>
                </>
              )}
            </div>

            {/* Actions row */}
            {allowed.includes('cancelled') && <div className="flex gap-2">
              <Button
                variant="outline"
                className="flex-1 h-[38px] text-[12px]"
                style={{ borderColor: '#EF4444', color: '#EF4444', borderRadius: '8px' }}
                onClick={() => setCancellationOpen(true)}
                disabled={isSaving}
              >
                إلغاء الطلب
              </Button>
            </div>}
          </div>

          {/* Right: Customer + Shipping + Timeline */}
          <div className="min-w-0 space-y-4 px-3 py-4 sm:order-1 sm:px-5">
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
              {displayOrder.paymentMethodCode === 'tabby' && (
                <div className="text-xs leading-6 text-slate-700">
                  {displayOrder.tabbyPlan ? (
                    <>
                      {displayOrder.tabbyPlan.count && <p>عدد الدفعات من تابي {displayOrder.tabbyPlan.count}</p>}
                      {displayOrder.tabbyPlan.installmentAmount != null && <p>قيمة الدفعة <CurrencyAmount value={displayOrder.tabbyPlan.installmentAmount} /></p>}
                      {displayOrder.tabbyPlan.downpayment != null && <p>المقدم <CurrencyAmount value={displayOrder.tabbyPlan.downpayment} /></p>}
                    </>
                  ) : 'لم يرسل تابي تفاصيل الدفعات.'}
                </div>
              )}
              <WhatsAppMessage phone={displayOrder.customerPhone} link={displayOrder.storefrontUrl} orderNumber={displayOrder.orderNumber} />
            </div>

            {/* Shipping & Tracking */}
            <div
              className="rounded-lg p-4 space-y-2"
              style={{ border: '1px solid #E2E4E9', backgroundColor: '#FAFAFA' }}
            >
              <h3 className="text-[13px] font-bold text-right" style={{ color: '#111827' }}>
                {pickup || digital ? deliveryTitle : 'الشحن والتتبع'}
              </h3>
              <p className="text-[12px] text-right font-medium" style={{ color: '#111827' }}>
                طريقة الاستلام: {FULFILLMENT_LABELS[displayOrder.fulfillmentMethod ?? 'shipping']}
              </p>
              {displayOrder.simDelivery && (
                <div className="space-y-1">
                  <p className="text-[12px] text-right font-medium" style={{ color: '#111827' }}>
                    تسليم الشريحة: {SIM_DELIVERY_LABELS[displayOrder.simDelivery.method]}
                    {displayOrder.simDelivery.city ? ` — ${displayOrder.simDelivery.city}` : ''}
                  </p>
                  <p className="text-[12px] text-right" style={{ color: '#374151' }}>
                    رسوم التسليم: {(displayOrder.simDelivery.fee ?? displayOrder.shippingCost).toLocaleString('en-US')} ر.س
                  </p>
                  {displayOrder.simDelivery.questionAnswer && (
                    <p className="text-[12px] text-right" style={{ color: '#374151' }}>
                      إجابة سؤال الشريحة: {displayOrder.simDelivery.questionAnswer === 'yes' ? 'نعم' : 'لا'}
                    </p>
                  )}
                  {displayOrder.simDelivery.policyAcceptedAt && (
                    <p className="text-[12px] text-right" style={{ color: '#374151' }}>
                      وافق على سياسة الشرائح (النسخة {displayOrder.simDelivery.policyVersion ?? '—'}) في {displayOrder.simDelivery.policyAcceptedAt.toLocaleString('ar-SA')}
                    </p>
                  )}
                </div>
              )}
              {displayOrder.fulfillmentMethod === 'pickup' ? (
                <p className="text-[12px] text-right" style={{ color: '#374151' }}>
                  {displayOrder.pickupBranch || 'لم يُحدد الفرع'}
                </p>
              ) : displayOrder.fulfillmentMethod === 'digital' ? null : (
                <p className="text-[12px] text-right" style={{ color: '#374151' }}>
                  {displayOrder.shippingAddress || 'لا يوجد عنوان شحن'}
                </p>
              )}
              {(displayOrder.deliveryGroups?.length ?? 0) > 1 && (
                <ul className="space-y-1.5 border-t border-goory-border pt-2 text-right text-[12px]" style={{ color: '#374151' }}>
                  {displayOrder.deliveryGroups!.map((group) => (
                    <li key={group.code}>
                      <p className="font-medium" style={{ color: '#111827' }}>
                        {group.code === 'sim' ? 'الشريحة' : 'المنتجات المشحونة'}: {group.method === 'branch_pickup' && group.status === 'delivered' ? 'تم الاستلام' : statusLabels[group.status]}
                      </p>
                      {group.code === 'sim' && group.method && group.method !== 'shipping' && (
                        <p>{SIM_DELIVERY_LABELS[group.method]}{group.pickupBranch ? ` — ${group.pickupBranch}` : ''}</p>
                      )}
                      <p>الرسوم: {group.fee.toLocaleString('en-US')} ر.س</p>
                    </li>
                  ))}
                </ul>
              )}
              {separate && (
                <p className="text-right text-[11px]" style={{ color: '#6A7282' }}>
                  حالة الطلب ({statusLabels[displayOrder.status]}) تتبع الجزء المتأخر. قائمة الحالة أعلى النافذة تحرّك الشحنة، والشريحة تُنهى من قائمة تنفيذ الشرائح.
                </p>
              )}
              {!pickup && !digital && (
                <div className="flex items-center gap-2">
                  <span className="text-[12px]" style={{ color: '#6A7282' }}>رقم التتبع</span>
                  <bdi className="text-[12px] text-slate-700">{displayOrder.trackingNumber || 'غير متاح'}</bdi>
                </div>
              )}
            </div>

            {fullOrder && <OrderActionsPanel onTracking={setTracking} order={fullOrder} onChanged={() => { setTracking(undefined); setFullOrder(null); setLoadAttempt((attempt) => attempt + 1); onSave?.() }} />}

            <OrderReturnsPanel orderId={order.id} />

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
          className="flex shrink-0 items-center justify-end gap-2 border-t border-goory-border bg-goory-canvas px-3 py-3 sm:gap-2.5 sm:px-5 sm:py-4"
        >
          <Button
            onClick={() => void saveStatus(status)}
            disabled={isSaving || status === 'cancelled' || !allowed.some((value) => value === status)}
            className="h-10 flex-1 px-4 text-[13px] font-medium sm:flex-none sm:px-5"
            style={{ backgroundColor: '#1B2A8C', borderRadius: '8px', color: '#FFFFFF', border: 'none' }}
          >
            {isSaving ? 'جاري الحفظ...' : 'حفظ'}
          </Button>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSaving}
            className="h-10 flex-1 px-4 text-[13px] font-medium sm:flex-none sm:px-5"
            style={{ borderColor: '#E2E4E9', color: '#374151', backgroundColor: '#FFFFFF', borderRadius: '8px' }}
          >
            إغلاق
          </Button>
        </div>
        <Dialog open={cancellationOpen} onOpenChange={(nextOpen) => {
          if (!isSaving && !nextOpen) closeCancellation()
        }}>
          <DialogContent dir="rtl" showCloseButton={false} className="w-[calc(100vw-24px)] max-w-[460px]">
            <div className="flex items-center justify-between gap-3 border-b border-goory-border px-4 py-3 sm:px-6">
              <DialogTitle className="flex items-center gap-2 font-bold text-red-600">
                <CircleX aria-hidden="true" className="size-5" />
                تأكيد الإلغاء
              </DialogTitle>
              <Button type="button" variant="ghost" size="icon" aria-label="إغلاق تأكيد الإلغاء" disabled={isSaving} onClick={closeCancellation}>
                <X className="size-4 text-goory-muted" />
              </Button>
            </div>
            <form className="min-h-0 overflow-y-auto" onSubmit={(event) => { event.preventDefault(); void saveStatus('cancelled') }}>
              <div className="space-y-4 px-4 py-5 sm:px-6">
                <p className="text-base font-medium">هل أنت متأكد؟</p>
                <DialogDescription>سيتم إلغاء الطلب <bdi>{displayOrder.orderNumber}</bdi>. لا يمكن التراجع عن هذا الإجراء.</DialogDescription>
                <div className="space-y-1.5">
                  <label htmlFor="order-cancellation-reason" className="text-xs text-goory-muted">سبب الإلغاء</label>
                  <Input id="order-cancellation-reason" required value={cancellationReason} disabled={isSaving} onChange={(event) => setCancellationReason(event.target.value)} className="h-10 rounded-lg" />
                </div>
                {cancellationError && <p className="text-xs text-red-700" role="alert">{cancellationError}</p>}
              </div>
              <div className="flex flex-wrap justify-end gap-2 border-t border-goory-border bg-goory-canvas px-4 py-3 sm:px-6">
                <Button type="button" variant="outline" disabled={isSaving} onClick={closeCancellation}>لا، احتفظ بالطلب</Button>
                <Button type="submit" disabled={isSaving || !cancellationReason.trim()} className="bg-red-600 text-white hover:bg-red-700">
                  {isSaving ? 'جارٍ الإلغاء...' : 'نعم، إلغاء الطلب'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </DialogContent>
    </Dialog>
  )
}
