'use client'

import { useState, useEffect, useCallback } from 'react'
import { DashboardShell } from '@/components/layout/dashboard-shell'
import { PageHeader } from '@/components/layout/page-header'
import { ReviewCard } from '@/components/shared/review-card'
import { ReviewReplyModal } from '@/components/modals/review-reply-modal'
import { DeleteConfirmModal } from '@/components/modals/delete-confirm-modal'
import { ReviewService } from '@/lib/api-services'
import { useToast } from '@/hooks/use-toast'
import { Loader2 } from 'lucide-react'
import type { Review } from '@/types'

export default function ReviewsPage() {
  const { toast } = useToast()
  const [reviews, setReviews] = useState<Review[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [replyModalOpen, setReplyModalOpen] = useState(false)
  const [deleteModalOpen, setDeleteModalOpen] = useState(false)
  const [selectedReview, setSelectedReview] = useState<Review | null>(null)

  const fetchReviews = useCallback(async () => {
    setIsLoading(true)
    try {
      const res = await ReviewService.getAll()
      if (res.success && res.data) {
        setReviews(res.data)
      } else {
        setReviews([])
        toast.error('فشل في تحميل التقييمات', res.message || 'حدث خطأ في استجابة الخادم')
      }
    } catch (err: any) {
      setReviews([])
      toast.error('خطأ أثناء تحميل التقييمات', err.message || 'يرجى التحقق من اتصالك بالإنترنت')
    } finally {
      setIsLoading(false)
    }
  }, [toast])

  useEffect(() => {
    fetchReviews()
  }, [fetchReviews])

  return (
    <DashboardShell>
      <div className="space-y-6">
        <PageHeader title="التقييمات" description="إدارة تقييمات العملاء على المنتجات" />

        {isLoading ? (
          <div className="flex h-40 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-[#1B2A8C]" />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {reviews.map((review) => (
              <ReviewCard
                key={review.id}
                review={review}
                onReply={() => {
                  setSelectedReview(review)
                  setReplyModalOpen(true)
                }}
                onDelete={() => {
                  setSelectedReview(review)
                  setDeleteModalOpen(true)
                }}
              />
            ))}
          </div>
        )}

        <ReviewReplyModal
          open={replyModalOpen}
          onOpenChange={(o: boolean) => { setReplyModalOpen(o); if (!o) setSelectedReview(null) }}
          review={selectedReview}
          onSave={fetchReviews}
        />
        <DeleteConfirmModal
          open={deleteModalOpen}
          onOpenChange={setDeleteModalOpen}
          title="تأكيد حذف التقييم"
          itemName={`تقييم ${selectedReview?.customerName ?? ''}`}
          onConfirm={async () => {
            if (selectedReview) {
              try {
                await ReviewService.delete(selectedReview.id)
                toast.success('تم حذف التقييم بنجاح')
                fetchReviews()
              } catch (err) {
                toast.error('فشل حذف التقييم')
              }
            }
            setDeleteModalOpen(false)
            setSelectedReview(null)
          }}
        />
      </div>
    </DashboardShell>
  )
}
