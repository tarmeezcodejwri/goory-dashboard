'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { X, Star } from 'lucide-react'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Form, FormField, FormItem, FormControl, FormMessage } from '@/components/ui/form'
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
      <DialogContent
        showCloseButton={false}
        className="p-0 overflow-hidden gap-0 flex flex-col"
        style={{
          maxWidth: '480px',
          width: '95vw',
          borderRadius: '16px',
          boxShadow: '0px 8px 40px rgba(0,0,0,0.12)',
        }}
        dir="rtl"
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-4 sm:px-5 py-3 sm:py-4 border-b flex-shrink-0"
          style={{ borderColor: '#E2E4E9' }}
        >
          <button
            onClick={() => onOpenChange(false)}
            className="flex items-center justify-center w-7 h-7 rounded-md hover:bg-slate-100 transition-colors"
          >
            <X className="h-4 w-4" style={{ color: '#9CA3AF' }} />
          </button>
          <span
            className="text-[16px] font-bold"
            style={{ color: '#1B2A8C', lineHeight: '24px' }}
          >
            الرد على التقييم
          </span>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col flex-1 overflow-hidden">
            {/* Body */}
            <div className="px-4 sm:px-5 py-4 sm:py-5 space-y-4 overflow-y-auto flex-1">
              {/* Review Preview Card */}
              <div
                className="rounded-lg px-4 py-3 space-y-1"
                style={{ border: '1px solid #E2E4E9', backgroundColor: '#FAFAFA' }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex gap-0.5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className="h-4 w-4"
                        style={{
                          fill: i < review.rating ? '#F59E0B' : 'none',
                          color: i < review.rating ? '#F59E0B' : '#D1D5DB',
                        }}
                      />
                    ))}
                  </div>
                  <span className="text-[13px] font-semibold" style={{ color: '#111827' }}>
                    {review.customerName}
                  </span>
                </div>
                <p className="text-[12px] text-right" style={{ color: '#6A7282' }}>
                  &quot;{review.comment}&quot;
                </p>
              </div>

              {/* Reply textarea */}
              <FormField
                control={form.control}
                name="reply"
                render={({ field }) => (
                  <FormItem>
                    <div
                      className="text-[12px] text-right mb-1.5"
                      style={{ color: '#6A7282' }}
                    >
                      ردّك
                    </div>
                    <FormControl>
                      <Textarea
                        placeholder="شكراً جزيلاً على تقييمك الرائع! يسعدنا أنك استمتعت بتجربة الجوري..."
                        rows={4}
                        {...field}
                        className="text-[13px] text-right resize-none"
                        style={{
                          border: '1px solid #E2E4E9',
                          borderRadius: '8px',
                          backgroundColor: '#FFFFFF',
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <p className="text-[11px] text-right" style={{ color: '#9CA3AF' }}>
                سيظهر هذا الرد بشكل علني أسفل التقييم.
              </p>
            </div>

            {/* Footer */}
            <div
              className="flex flex-col-reverse sm:flex-row items-center gap-2 sm:gap-2.5 px-4 sm:px-5 py-3 sm:py-4 border-t flex-shrink-0"
              style={{ borderColor: '#E2E4E9', backgroundColor: '#F9FAFB' }}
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
