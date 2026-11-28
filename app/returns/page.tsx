'use client'

import { useCallback, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { DashboardShell } from '@/components/layout/dashboard-shell'
import { PageHeader } from '@/components/layout/page-header'
import { ReturnRequestCard } from '@/components/shared/return-request-card'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { usePaginatedList } from '@/hooks/use-paginated-list'
import { RETURN_STATUS_LABELS, ReturnsService, type ReturnStatus } from '@/lib/returns-service'

const FILTERS: (ReturnStatus | 'all')[] = ['pending', 'approved', 'completed', 'rejected', 'all']

export default function ReturnsPage() {
  const [filter, setFilter] = useState<ReturnStatus | 'all'>('pending')
  const fetchReturns = useCallback((page: number, _search: string, signal: AbortSignal) =>
    ReturnsService.list({ page, status: filter === 'all' ? undefined : filter }, signal), [filter])
  const { data, meta, error, reload, isLoading, setPage } = usePaginatedList(fetchReturns)

  return (
    <DashboardShell>
      <div className="space-y-5">
        <PageHeader title="طلبات الإرجاع" description="مراجعة طلبات إرجاع المنتجات من العملاء وتسجيل القرار" />
        <Select value={filter} onValueChange={(value) => {
          if (!value) return
          setFilter(value as ReturnStatus | 'all')
          setPage(1)
        }}>
          <SelectTrigger aria-label="حالة طلب الإرجاع" className="w-56"><SelectValue /></SelectTrigger>
          <SelectContent dir="rtl">
            {FILTERS.map((value) => (
              <SelectItem key={value} value={value}>{value === 'all' ? 'جميع الطلبات' : RETURN_STATUS_LABELS[value]}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        {isLoading ? (
          <div role="status" aria-label="جارٍ تحميل طلبات الإرجاع" className="flex h-40 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-[#1B2A8C]" />
          </div>
        ) : error ? (
          <div role="alert" className="space-y-2 rounded-xl border bg-white p-4">
            <p>تعذّر تحميل طلبات الإرجاع. {error}</p>
            <Button variant="outline" onClick={reload}>إعادة المحاولة</Button>
          </div>
        ) : (
          <>
            {!data.length && <p className="rounded-xl border bg-white p-4 text-sm">لا توجد طلبات إرجاع بهذه الحالة</p>}
            <div className="grid gap-4 lg:grid-cols-2">
              {data.map((request) => <ReturnRequestCard key={request.id} request={request} onChanged={reload} showOrder />)}
            </div>
            {meta && meta.lastPage > 1 && (
              <nav aria-label="صفحات طلبات الإرجاع" className="flex items-center gap-2">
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
