'use client'

import { useCallback, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { DashboardShell } from '@/components/layout/dashboard-shell'
import { PageHeader } from '@/components/layout/page-header'
import { ReviewCard } from '@/components/shared/review-card'
import { ReviewReplyModal } from '@/components/modals/review-reply-modal'
import { Button } from '@/components/ui/button'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { ReviewService } from '@/lib/api-services'
import { usePaginatedList } from '@/hooks/use-paginated-list'
import { useToast } from '@/hooks/use-toast'
import type { Review, ReviewStatus } from '@/types'

export default function ReviewsPage() {
  const { toast } = useToast()
  const [selectedReview, setSelectedReview] = useState<Review>()
  const [filter, setFilter] = useState<ReviewStatus | 'all'>('all')
  const [saving, setSaving] = useState<string>()
  const fetchReviews = useCallback((page: number, _search: string, signal: AbortSignal) =>
    ReviewService.getAll({ page, perPage: 12, status: filter === 'all' ? undefined : filter }, signal), [filter])
  const { data, meta, error, reload, isLoading, setPage } = usePaginatedList(fetchReviews)

  async function moderate(id: string, status: 'approved' | 'rejected') {
    setSaving(id)
    try {
      const response = await ReviewService.update(id, status)
      if (!response.success) throw new Error(response.message || 'تعذّر تأكيد تحديث التقييم')
      reload()
      toast.success('تم تحديث حالة التقييم')
    } catch (failure) {
      toast.error('تعذّر تحديث التقييم', failure instanceof Error ? failure.message : undefined)
    } finally {
      setSaving(undefined)
    }
  }

  return (
    <DashboardShell>
      <div className="space-y-5">
        <PageHeader title="التقييمات" description="إدارة تقييمات العملاء على المنتجات" />
        <Select value={filter} onValueChange={(value) => {
          if (!value) return
          setFilter(value)
          setPage(1)
        }}>
          <SelectTrigger aria-label="حالة التقييم"><SelectValue /></SelectTrigger>
          <SelectContent dir="rtl">
            <SelectItem value="all">جميع التقييمات</SelectItem>
            <SelectItem value="pending">قيد المراجعة</SelectItem>
            <SelectItem value="approved">معتمد</SelectItem>
            <SelectItem value="rejected">مرفوض</SelectItem>
          </SelectContent>
        </Select>
        {isLoading ? (
          <div role="status" aria-label="جارٍ تحميل التقييمات" className="flex h-40 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-[#1B2A8C]" />
          </div>
        ) : error ? (
          <div role="alert" className="space-y-2 rounded-xl border bg-white p-4">
            <p>تعذّر تحميل التقييمات. {error}</p>
            <Button variant="outline" onClick={reload}>إعادة المحاولة</Button>
          </div>
        ) : (
          <>
            {!data.length && <p className="rounded-xl border bg-white p-4 text-sm">لا توجد تقييمات</p>}
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {data.map((review) => <ReviewCard key={review.id} review={review} busy={!!saving}
                onReply={() => setSelectedReview(review)} onModerate={(status) => moderate(review.id, status)} />)}
            </div>
            {meta && meta.lastPage > 1 && (
              <nav aria-label="صفحات التقييمات" className="flex items-center gap-2">
                <Button variant="outline" disabled={meta.currentPage <= 1} onClick={() => setPage(meta.currentPage - 1)}>السابق</Button>
                <span>{meta.currentPage} / {meta.lastPage}</span>
                <Button variant="outline" disabled={meta.currentPage >= meta.lastPage} onClick={() => setPage(meta.currentPage + 1)}>التالي</Button>
              </nav>
            )}
          </>
        )}
      </div>
      {selectedReview && <ReviewReplyModal key={selectedReview.id} open review={selectedReview}
        onOpenChange={(open) => { if (!open) setSelectedReview(undefined) }} onSave={reload} />}
    </DashboardShell>
  )
}
