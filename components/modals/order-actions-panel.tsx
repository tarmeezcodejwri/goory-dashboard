'use client'

import { useState, type ReactNode } from 'react'
import { ExternalLink, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { CurrencyAmount } from '@/components/shared/currency-amount'
import { OrderService } from '@/lib/api-services'
import { ApiError } from '@/lib/api-client'
import { formatDate } from '@/lib/utils'
import { useToast } from '@/hooks/use-toast'
import { useAuthStore } from '@/store/auth-store'
import type { Order, OrderPaymentRefund, PaymentRefundStatus, PaymentStatus } from '@/types'

/**
 * Staff actions on order details: manual payment status, bank-transfer review,
 * gateway refund, shipment tracking / label / cancel, and the order's history.
 * Every action waits for the server and then asks the parent to reload the order,
 * so what is shown is always the state the API confirmed.
 *
 * Kept apart in the UI and the records (order_events):
 * - manual payment adjustment — orders without a payment provider (COD, bank transfer);
 * - gateway refund — money returned through EdfaPay / Tabby;
 * - merchandise returns — a separate flow, not handled here.
 */

const PROVIDER_GATEWAYS = ['edfapay', 'tabby', 'moyasar']
// Mirrors ManualPaymentService::TRANSITIONS on the API.
const MANUAL_TRANSITIONS: Partial<Record<PaymentStatus, PaymentStatus[]>> = {
  pending: ['paid', 'failed'],
  failed: ['pending', 'paid'],
  paid: ['refunded'],
}
const PAYMENT_LABELS: Record<string, string> = {
  pending: 'بانتظار الدفع',
  paid: 'مدفوع',
  failed: 'فشل الدفع',
  refunded: 'مسترد',
}
const MANUAL_TARGET_LABELS: Record<string, string> = {
  pending: 'إعادة إلى بانتظار الدفع',
  paid: 'تأكيد استلام الدفع',
  failed: 'تسجيل فشل الدفع',
  refunded: 'تمت إعادة المبلغ يدوياً (خارج بوابة الدفع)',
}
const EVENT_LABELS: Record<string, string> = {
  manual_payment_status: 'تعديل يدوي لحالة الدفع',
  bank_transfer_approved: 'قبول التحويل البنكي',
  bank_transfer_rejected: 'رفض التحويل البنكي',
  gateway_refund: 'استرداد عبر بوابة الدفع',
  payment_expired: 'انتهاء مهلة الدفع وإلغاء الطلب',
  status_changed: 'تغيير حالة الطلب',
  status_reverted: 'التراجع عن حالة الطلب',
  sim_completed: 'تنفيذ الشرائح',
  sim_reverted: 'تراجع عن تنفيذ الشرائح',
  shipment_updated: 'تحديث بيانات الشحنة',
  shipment_cancelled: 'إلغاء الشحنة',
  bank_transfer_proof_submitted: 'رفع العميل إيصال التحويل',
}

interface OrderActionsPanelProps {
  order: Order
  /** Called after the server confirmed a change; the parent reloads the order. */
  onChanged: () => void
  onTracking?: (data: { carrier: string; trackingNumber: string; trackingUrl: string | null }) => void
}

export function OrderActionsPanel({ order, onChanged, onTracking }: OrderActionsPanelProps) {
  const canFinance = useAuthStore((state) => state.admin?.permissions.includes('finance') ?? false)
  const isProvider = PROVIDER_GATEWAYS.includes(order.paymentGateway ?? '')
  const isBankTransfer = order.paymentMethodCode === 'bank_transfer'

  return (
    <div className="space-y-4">
      {order.paymentException === 'paid_after_cancellation' && (
        <div role="alert" className="rounded-lg p-3 text-[12px] text-right space-y-1" style={{ border: '1px solid #FCA5A5', backgroundColor: '#FEF2F2', color: '#991B1B' }}>
          <p className="font-bold">تم الدفع بعد إلغاء الطلب</p>
          <p>المبلغ محصّل على طلب ملغي. يلزم قرار من المالية: استرداد المبلغ للعميل.</p>
        </div>
      )}

      {canFinance && !!order.paymentProofs?.length && <PaymentProofs order={order} />}
      {canFinance && !isProvider && isBankTransfer && order.paymentStatus === 'pending' && (
        <BankTransferReview order={order} onChanged={onChanged} />
      )}
      {canFinance && !isProvider && !(isBankTransfer && order.paymentStatus === 'pending') && (
        <ManualPayment order={order} onChanged={onChanged} />
      )}
      {canFinance && isProvider && <GatewayRefund order={order} onChanged={onChanged} />}
      {!canFinance && (
        <p className="text-[11px] text-right" style={{ color: '#6A7282' }}>
          إجراءات الدفع والاسترداد متاحة لصلاحية المالية فقط.
        </p>
      )}

      {order.fulfillmentMethod === 'shipping' && <ShipmentActions onTracking={onTracking} order={order} onChanged={onChanged} />}

      {!!order.events?.length && <OrderHistory order={order} />}
    </div>
  )
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-lg p-4 space-y-2" style={{ border: '1px solid #E2E4E9', backgroundColor: '#FAFAFA' }}>
      <h3 className="text-[13px] font-bold text-right" style={{ color: '#111827' }}>{title}</h3>
      {children}
    </div>
  )
}

function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    const field = Object.values(error.errors ?? {})[0]?.[0]
    return field || error.message
  }
  return error instanceof Error ? error.message : 'يرجى المحاولة مرة أخرى'
}

/** Runs a server action; reports success only after the API confirmed it. */
function useServerAction(onChanged: () => void) {
  const { toast } = useToast()
  const [busy, setBusy] = useState(false)

  /** reloadOnError: the failed action may still have left a record to show (e.g. a refund attempt). */
  const run = async (action: () => Promise<{ success: boolean; message?: string }>, done: string, reloadOnError = false) => {
    setBusy(true)
    try {
      const response = await action()
      if (!response.success) throw new Error(response.message || 'لم يؤكد الخادم العملية')
      toast.success(done)
      onChanged()
    } catch (error) {
      toast.error('تعذّر تنفيذ العملية', errorMessage(error))
      if (reloadOnError) onChanged()
    } finally {
      setBusy(false)
    }
  }

  return { busy, run }
}

function ReasonInput({ value, onChange, label, placeholder }: { value: string; onChange: (value: string) => void; label: string; placeholder: string }) {
  return (
    <Input
      value={value}
      aria-label={label}
      maxLength={500}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="text-[12px] h-8"
      style={{ border: '1px solid #E2E4E9', borderRadius: '6px', direction: 'rtl' }}
    />
  )
}

function AmountDueLine({ order }: { order: Order }) {
  return (
    <p className="text-[12px] text-right flex items-center gap-1 justify-end" style={{ color: '#374151' }}>
      المبلغ المستحق: <CurrencyAmount value={order.amountDue ?? order.total} className="font-bold" />
    </p>
  )
}

const PROOF_STATUS_LABELS: Record<string, string> = {
  pending: 'بانتظار المراجعة',
  approved: 'مقبول',
  rejected: 'مرفوض',
}

/** Receipts the customer uploaded. Opened through the finance-only API endpoint, never a public URL. */
function PaymentProofs({ order }: { order: Order }) {
  const { toast } = useToast()
  const [openingId, setOpeningId] = useState<string>()

  const open = async (proofId: string) => {
    // Open the tab synchronously so the browser doesn't block it after the await.
    const tab = window.open('', '_blank')
    setOpeningId(proofId)
    try {
      const blob = await OrderService.getPaymentProofFile(order.id, proofId)
      const url = URL.createObjectURL(blob)
      if (tab) tab.location.href = url
      else window.location.assign(url)
      setTimeout(() => URL.revokeObjectURL(url), 60_000)
    } catch (error) {
      tab?.close()
      toast.error('تعذّر فتح الإيصال', errorMessage(error))
    } finally {
      setOpeningId(undefined)
    }
  }

  return (
    <Card title="إيصالات التحويل المرفوعة">
      <ul className="space-y-2">
        {order.paymentProofs!.map((proof) => (
          <li key={proof.id} className="flex items-center justify-between gap-2 text-[12px]">
            <Button
              variant="outline"
              className="h-[28px] text-[11px]"
              style={{ borderRadius: '8px', borderColor: '#1B2A8C', color: '#1B2A8C' }}
              disabled={openingId === proof.id}
              onClick={() => open(proof.id)}
            >
              {openingId === proof.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ExternalLink className="h-3.5 w-3.5" />}
              عرض
            </Button>
            <div className="text-right min-w-0">
              <p className="truncate font-medium" style={{ color: '#111827' }}><bdi>{proof.originalName}</bdi></p>
              <p style={{ color: '#9CA3AF' }}>
                {formatDate(proof.createdAt)} — {Math.ceil(proof.size / 1024)} KB — {PROOF_STATUS_LABELS[proof.status] ?? proof.status}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  )
}

function BankTransferReview({ order, onChanged }: OrderActionsPanelProps) {
  const { busy, run } = useServerAction(onChanged)
  const [reason, setReason] = useState('')
  const trimmed = reason.trim()

  return (
    <Card title="مراجعة التحويل البنكي">
      <AmountDueLine order={order} />
      <p className="text-[11px] text-right" style={{ color: '#6A7282' }}>
        تحقق من وصول المبلغ المستحق مع رقم الطلب #{order.orderNumber.replace('#', '')}. يظهر السبب للعميل في صفحة طلبه.
      </p>
      <ReasonInput value={reason} onChange={setReason} label="سبب القرار" placeholder="مثال: وصل التحويل برقم مرجعي ... / لم يصل التحويل" />
      <div className="flex gap-2">
        <Button
          className="flex-1 h-[34px] text-[12px]"
          style={{ backgroundColor: '#10B981', color: '#FFFFFF', borderRadius: '8px' }}
          disabled={busy || !trimmed}
          onClick={() => run(() => OrderService.reviewBankTransfer(order.id, 'approve', trimmed), 'تم تأكيد التحويل والطلب')}
        >
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          قبول التحويل
        </Button>
        <Button
          variant="outline"
          className="flex-1 h-[34px] text-[12px]"
          style={{ borderColor: '#EF4444', color: '#EF4444', borderRadius: '8px' }}
          disabled={busy || !trimmed}
          onClick={() => run(() => OrderService.reviewBankTransfer(order.id, 'reject', trimmed), 'تم رفض التحويل وإبلاغ العميل بالسبب')}
        >
          رفض التحويل
        </Button>
      </div>
    </Card>
  )
}

function ManualPayment({ order, onChanged }: OrderActionsPanelProps) {
  const { busy, run } = useServerAction(onChanged)
  const targets = MANUAL_TRANSITIONS[order.paymentStatus] ?? []
  const [target, setTarget] = useState<PaymentStatus | undefined>()
  const [reason, setReason] = useState('')
  const trimmed = reason.trim()

  if (targets.length === 0) return null

  return (
    <Card title="تعديل يدوي لحالة الدفع">
      <p className="text-[12px] text-right" style={{ color: '#374151' }}>
        الحالة الحالية: {PAYMENT_LABELS[order.paymentStatus] ?? order.paymentStatus}
      </p>
      <AmountDueLine order={order} />
      <div className="flex flex-wrap gap-2 justify-end">
        {targets.map((value) => (
          <Button
            key={value}
            type="button"
            variant="outline"
            aria-pressed={target === value}
            className="h-[30px] text-[11px]"
            style={{ borderRadius: '8px', borderColor: target === value ? '#1B2A8C' : '#E2E4E9', color: target === value ? '#1B2A8C' : '#374151' }}
            onClick={() => setTarget(value)}
            disabled={busy}
          >
            {value === 'refunded' && (order.walletAmount ?? 0) > 0
              ? 'تأكيد رد المبلغ الخارجي وإعادة حصة المحفظة تلقائيًا'
              : MANUAL_TARGET_LABELS[value]}
          </Button>
        ))}
      </div>
      {target && (
        <>
          <ReasonInput value={reason} onChange={setReason} label="سبب التعديل" placeholder="مثال: تم التحصيل نقداً عند التسليم" />
          <Button
            className="w-full h-[34px] text-[12px]"
            style={{ backgroundColor: '#1B2A8C', color: '#FFFFFF', borderRadius: '8px' }}
            disabled={busy || !trimmed}
            onClick={() => run(() => OrderService.updatePaymentStatus(order.id, target, trimmed), 'تم تحديث حالة الدفع')}
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            حفظ حالة الدفع
          </Button>
        </>
      )}
    </Card>
  )
}

const REFUND_STATUS_LABELS: Record<PaymentRefundStatus, string> = {
  pending: 'بانتظار رد البوابة',
  succeeded: 'تم',
  failed: 'لم يتم',
  unknown: 'النتيجة غير معروفة',
}
const REFUND_STATUS_COLORS: Record<PaymentRefundStatus, string> = {
  pending: '#B45309',
  succeeded: '#047857',
  failed: '#6A7282',
  unknown: '#B91C1C',
}

function GatewayRefund({ order, onChanged }: OrderActionsPanelProps) {
  const { busy, run } = useServerAction(onChanged)
  const [amount, setAmount] = useState('')
  const [reason, setReason] = useState('')
  const refunded = order.gatewayRefundAmount ?? 0
  const refundable = Math.max(0, Math.round((order.total - refunded) * 100) / 100)
  const attempts = order.paymentRefunds ?? []
  // Mirrors the API: a pending/unknown attempt blocks any new refund until resolved.
  const openAttempt = attempts.find((attempt) => attempt.status === 'pending' || attempt.status === 'unknown')
  // EdfaPay accepts a single refund (full or partial) per payment.
  const edfaPayUsed = order.paymentGateway === 'edfapay' && refunded > 0
  const eligible = order.paymentStatus === 'paid' && refundable > 0 && !edfaPayUsed && !openAttempt
  const parsed = amount.trim() === '' ? undefined : Number(amount)
  const invalid = parsed !== undefined && (!Number.isFinite(parsed) || parsed <= 0 || parsed > refundable)

  return (
    <Card title="الاسترداد عبر بوابة الدفع">
      <p className="text-[12px] text-right flex items-center gap-1 justify-end" style={{ color: '#374151' }}>
        تم استرداده: <CurrencyAmount value={refunded} />
      </p>
      {openAttempt && <ResolveRefundAttempt order={order} attempt={openAttempt} onChanged={onChanged} />}
      {attempts.length > 0 && <RefundAttempts attempts={attempts} />}
      {openAttempt ? null : !eligible ? (
        <p className="text-[11px] text-right" style={{ color: '#6A7282' }}>
          {edfaPayUsed
            ? 'تسمح EdfaPay باسترداد واحد فقط لكل عملية دفع.'
            : order.paymentStatus === 'paid' ? 'لا يوجد رصيد قابل للاسترداد.' : 'لا توجد دفعة محصّلة لاستردادها.'}
        </p>
      ) : (
        <>
          <p className="text-[12px] text-right flex items-center gap-1 justify-end" style={{ color: '#374151' }}>
            القابل للاسترداد: <CurrencyAmount value={refundable} className="font-bold" />
          </p>
          <Input
            inputMode="decimal"
            value={amount}
            aria-label="مبلغ الاسترداد"
            onChange={(e) => setAmount(e.target.value)}
            placeholder="اتركه فارغاً لاسترداد كامل المبلغ"
            className="text-[12px] h-8"
            style={{ border: '1px solid #E2E4E9', borderRadius: '6px', direction: 'rtl' }}
          />
          <ReasonInput value={reason} onChange={setReason} label="سبب الاسترداد" placeholder="سبب الاسترداد (اختياري)" />
          <Button
            className="w-full h-[34px] text-[12px]"
            style={{ backgroundColor: '#EF4444', color: '#FFFFFF', borderRadius: '8px' }}
            disabled={busy || invalid}
            onClick={() => {
              const shown = (parsed ?? refundable).toFixed(2)
              if (!window.confirm(`استرداد ${shown} ر.س إلى وسيلة دفع العميل عبر ${order.paymentGateway}؟ لا يمكن التراجع عن هذه العملية.`)) return
              // Reload on failure too: a refused or unanswered call still leaves an attempt to show.
              run(() => OrderService.refund(order.id, parsed, reason.trim() || undefined), 'تم تنفيذ الاسترداد', true)
            }}
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            تنفيذ الاسترداد
          </Button>
        </>
      )}
    </Card>
  )
}

function RefundAttempts({ attempts }: { attempts: OrderPaymentRefund[] }) {
  return (
    <div className="space-y-1">
      <p className="text-[12px] font-medium text-right" style={{ color: '#111827' }}>محاولات الاسترداد</p>
      <ul className="space-y-1.5">
        {[...attempts].reverse().map((attempt) => (
          <li key={attempt.id} className="text-right text-[12px] space-y-0.5" style={{ borderTop: '1px solid #F3F4F6', paddingTop: 6 }}>
            <p className="flex items-center gap-2 justify-end">
              <span className="font-medium" style={{ color: REFUND_STATUS_COLORS[attempt.status] }}>{REFUND_STATUS_LABELS[attempt.status]}</span>
              <CurrencyAmount value={attempt.amount} className="font-bold" />
            </p>
            {attempt.reason && <p style={{ color: '#374151' }}>السبب: {attempt.reason}</p>}
            {attempt.failureMessage && <p style={{ color: '#6A7282' }}>رد البوابة / ملاحظة: <bdi>{attempt.failureMessage}</bdi></p>}
            <p style={{ color: '#9CA3AF' }}>
              {formatDate(attempt.createdAt)}
              {attempt.resolvedAt && ` — حُسمت يدوياً ${formatDate(attempt.resolvedAt)}`}
            </p>
          </li>
        ))}
      </ul>
    </div>
  )
}

/**
 * An attempt the gateway never answered (or whose result was never recorded).
 * Finance checks the gateway dashboard and records what it shows; only then can
 * a new refund be sent, so the customer is never refunded twice.
 */
function ResolveRefundAttempt({ order, attempt, onChanged }: OrderActionsPanelProps & { attempt: OrderPaymentRefund }) {
  const { busy, run } = useServerAction(onChanged)
  const [note, setNote] = useState('')
  const trimmed = note.trim()

  const resolve = (outcome: 'succeeded' | 'failed') => {
    const question = outcome === 'succeeded'
      ? 'تأكيد أن البوابة نفّذت هذا الاسترداد؟ سيُسجَّل المبلغ كمسترد.'
      : 'تأكيد أن البوابة لم تنفّذ هذا الاسترداد؟ سيصبح من الممكن إرسال استرداد جديد.'
    if (!window.confirm(question)) return
    run(() => OrderService.resolveRefund(order.id, attempt.id, outcome, trimmed), 'تم تسجيل نتيجة الاسترداد')
  }

  return (
    <div role="alert" className="rounded-lg p-3 text-[12px] text-right space-y-2" style={{ border: '1px solid #FCA5A5', backgroundColor: '#FEF2F2', color: '#991B1B' }}>
      <p className="font-bold flex items-center gap-1 justify-end">
        محاولة استرداد بمبلغ <CurrencyAmount value={attempt.amount} /> بلا نتيجة مؤكدة
      </p>
      <p>
        راجع العملية في لوحة {order.paymentGateway} وسجّل ما تظهره. لا يمكن إرسال استرداد جديد لهذا الطلب قبل حسمها.
      </p>
      <ReasonInput value={note} onChange={setNote} label="ملاحظة الحسم" placeholder="مثال: ظاهر في لوحة البوابة برقم مرجعي ..." />
      <div className="flex gap-2">
        <Button
          className="flex-1 h-[32px] text-[12px]"
          style={{ backgroundColor: '#10B981', color: '#FFFFFF', borderRadius: '8px' }}
          disabled={busy || !trimmed}
          onClick={() => resolve('succeeded')}
        >
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          نُفّذ لدى البوابة
        </Button>
        <Button
          variant="outline"
          className="flex-1 h-[32px] text-[12px]"
          style={{ borderColor: '#6A7282', color: '#374151', borderRadius: '8px' }}
          disabled={busy || !trimmed}
          onClick={() => resolve('failed')}
        >
          لم يُنفّذ
        </Button>
      </div>
    </div>
  )
}

function ShipmentActions({ order, onChanged, onTracking }: OrderActionsPanelProps) {
  const { busy, run } = useServerAction(onChanged)
  const shipment = order.shipment
  const [carrier, setCarrier] = useState(shipment?.carrier ?? '')
  const [trackingNumber, setTrackingNumber] = useState(shipment?.trackingNumber ?? '')
  const [trackingUrl, setTrackingUrl] = useState(shipment?.trackingUrl ?? '')
  const urlInvalid = trackingUrl.trim() !== '' && !trackingUrl.trim().startsWith('https://')
  const canCancel = shipment?.canCancel === true
  const label = shipment?.labelUrl?.startsWith('https://') ? shipment.labelUrl : undefined

  return (
    <Card title="بيانات الشحنة والتتبع">
      {shipment?.otoShipmentId && (
        <p className="text-[11px] text-right" style={{ color: '#6A7282' }}>
          شحنة OTO <bdi>{shipment.otoShipmentId}</bdi> — الحالة: {shipment.otoStatus ?? 'غير معروفة'}
        </p>
      )}
      {label && (
        <a href={label} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[12px] font-medium" style={{ color: '#1B2A8C' }}>
          بوليصة الشحن
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      )}
      <p className="text-[11px] text-right" style={{ color: '#6A7282' }}>تظهر هذه البيانات للعميل في صفحة طلبه.</p>
      <Input value={carrier} onChange={(e) => { setCarrier(e.target.value); onTracking?.({ carrier: e.target.value.trim(), trackingNumber: trackingNumber.trim(), trackingUrl: trackingUrl.trim() || null }) }} aria-label="شركة الشحن" placeholder="شركة الشحن" maxLength={100} className="text-[12px] h-8" />
      <Input value={trackingNumber} onChange={(e) => { setTrackingNumber(e.target.value); onTracking?.({ carrier: carrier.trim(), trackingNumber: e.target.value.trim(), trackingUrl: trackingUrl.trim() || null }) }} aria-label="رقم التتبع" placeholder="رقم التتبع" maxLength={100} className="text-[12px] h-8" dir="ltr" />
      <Input value={trackingUrl} onChange={(e) => { setTrackingUrl(e.target.value); onTracking?.({ carrier: carrier.trim(), trackingNumber: trackingNumber.trim(), trackingUrl: e.target.value.trim() || null }) }} aria-label="رابط التتبع" placeholder="https://..." maxLength={500} className="text-[12px] h-8" dir="ltr" aria-invalid={urlInvalid} />
      {urlInvalid && <p className="text-[11px] text-right" style={{ color: '#EF4444' }}>يجب أن يبدأ الرابط بـ https://</p>}
      <div className="flex gap-2">
        <Button
          className="flex-1 h-[34px] text-[12px]"
          style={{ backgroundColor: '#1B2A8C', color: '#FFFFFF', borderRadius: '8px' }}
          disabled={busy || urlInvalid}
          onClick={() => run(() => OrderService.updateShipment(order.id, {
            carrier: carrier.trim() || null,
            trackingNumber: trackingNumber.trim() || null,
            trackingUrl: trackingUrl.trim() || null,
          }), 'تم حفظ بيانات الشحنة')}
        >
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          حفظ بيانات التتبع
        </Button>
        {canCancel && (
          <Button
            variant="outline"
            className="h-[34px] text-[12px]"
            style={{ borderColor: '#EF4444', color: '#EF4444', borderRadius: '8px' }}
            disabled={busy}
            onClick={() => {
              if (!window.confirm('إلغاء شحنة OTO لهذا الطلب؟')) return
              run(() => OrderService.cancelShipment(order.id), 'تم إلغاء الشحنة')
            }}
          >
            إلغاء الشحنة
          </Button>
        )}
      </div>
    </Card>
  )
}

function OrderHistory({ order }: { order: Order }) {
  return (
    <Card title="سجل الدفع والشحن">
      <ul className="space-y-2">
        {[...(order.events ?? [])].reverse().map((event) => (
          <li key={event.id} className="text-right text-[12px] space-y-0.5" style={{ borderTop: '1px solid #F3F4F6', paddingTop: 6 }}>
            <p className="font-medium flex items-center gap-1 justify-end" style={{ color: '#111827' }}>
              {event.amount != null && event.amount > 0 && <CurrencyAmount value={event.amount} />}
              {EVENT_LABELS[event.type] ?? event.type}
            </p>
            {event.fromStatus && event.toStatus && event.fromStatus !== event.toStatus && (
              <p style={{ color: '#6A7282' }}>
                {PAYMENT_LABELS[event.fromStatus] ?? event.fromStatus} ← {PAYMENT_LABELS[event.toStatus] ?? event.toStatus}
              </p>
            )}
            {event.reason && <p style={{ color: '#374151' }}>السبب: {event.reason}</p>}
            <p style={{ color: '#9CA3AF' }}>
              {formatDate(event.createdAt)} — {event.adminName ?? (event.actorType === 'system' ? 'النظام' : event.actorType)}
            </p>
          </li>
        ))}
      </ul>
    </Card>
  )
}
