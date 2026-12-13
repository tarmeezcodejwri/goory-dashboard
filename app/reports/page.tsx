'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { CheckCircle2, Clock3, Download, Loader2, Package, RotateCcw, ShoppingCart, Users, XCircle } from 'lucide-react'
import { DashboardShell } from '@/components/layout/dashboard-shell'
import { PageHeader } from '@/components/layout/page-header'
import { StatCard } from '@/components/dashboard/stat-card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { CurrencyAmount } from '@/components/shared/currency-amount'
import { apiRequest } from '@/lib/api-client'
import { formatNumber } from '@/lib/utils'
import type { OrderPaymentSummary } from '@/types'

type SalesRow = { id: number; title: string; orderCount: number; revenue: number }
type ReportDates = { from: string; to: string }
type LocalizedName = { ar: string | null; en: string | null }

interface OrderReport {
  from: string | null
  to: string | null
  orders: { total: number; paid: number; pending: number; cancelled: number; refunded: number }
  payments?: OrderPaymentSummary
  clients: { activeCount: number }
  inventory: { totalQuantity: number }
  salesBreakdown: {
    byProduct: Array<{ productId: number; productName: LocalizedName; orderCount: number; revenue: number }>
    byCategory: Array<{ categoryId: number; categoryName: LocalizedName; orderCount: number; revenue: number }>
  }
}

const orderMetrics = [
  { key: 'total', title: 'إجمالي الطلبات', icon: ShoppingCart },
  { key: 'paid', title: 'مدفوعة', icon: CheckCircle2 },
  { key: 'pending', title: 'بانتظار الدفع', icon: Clock3 },
  { key: 'cancelled', title: 'ملغاة', icon: XCircle },
  { key: 'refunded', title: 'مستردة بالكامل', icon: RotateCcw },
] as const

const paymentMetrics = [
  { key: 'paidOrderValue', title: 'قيمة الطلبات المدفوعة' },
  { key: 'gatewayRefundsOnPaidOrders', title: 'الاسترداد المسجّل على الطلبات المدفوعة' },
  { key: 'netPaidOrderValue', title: 'صافي قيمة الطلبات المدفوعة' },
] as const

const reportSections = ['بنود الطلبات حسب المنتج', 'بنود الطلبات حسب التصنيف'] as const
const breakdownHeadings = ['الاسم', 'عدد الطلبات', 'قيمة البنود (ر.س)']
const emptyDates: ReportDates = { from: '', to: '' }

function csvCell(value: string | number): string {
  if (typeof value === 'number') return String(value)
  const couldBeFormula = /^[=+@-]/.test(value.trimStart()) || ['\t', '\r', '\n'].includes(value.charAt(0))
  const safe = couldBeFormula ? `'${value}` : value
  return `"${safe.replaceAll('"', '""')}"`
}

function downloadReport(report: OrderReport, products: SalesRow[], categories: SalesRow[]) {
  const payments = report.payments
  const rows = [
    ['تاريخ البداية', report.from ?? ''],
    ['تاريخ النهاية', report.to ?? ''],
    ...orderMetrics.map(({ title, key }) => [title, report.orders[key]]),
    ...(payments ? paymentMetrics.map(({ title, key }) => [`${title} (ر.س)`, payments[key]]) : []),
    ['العملاء النشطون حاليًا', report.clients.activeCount],
    ['وحدات المخزون الحالية', report.inventory.totalQuantity],
    [],
    [reportSections[0]],
    breakdownHeadings,
    ...products.map(({ title, orderCount, revenue }) => [title, orderCount, revenue]),
    [],
    [reportSections[1]],
    breakdownHeadings,
    ...categories.map(({ title, orderCount, revenue }) => [title, orderCount, revenue]),
  ]
  const csv = rows.map((row) => row.map(csvCell).join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8;' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `goory-orders-${report.from ?? 'start'}-${report.to ?? 'latest'}.csv`
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function SalesBreakdown({ title, rows }: { title: string; rows: SalesRow[] }) {
  return (
    <section className="overflow-hidden rounded-xl border bg-white">
      <h2 className="px-4 pt-4 text-base font-semibold text-slate-900">{title}</h2>
      <Table>
        <TableHeader>
          <TableRow>
            {breakdownHeadings.map((heading) => <TableHead key={heading} className="text-start">{heading}</TableHead>)}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.length === 0 && <TableRow><TableCell colSpan={3}>لا توجد بنود طلبات</TableCell></TableRow>}
          {rows.map((row) => (
            <TableRow key={row.id}>
              <TableCell>{row.title}</TableCell>
              <TableCell>{formatNumber(row.orderCount)}</TableCell>
              <TableCell><CurrencyAmount className="tabular-nums" value={row.revenue} /></TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </section>
  )
}

function ReportsContent() {
  const [draft, setDraft] = useState<ReportDates>(emptyDates)
  const [dates, setDates] = useState<ReportDates>(emptyDates)
  const [result, setResult] = useState<OrderReport | 'failed' | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    const query = new URLSearchParams()
    if (dates.from) query.set('from', dates.from)
    if (dates.to) query.set('to', dates.to)
    void apiRequest<OrderReport>(`/reports/orders?${query}`, { signal: controller.signal }).then(({ data, success }) => {
      if (!success || !data) throw new Error('Incomplete order report')
      if (!controller.signal.aborted) setResult(data)
    }).catch(() => {
      if (!controller.signal.aborted) setResult('failed')
    })
    return () => controller.abort()
  }, [dates])

  function loadReport(nextDates: ReportDates) {
    setResult(null)
    setDates({ ...nextDates })
  }

  function applyDates(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    loadReport(draft)
  }

  const report = result === 'failed' ? null : result
  const payments = report?.payments
  const products = report?.salesBreakdown.byProduct.map(({ productId, productName, ...row }) => ({
    id: productId, title: productName.ar || productName.en || '—', ...row,
  })).sort((a, b) => b.orderCount - a.orderCount || a.id - b.id) ?? []
  const categories = report?.salesBreakdown.byCategory.map(({ categoryId, categoryName, ...row }) => ({
    id: categoryId, title: categoryName.ar || categoryName.en || '—', ...row,
  })).sort((a, b) => b.orderCount - a.orderCount || a.id - b.id) ?? []

  return (
    <div className="space-y-5">
        <PageHeader
          title="التقارير"
          description="حالة الطلبات وبنودها بحسب تاريخ الإنشاء بتوقيت الرياض"
          action={
            <Button variant="outline" disabled={!report} onClick={() => report && downloadReport(report, products, categories)}>
              <Download aria-hidden="true" /> تنزيل CSV
            </Button>
          }
        />
        <form onSubmit={applyDates} className="flex flex-wrap items-end gap-3 rounded-xl border bg-white p-4">
          <label className="grid gap-1.5 text-sm">
            من تاريخ
            <Input dir="ltr" type="date" value={draft.from} max={draft.to || undefined}
              onChange={(event) => setDraft({ ...draft, from: event.target.value })} />
          </label>
          <label className="grid gap-1.5 text-sm">
            إلى تاريخ
            <Input dir="ltr" type="date" value={draft.to} min={draft.from || undefined}
              onChange={(event) => setDraft({ ...draft, to: event.target.value })} />
          </label>
          <Button type="submit">تطبيق</Button>
          <Button type="button" variant="ghost" onClick={() => { setDraft(emptyDates); loadReport(emptyDates) }}>مسح التواريخ</Button>
        </form>
        {result === 'failed' ? (
          <div role="alert" className="space-y-2 rounded-xl border bg-white p-4">
            <p>تعذّر تحميل التقرير.</p>
            <Button variant="outline" onClick={() => loadReport(dates)}>إعادة المحاولة</Button>
          </div>
        ) : report ? (
          <>
            <p className="text-sm text-slate-600">
              {report.from || report.to ? (
                <>الفترة من <bdi>{report.from ?? 'بداية السجل'}</bdi> إلى <bdi>{report.to ?? 'أحدث طلب'}</bdi></>
              ) : 'الفترة تشمل سجل الطلبات كاملاً'}
            </p>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
              {orderMetrics.map(({ key, title, icon }) => (
                <StatCard key={key} title={title} value={formatNumber(report.orders[key])} icon={icon} />
              ))}
            </div>
            {payments ? (
              <section aria-labelledby="report-payment-summary" className="space-y-3">
                <h2 id="report-payment-summary" className="text-base font-semibold">ملخص الطلبات المدفوعة</h2>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {paymentMetrics.map(({ key, title }) => (
                    <StatCard key={key} title={title} value={<CurrencyAmount value={payments[key]} />} />
                  ))}
                </div>
                <p className="text-sm text-slate-600">تشمل القيمة رصيد المحفظة المستخدم في الطلبات المدفوعة. وتُستبعد الطلبات المستردة بالكامل.</p>
              </section>
            ) : (
              <p className="text-sm text-slate-600">ملخص الطلبات المدفوعة غير متاح حاليًا.</p>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <StatCard title="العملاء النشطون حاليًا" value={formatNumber(report.clients.activeCount)} icon={Users} />
              <StatCard title="وحدات المخزون الحالية" value={formatNumber(report.inventory.totalQuantity)} icon={Package} />
            </div>
            <p className="text-sm text-slate-600">تعكس البطاقات حالة الدفع الحالية. تُحسب الطلبات الملغاة حسب حالة الطلب. تعرض الجداول قيمة البنود في الفترة لجميع الحالات.</p>
            <div className="grid gap-4 xl:grid-cols-2">
              <SalesBreakdown title={reportSections[0]} rows={products} />
              <SalesBreakdown title={reportSections[1]} rows={categories} />
            </div>
          </>
        ) : (
          <div role="status" aria-label="جارٍ تحميل التقرير" className="flex h-40 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-[#1B2A8C]" />
          </div>
        )}
    </div>
  )
}

export default function ReportsPage() {
  return <DashboardShell><ReportsContent /></DashboardShell>
}
