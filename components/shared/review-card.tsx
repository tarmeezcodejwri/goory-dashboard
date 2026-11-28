import { Star, MessageSquare } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn, formatDate } from '@/lib/utils'
import type { Review } from '@/types'

interface ReviewCardProps {
  review: Review
  onReply: () => void
  onModerate: (status: 'approved' | 'rejected') => void
  busy: boolean
}

const reviewStatus = { pending: 'قيد المراجعة', approved: 'معتمد', rejected: 'مرفوض' }
const reviewStatusStyle = {
  pending: 'bg-amber-50 text-amber-800',
  approved: 'bg-goory-blue-soft text-goory-blue',
  rejected: 'bg-red-50 text-red-700',
}

export function ReviewCard({ review, onReply, onModerate, busy }: ReviewCardProps) {
  return (
    <article className="flex min-w-0 flex-col gap-2.5 rounded-xl border border-goory-border bg-white p-3.5 sm:px-4">
      {/* Header */}
      <div className="flex items-start gap-3">
        <div className="flex-1 min-w-0">
          <p className="truncate text-sm font-medium text-goory-ink">{review.customerName}</p>
          <p className="truncate text-xs text-goory-muted">{review.productName}</p>
        </div>
        <span className={cn('shrink-0 rounded-full px-2 py-0.5 text-[11px]', reviewStatusStyle[review.status])}>{reviewStatus[review.status]}</span>
      </div>

      {/* Stars */}
      <div className="flex items-center gap-0.5" role="img" aria-label={`التقييم ${review.rating} من 5`}>
        {Array.from({ length: 5 }, (_, i) => (
          <Star
            key={i}
            aria-hidden="true"
            className={`h-4 w-4 ${
              i < review.rating
                ? 'fill-amber-400 text-amber-400'
                : 'fill-slate-200 text-slate-200'
            }`}
          />
        ))}
      </div>

      {/* Comment */}
      <p className="text-sm text-slate-600 line-clamp-3">{review.comment}</p>

      {/* Reply preview */}
      {review.reply && (
        <div className="bg-slate-50 rounded-lg p-3 text-xs text-slate-500 border-s-2 border-primary-500">
          <p className="font-medium text-slate-700 mb-1">رد المتجر:</p>
          <p className="line-clamp-2">{review.reply.text}</p>
        </div>
      )}

      {/* Footer */}
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-goory-muted">{formatDate(review.createdAt)}</span>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={onReply} className="h-7 text-xs gap-1">
            <MessageSquare className="h-3 w-3" />
            رد
          </Button>
          {review.status !== 'approved' && <Button variant="outline" size="sm" disabled={busy}
            onClick={() => onModerate('approved')}>اعتماد</Button>}
          {review.status !== 'rejected' && <Button variant="ghost" size="sm" disabled={busy}
            className="text-red-700" onClick={() => onModerate('rejected')}>رفض</Button>}
        </div>
      </div>
    </article>
  )
}
