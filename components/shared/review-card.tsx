import { Star, MessageSquare } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { formatDate } from '@/lib/utils'
import type { Review } from '@/types'

interface ReviewCardProps {
  review: Review
  onReply: () => void
  onModerate: (status: 'approved' | 'rejected') => void
  busy: boolean
}

const reviewStatus = { pending: 'قيد المراجعة', approved: 'معتمد', rejected: 'مرفوض' }

export function ReviewCard({ review, onReply, onModerate, busy }: ReviewCardProps) {
  return (
    <div className="bg-white rounded-xl shadow-sm p-5 flex flex-col gap-3">
      {/* Header */}
      <div className="flex items-center gap-3">
        <img
          src={review.productImage}
          alt={review.productName}
          className="w-12 h-12 rounded-lg object-cover"
        />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-slate-900 truncate">{review.productName}</p>
          <p className="text-xs text-slate-500">{review.customerName}</p>
        </div>
        <span className="text-xs text-slate-500">{reviewStatus[review.status]}</span>
      </div>

      {/* Stars */}
      <div className="flex items-center gap-0.5">
        {Array.from({ length: 5 }, (_, i) => (
          <Star
            key={i}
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
      <div className="flex items-center justify-between pt-2 border-t border-slate-100">
        <span className="text-xs text-slate-400">{formatDate(review.createdAt)}</span>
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
    </div>
  )
}
