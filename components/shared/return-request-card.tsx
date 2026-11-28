'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { useToast } from '@/hooks/use-toast'
import {
  RETURN_ACTIONS, RETURN_REASON_LABELS, RETURN_STATUS_LABELS, ReturnsService,
  type ReturnRequest, type ReturnStatus,
} from '@/lib/returns-service'

const STATUS_STYLES: Record<ReturnStatus, string> = {
  pending: 'bg-amber-100 text-amber-800',
  approved: 'bg-blue-100 text-blue-800',
  rejected: 'bg-red-100 text-red-800',
  completed: 'bg-green-100 text-green-800',
  cancelled: 'bg-gray-100 text-gray-700',
}

const dateTime = new Intl.DateTimeFormat('ar-SA', { dateStyle: 'medium', timeStyle: 'short' })

function formatDate(value: string | null) {
  return value ? dateTime.format(new Date(value)) : '—'
}

/** One return request with its items and the staff decision controls. Shows the server's result after saving. */
export function ReturnRequestCard({ request, onChanged, showOrder = false }: {
  request: ReturnRequest
  onChanged: () => void
  showOrder?: boolean
}) {
  const { toast } = useToast()
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState<ReturnStatus>()
  const [error, setError] = useState<string>()
  const actions = RETURN_ACTIONS[request.status] ?? []

  async function decide(status: ReturnStatus) {
    if (status === 'rejected' && !note.trim()) {
      setError('اكتب سبب الرفض؛ سيظهر للعميل في تفاصيل طلبه.')
      return
    }
    setError(undefined)
    setSaving(status)
    try {
      const response = await ReturnsService.decide(request.id, status, note)
      if (!response.success || response.data?.status !== status) throw new Error(response.message)
      toast.success('تم تحديث طلب الإرجاع', RETURN_STATUS_LABELS[status])
      setNote('')
      onChanged()
    } catch (failure) {
      setError(failure instanceof Error && failure.message ? failure.message : 'تعذّر تحديث طلب الإرجاع')
    } finally {
      setSaving(undefined)
    }
  }

  return (
    <article className="space-y-3 rounded-xl border border-[#E2E4E9] bg-white p-4 text-sm">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5">
          <p className="font-medium">
            طلب إرجاع <bdi dir="ltr">#{request.id}</bdi>
            {showOrder && request.orderNumber && <> — الطلب <bdi dir="ltr">{request.orderNumber}</bdi></>}
          </p>
          <p className="text-xs text-muted-foreground">
            {formatDate(request.createdAt)}
            {request.client && <> · {request.client.name} · <bdi dir="ltr">{request.client.phone}</bdi></>}
          </p>
        </div>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_STYLES[request.status]}`}>
          {RETURN_STATUS_LABELS[request.status]}
        </span>
      </header>

      <dl className="grid gap-1 text-xs sm:grid-cols-[auto_1fr] sm:gap-x-3">
        <dt className="text-muted-foreground">السبب</dt>
        <dd>{RETURN_REASON_LABELS[request.reason] ?? request.reason}</dd>
        {request.details && (<>
          <dt className="text-muted-foreground">تفاصيل العميل</dt>
          <dd className="whitespace-pre-line">{request.details}</dd>
        </>)}
        {request.decisionNote && (<>
          <dt className="text-muted-foreground">ملاحظة القرار</dt>
          <dd className="whitespace-pre-line">{request.decisionNote}</dd>
        </>)}
        {request.decidedAt && (<>
          <dt className="text-muted-foreground">القرار</dt>
          <dd>{formatDate(request.decidedAt)}{request.decidedBy && ` — ${request.decidedBy.name}`}</dd>
        </>)}
      </dl>

      <ul className="divide-y rounded-lg border">
        {request.items.map((item) => (
          <li key={item.id} className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
            <span>{item.productName ?? `منتج #${item.productId}`}</span>
            <span className="text-muted-foreground">الكمية: {item.quantity}</span>
          </li>
        ))}
      </ul>

      {actions.length > 0 && (
        <div className="space-y-2">
          <label htmlFor={`return-note-${request.id}`} className="text-xs text-muted-foreground">
            ملاحظة للعميل {request.status === 'pending' ? '(إلزامية عند الرفض)' : '(اختيارية)'}
          </label>
          <Textarea
            id={`return-note-${request.id}`}
            value={note}
            maxLength={1000}
            disabled={!!saving}
            onChange={(event) => setNote(event.target.value)}
            rows={2}
          />
          {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
          <div className="flex flex-wrap gap-2">
            {actions.map((action) => (
              <Button
                key={action.status}
                size="sm"
                variant={action.status === 'rejected' ? 'destructive' : 'default'}
                disabled={!!saving}
                onClick={() => void decide(action.status)}
              >
                {saving === action.status ? 'جارٍ الحفظ...' : action.label}
              </Button>
            ))}
          </div>
          {request.status === 'approved' && (
            <p className="text-[11px] text-muted-foreground">
              الإرجاع لا يرد المبلغ تلقائيًا؛ استخدم إجراء الاسترداد في الطلب بعد استلام المنتج عند الحاجة.
            </p>
          )}
        </div>
      )}
    </article>
  )
}
