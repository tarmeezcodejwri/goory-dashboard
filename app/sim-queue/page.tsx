'use client'

import { useCallback, useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { DashboardShell } from '@/components/layout/dashboard-shell'
import { PageHeader } from '@/components/layout/page-header'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { usePaginatedList } from '@/hooks/use-paginated-list'
import {
  SimQueueService,
  type SimQueueEntry,
  type SimQueueStatus,
  type SimQueueSummary,
  type SimQueueView,
} from '@/lib/sim-queue-service'

const REFRESH_MS = 30000

const VIEW_LABELS: Record<SimQueueView, string> = {
  active: 'الطابور الحالي',
  waiting: 'في الانتظار',
  in_progress: 'قيد التنفيذ',
  done: 'تم التنفيذ',
  removed: 'خرج من الطابور',
}

const STATUS_LABELS: Record<SimQueueStatus, string> = {
  waiting: 'في الانتظار',
  in_progress: 'قيد التنفيذ',
  done: 'تم التنفيذ',
  removed: 'ملغي أو مسترد',
}

const DELIVERY_LABELS: Record<string, string> = {
  local_delivery: 'توصيل محلي',
  nationwide_shipping: 'شحن لباقي المدن',
  branch_pickup: 'استلام من الفرع',
  esim: 'شريحة إلكترونية',
}

const SELECT_CLASS = 'h-10 w-full rounded-lg border border-input bg-white px-3 text-sm'

const formatTime = (value: string) =>
  new Intl.DateTimeFormat('ar-SA-u-nu-latn-ca-gregory', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))

export default function SimQueuePage() {
  const [status, setStatus] = useState<SimQueueView>('active')
  const [city, setCity] = useState('')
  const [branchId, setBranchId] = useState('')
  const [deliveryMethod, setDeliveryMethod] = useState('')
  const [carrierId, setCarrierId] = useState('')
  const [summary, setSummary] = useState<SimQueueSummary>()
  const [busyId, setBusyId] = useState<number | null>(null)

  const fetchQueue = useCallback((page: number, search: string, signal: AbortSignal) =>
    SimQueueService.list(page, search, { status, city, branchId, deliveryMethod, carrierId }, signal),
  [status, city, branchId, deliveryMethod, carrierId])
  const { search, setSearch, data, meta, error, reload, isLoading, setPage } = usePaginatedList(fetchQueue)

  const loadSummary = useCallback(async (signal?: AbortSignal) => {
    try {
      const response = await SimQueueService.summary(signal)
      setSummary(response.data)
    } catch {
      // The list shows its own error; counters keep their last value.
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    const first = setTimeout(() => loadSummary(controller.signal), 0)
    return () => {
      clearTimeout(first)
      controller.abort()
    }
  }, [loadSummary])

  const refresh = () => {
    reload()
    void loadSummary()
  }

  // New paid orders and colleagues' actions show up without a manual reload.
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible' && busyId === null) refresh()
    }, REFRESH_MS)
    return () => clearInterval(timer)
  })

  const act = async (entry: SimQueueEntry) => {
    const starting = entry.status === 'waiting'
    const reverting = entry.status === 'done'
    if (reverting && !window.confirm('إرجاع الطلب إلى قيد التنفيذ؟ لن يُلغى التفعيل لدى المشغّل.')) return
    if (!starting && !reverting && !window.confirm(`تأكيد إنهاء تنفيذ الطلب ${entry.order.orderNumber}؟`)) return
    setBusyId(entry.id)
    try {
      await (reverting ? SimQueueService.revert(entry.id) : starting ? SimQueueService.start(entry.id) : SimQueueService.complete(entry.id))
      toast.success(reverting ? 'تم التراجع عن التنفيذ' : starting ? 'بدأ تنفيذ الطلب' : 'تم تنفيذ الطلب')
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'تعذّر تحديث الطلب')
    } finally {
      setBusyId(null)
      refresh()
    }
  }

  const filter = (label: string, value: string, onChange: (value: string) => void, options: [string, string][]) => (
    <select aria-label={label} className={SELECT_CLASS} value={value} onChange={(event) => {
      onChange(event.target.value)
      setPage(1)
    }}>
      <option value="">{label}: الكل</option>
      {options.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
    </select>
  )

  return (
    <DashboardShell>
      <div className="space-y-5">
        <PageHeader title="قائمة انتظار الشرائح" description="طلبات الشرائح المدفوعة بالترتيب حسب وقت تأكيد الدفع" />

        <dl className="grid grid-cols-3 gap-3 text-center">
          {([['في الانتظار', summary?.waiting], ['قيد التنفيذ', summary?.inProgress], ['تم اليوم', summary?.doneToday]] as const).map(([label, value]) => (
            <div key={label} className="rounded-xl border bg-white p-3">
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="text-2xl font-bold text-[#1B2A8C]">{value ?? '—'}</dd>
            </div>
          ))}
        </dl>

        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          <Input aria-label="بحث برقم الطلب أو الجوال" placeholder="بحث برقم الطلب أو الجوال" className="h-10 bg-white"
            value={search} onChange={(event) => setSearch(event.target.value)} />
          <select aria-label="الحالة" className={SELECT_CLASS} value={status} onChange={(event) => {
            setStatus(event.target.value as SimQueueView)
            setPage(1)
          }}>
            {Object.entries(VIEW_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          {filter('طريقة التسليم', deliveryMethod, setDeliveryMethod, Object.entries(DELIVERY_LABELS))}
          {filter('المدينة', city, setCity, (summary?.cities ?? []).map((name) => [name, name]))}
          {filter('الفرع', branchId, setBranchId, (summary?.branches ?? []).map((branch) => [String(branch.id), branch.name]))}
          {filter('شركة الاتصالات', carrierId, setCarrierId, (summary?.carriers ?? []).map((carrier) => [String(carrier.id), carrier.name]))}
        </div>

        {isLoading ? (
          <div role="status" aria-label="جارٍ تحميل قائمة الانتظار" className="flex h-40 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-[#1B2A8C]" />
          </div>
        ) : error ? (
          <div role="alert" className="space-y-2 rounded-xl border bg-white p-4">
            <p>تعذّر تحميل قائمة الانتظار. {error}</p>
            <Button variant="outline" onClick={refresh}>إعادة المحاولة</Button>
          </div>
        ) : (
          <>
            {!data.length && <p className="rounded-xl border bg-white p-4 text-sm">لا توجد طلبات بهذه الفلاتر</p>}
            <ul className="grid gap-3 lg:grid-cols-2">
              {data.map((entry) => (
                <li key={entry.id} className="space-y-2 rounded-xl border bg-white p-4 text-sm">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <p className="min-w-0 break-all font-bold">
                      {entry.position !== null && <span className="text-[#1B2A8C]">الدور {entry.position} · </span>}
                      <span dir="ltr">{entry.order.orderNumber}</span>
                    </p>
                    <span className="rounded-full bg-[#F0F4FF] px-3 py-1 text-xs font-medium">{STATUS_LABELS[entry.status]}</span>
                  </div>
                  <p className="break-words">{entry.order.clientName} · <span dir="ltr">{entry.order.clientPhone}</span></p>
                  <p>
                    {DELIVERY_LABELS[entry.order.deliveryMethod] ?? entry.order.deliveryMethod}
                    {entry.order.branchName ? ` — ${entry.order.branchName}` : entry.order.city ? ` — ${entry.order.city}` : ''}
                    {entry.order.questionAnswer === 'yes' && ' · إجابة العميل نعم'}
                  </p>
                  <ul className="text-muted-foreground">
                    {entry.products.map((product, index) => (
                      <li key={index} className="break-words">{product.name} × {product.quantity}{product.carrier ? ` · ${product.carrier}` : ''}</li>
                    ))}
                  </ul>
                  <p className="text-xs text-muted-foreground">
                    دخل الطابور {formatTime(entry.queuedAt)}
                    {entry.startedBy && ` · بدأه ${entry.startedBy}`}
                    {entry.completedBy && ` · أنهاه ${entry.completedBy}`}
                  </p>
                  {(entry.status === 'waiting' || entry.status === 'in_progress' || (entry.status === 'done' && entry.completedBy)) && (
                    <Button className="min-h-11 w-full sm:w-auto" variant={entry.status === 'waiting' ? 'outline' : 'default'}
                      disabled={busyId !== null} onClick={() => act(entry)}>
                      {busyId === entry.id && <Loader2 className="h-4 w-4 animate-spin" />}
                      {entry.status === 'done' ? 'تراجع عن التنفيذ' : entry.status === 'waiting' ? 'بدء التنفيذ' : 'تم التنفيذ'}
                    </Button>
                  )}
                </li>
              ))}
            </ul>
            {meta && meta.lastPage > 1 && (
              <nav aria-label="صفحات قائمة الانتظار" className="flex items-center gap-2">
                <Button variant="outline" disabled={meta.currentPage <= 1} onClick={() => setPage(meta.currentPage - 1)}>السابق</Button>
                <span>{meta.currentPage} / {meta.lastPage}</span>
                <Button variant="outline" disabled={meta.currentPage >= meta.lastPage} onClick={() => setPage(meta.currentPage + 1)}>التالي</Button>
              </nav>
            )}
          </>
        )}
      </div>
    </DashboardShell>
  )
}
