'use client'

import { useId, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { X, Star } from 'lucide-react'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Form, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { Textarea } from '@/components/ui/textarea'
import { useToast } from '@/hooks/use-toast'
import type { Review } from '@/types'

const replySchema = z.object({
  reply: z.string().min(5, 'الرد يجب أن يكون 5 أحرف على الأقل'),
})

import { ReviewService } from '@/lib/api-services'

type ReplyFormData = z.infer<typeof replySchema>

interface ReviewReplyModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  review: Review | null
  onSave?: () => void
}

export function ReviewReplyModal({ open, onOpenChange, review, onSave }: ReviewReplyModalProps) {
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(false)
  const replyId = useId()

  const form = useForm<ReplyFormData>({
    resolver: zodResolver(replySchema),
    defaultValues: { reply: review?.reply?.text ?? '' },
  })

  const onSubmit = async (data: ReplyFormData) => {
    if (!review) return
    setIsLoading(true)
    try {
      const response = await ReviewService.reply(review.id, data.reply)
      if (!response.success) throw new Error(response.message || 'تعذّر تأكيد حفظ الرد')
      toast.success('تم إرسال الرد بنجاح')
      onSave?.()
      onOpenChange(false)
      form.reset()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'حدث خطأ أثناء إرسال الرد')
    } finally {
      setIsLoading(false)
    }
  }

  if (!review) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className="w-[calc(100vw-24px)] max-w-[480px]" dir="rtl">
        {/* Header */}
        <div
          className="flex shrink-0 items-center justify-between border-b border-goory-border px-4 py-3 sm:px-5"
        >
          <DialogTitle className="text-base font-bold text-goory-blue">الرد على التقييم</DialogTitle>
          <Button
            type="button"
            aria-label="إغلاق نافذة الرد"
            variant="ghost"
            size="icon"
            onClick={() => onOpenChange(false)}
          >
            <X className="size-4 text-goory-muted" />
          </Button>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex min-h-0 flex-col overflow-hidden">
            {/* Body */}
            <div className="px-4 sm:px-5 py-4 sm:py-5 space-y-4 overflow-y-auto flex-1">
              {/* Review Preview Card */}
              <div
                className="rounded-lg px-4 py-3 space-y-1"
                style={{ border: '1px solid #E2E4E9', backgroundColor: '#FAFAFA' }}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[13px] font-semibold text-goory-ink">{review.customerName}</span>
                  <div role="img" aria-label={`التقييم ${review.rating} من 5`} className="flex shrink-0 gap-0.5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        aria-hidden="true"
                        className="size-4"
                        style={{
                          fill: i < review.rating ? '#F59E0B' : 'none',
                          color: i < review.rating ? '#F59E0B' : '#D1D5DB',
                        }}
                      />
                    ))}
                  </div>
                </div>
                <p className="text-[12px] text-right" style={{ color: '#6A7282' }}>
                  &quot;{review.comment}&quot;
                </p>
              </div>

              {/* Reply textarea */}
              <FormField
                control={form.control}
                name="reply"
                render={({ field, fieldState }) => (
                  <FormItem>
                    <FormLabel htmlFor={replyId} className="text-xs text-goory-muted">ردّك</FormLabel>
                    <Textarea
                      id={replyId}
                      aria-invalid={fieldState.invalid}
                      aria-describedby={fieldState.invalid ? `${replyId}-error` : undefined}
                      placeholder="شكراً جزيلاً على تقييمك الرائع! يسعدنا أنك استمتعت بتجربة الجوري..."
                      rows={4}
                      {...field}
                      className="min-h-24 resize-none border-goory-border bg-white text-start text-[13px]"
                    />
                    <FormMessage id={`${replyId}-error`} />
                  </FormItem>
                )}
              />

              <p className="text-[11px] text-right" style={{ color: '#9CA3AF' }}>
                سيظهر هذا الرد بشكل علني أسفل التقييم.
              </p>
            </div>

            {/* Footer */}
            <div
              className="flex shrink-0 flex-row-reverse items-center gap-2 border-t border-goory-border bg-goory-canvas px-4 py-3 sm:px-5"
            >
              <Button
                type="submit"
                disabled={isLoading}
                className="h-[38px] px-5 text-[13px] font-medium"
                style={{
                  backgroundColor: '#1B2A8C',
                  borderRadius: '8px',
                  color: '#FFFFFF',
                  border: 'none',
                }}
              >
                {isLoading ? 'جارٍ النشر...' : 'نشر الرد'}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="h-[38px] px-5 text-[13px] font-medium"
                style={{
                  borderColor: '#E2E4E9',
                  color: '#374151',
                  backgroundColor: '#FFFFFF',
                  borderRadius: '8px',
                }}
              >
                إلغاء
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
