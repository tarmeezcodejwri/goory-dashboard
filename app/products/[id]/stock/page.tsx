'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { DashboardShell } from '@/components/layout/dashboard-shell'
import { PageHeader } from '@/components/layout/page-header'
import { Button, buttonVariants } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { apiRequest } from '@/lib/api-client'
import { ProductService } from '@/lib/api-services'
import { formatNumber } from '@/lib/utils'

const reasons = {
  order_placed: 'حجز لطلب جديد',
  order_cancelled: 'إلغاء طلب',
  payment_expired: 'انتهاء مهلة الدفع',
  manual_adjustment: 'تعديل يدوي',
  catalog_import: 'استيراد المنتجات',
}

const actors = {
  admin: 'موظف',
  customer: 'عميل',
  system: 'النظام',
}

const movementDate = new Intl.DateTimeFormat('ar-SA', {
  calendar: 'gregory',
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Riyadh',
})

interface Movement {
  id: number
  optionName: string | null
  sku: string | null
  orderNumber: string | null
  actorType: keyof typeof actors
  actorId: number | null
  reason: keyof typeof reasons
  quantityChange: number
  quantityAfter: number
  createdAt: string
}

type History = { rows: Movement[]; lastPage: number } | 'failed'

function StockHistory({ id }: { id: string }) {
  const [productName, setProductName] = useState('')
  const [page, setPage] = useState(1)
  const [attempt, setAttempt] = useState(0)
  const [history, setHistory] = useState<History | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    void ProductService.getById(id, controller.signal).then(({ data }) => {
      if (!controller.signal.aborted) setProductName(data?.name ?? '')
    }).catch(() => {})
    return () => controller.abort()
  }, [id])

  useEffect(() => {
    const controller = new AbortController()
    const path = `/products/${id}/stock-movements?page=${page}`
    void apiRequest<Movement[]>(path, { signal: controller.signal }).then(({ data, meta }) => {
      if (!controller.signal.aborted) setHistory({ rows: data ?? [], lastPage: meta?.lastPage ?? 1 })
    }).catch(() => {
      if (!controller.signal.aborted) setHistory('failed')
    })
    return () => controller.abort()
  }, [id, page, attempt])

  function goToPage(next: number) {
    setHistory(null)
    setPage(next)
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="حركة المخزون"
        description={productName}
        action={<Link href="/products" className={buttonVariants({ variant: 'outline' })}>المنتجات</Link>}
      />
      {history === null && <p role="status" className="text-sm text-goory-muted">جارٍ تحميل حركة المخزون…</p>}
      {history === 'failed' && (
        <div role="alert" className="space-y-2 rounded-xl border bg-white p-4">
          <p>تعذّر تحميل حركة المخزون.</p>
          <Button variant="outline" onClick={() => { setHistory(null); setAttempt(attempt + 1) }}>
            إعادة المحاولة
          </Button>
        </div>
      )}
      {history && history !== 'failed' && (
        <section className="overflow-hidden rounded-xl border bg-white" aria-label="سجل حركة المخزون">
          <Table>
            <TableHeader>
              <TableRow>
                {['التاريخ', 'الصنف', 'السبب', 'التغيير', 'الرصيد بعد الحركة', 'الطلب', 'الجهة'].map((heading) => (
                  <TableHead key={heading} className="text-start">{heading}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {history.rows.length === 0 && (
                <TableRow><TableCell colSpan={7}>لا توجد حركات مخزون مسجّلة.</TableCell></TableRow>
              )}
              {history.rows.map((movement) => (
                <TableRow key={movement.id}>
                  <TableCell>{movementDate.format(new Date(movement.createdAt))}</TableCell>
                  <TableCell>
                    {movement.optionName ?? 'المنتج الأساسي'}
                    {movement.sku && <div dir="ltr" className="text-start text-xs text-goory-muted">{movement.sku}</div>}
                  </TableCell>
                  <TableCell>{reasons[movement.reason] ?? movement.reason}</TableCell>
                  <TableCell>
                    <bdi dir="ltr" className={movement.quantityChange < 0 ? 'text-red-700' : 'text-green-700'}>
                      {movement.quantityChange > 0 ? '+' : ''}{formatNumber(movement.quantityChange)}
                    </bdi>
                  </TableCell>
                  <TableCell>{formatNumber(movement.quantityAfter)}</TableCell>
                  <TableCell><bdi>{movement.orderNumber ?? '—'}</bdi></TableCell>
                  <TableCell>
                    {actors[movement.actorType]}
                    {movement.actorId !== null && <span> · {formatNumber(movement.actorId)}</span>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {history.lastPage > 1 && (
            <nav aria-label="صفحات حركة المخزون" className="flex items-center justify-between gap-3 border-t p-3">
              <Button variant="outline" disabled={page <= 1} onClick={() => goToPage(page - 1)}>السابق</Button>
              <span className="text-sm">{formatNumber(page)} من {formatNumber(history.lastPage)}</span>
              <Button variant="outline" disabled={page >= history.lastPage} onClick={() => goToPage(page + 1)}>التالي</Button>
            </nav>
          )}
        </section>
      )}
    </div>
  )
}

export default function ProductStockPage() {
  const { id } = useParams<{ id: string }>()

  return (
    <DashboardShell>
      {/^\d+$/.test(id) ? <StockHistory key={id} id={id} /> : <p role="alert">معرّف المنتج غير صالح.</p>}
    </DashboardShell>
  )
}
