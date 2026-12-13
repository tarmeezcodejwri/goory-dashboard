'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Check, Inbox, Loader2, RefreshCw, RotateCcw } from 'lucide-react'
import { DashboardShell } from '@/components/layout/dashboard-shell'
import { PageHeader } from '@/components/layout/page-header'
import { Button } from '@/components/ui/button'
import { apiRequest, type ApiResponseEnvelope } from '@/lib/api-client'
import { useAuthStore } from '@/store/auth-store'
import { useToast } from '@/hooks/use-toast'

interface Message {
  id: number
  name: string
  phone: string
  subject: string
  orderNumber: string | null
  message: string
  createdAt: string
  resolved: boolean
}

const filters = { all: 'الكل', open: 'بانتظار المتابعة', resolved: 'تمت المعالجة' }
const date = new Intl.DateTimeFormat('ar-SA-u-ca-gregory', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Riyadh',
})

function ContactInbox() {
  const { toast } = useToast()
  const settings = useAuthStore((state) => state.admin?.permissions.includes('settings'))
  const [filter, setFilter] = useState<keyof typeof filters>('all')
  const [page, setPage] = useState(1)
  const [revision, setRevision] = useState(0)
  const [saving, setSaving] = useState<number>()
  const [result, setResult] = useState<{ key: string; response?: ApiResponseEnvelope<Message[]> }>()
  const url = '/contact-messages?status=' + filter + '&page=' + page
  const key = url + '#' + revision
  const current = result?.key === key ? result : undefined
  const messages = current?.response?.data
  const meta = current?.response?.meta
  const reload = () => setRevision((value) => value + 1)

  useEffect(() => {
    const controller = new AbortController()
    void apiRequest<Message[]>(url, { signal: controller.signal, cache: 'no-store' })
      .then((response) => {
        if (!response.success || !Array.isArray(response.data)) throw new Error('Invalid inbox')
        if (!controller.signal.aborted) setResult({ key, response })
      })
      .catch(() => { if (!controller.signal.aborted) setResult({ key }) })
    return () => controller.abort()
  }, [url, key])

  async function toggle(item: Message) {
    setSaving(item.id)
    try {
      const response = await apiRequest<Message>('/contact-messages/' + item.id, {
        method: 'PATCH',
        body: JSON.stringify({ resolved: !item.resolved }),
      })
      if (!response.success || response.data?.resolved !== !item.resolved) throw new Error('Update failed')
      if (filter !== 'all' && messages?.length === 1 && page > 1) setPage(page - 1)
      reload()
    } catch {
      toast.error('تعذّر تغيير حالة الرسالة. أعد المحاولة.')
    } finally {
      setSaving(undefined)
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader title="تواصل معنا" description="رسائل العملاء الواردة من نموذج المتجر"
        action={settings ? <Link className="text-sm font-medium text-[#1B2A8C] underline" href="/settings/system#store-phone">تعديل رقم خدمة العملاء</Link> : undefined} />
      <div className="flex flex-wrap items-center gap-2">
        {(Object.keys(filters) as (keyof typeof filters)[]).map((value) => (
          <Button key={value} variant={filter === value ? 'default' : 'outline'} size="sm"
            aria-pressed={filter === value} disabled={saving !== undefined}
            onClick={() => { setFilter(value); setPage(1) }}>{filters[value]}</Button>
        ))}
        <Button className="ms-auto" size="sm" variant="outline" disabled={saving !== undefined} onClick={reload}>
          <RefreshCw className="size-4" /> تحديث
        </Button>
      </div>
      {!current ? (
        <div role="status" className="flex items-center justify-center gap-2 p-10"><Loader2 className="size-5 animate-spin" /> جارٍ تحميل الرسائل</div>
      ) : !messages ? (
        <p role="alert" className="rounded-xl border bg-white p-5">تعذّر تحميل الرسائل. <button onClick={reload} className="underline">إعادة المحاولة</button></p>
      ) : messages.length === 0 ? (
        <div className="rounded-xl border bg-white p-10 text-center text-sm text-slate-600">
          <Inbox className="mx-auto mb-3 size-7" /> لا توجد رسائل في هذه القائمة.
        </div>
      ) : messages.map((item) => (
        <article key={item.id} className="min-w-0 space-y-3 rounded-xl border bg-white p-5 [overflow-wrap:anywhere]">
          <div className="flex flex-wrap items-center gap-3">
            <h2 dir="auto" className="font-bold text-slate-900">{item.subject}</h2>
            <span className={item.resolved ? 'text-xs text-emerald-700' : 'text-xs text-amber-700'}>
              {item.resolved ? filters.resolved : filters.open}
            </span>
            <time dateTime={item.createdAt} className="ms-auto text-xs text-slate-500">{date.format(new Date(item.createdAt))}</time>
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            <bdi>{item.name}</bdi>
            <a className="text-[#1B2A8C] underline" href={'tel:' + item.phone.replace(/[^+0-9]/g, '')} dir="ltr">{item.phone}</a>
            {item.orderNumber && <span>رقم الطلب <bdi>{item.orderNumber}</bdi></span>}
          </div>
          <p dir="auto" className="whitespace-pre-wrap text-sm leading-7 text-slate-700">{item.message}</p>
          <Button size="sm" variant="outline" disabled={saving !== undefined} onClick={() => void toggle(item)}>
            {saving === item.id ? <Loader2 className="size-4 animate-spin" /> : item.resolved ? <RotateCcw /> : <Check />}
            {item.resolved ? 'إعادة فتح الرسالة' : 'تحديد كمعالَجة'}
          </Button>
        </article>
      ))}
      {meta && meta.lastPage > 1 && (
        <nav aria-label="صفحات الرسائل" className="flex items-center justify-center gap-4 text-sm">
          <Button variant="outline" disabled={page === 1 || saving !== undefined} onClick={() => setPage(page - 1)}>السابق</Button>
          <span>{page} من {meta.lastPage}</span>
          <Button variant="outline" disabled={page >= meta.lastPage || saving !== undefined} onClick={() => setPage(page + 1)}>التالي</Button>
        </nav>
      )}
    </div>
  )
}

export default function ContactPage() {
  return <DashboardShell><ContactInbox /></DashboardShell>
}
