'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { X, Star } from 'lucide-react'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Form, FormField, FormItem, FormControl, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { useToast } from '@/hooks/use-toast'
import type { Review } from '@/types'

const reviewSchema = z.object({
  productName: z.string().min(2, 'اسم المنتج مطلوب (حرفان على الأقل)'),
  customerName: z.string().min(2, 'اسم العميل مطلوب (حرفان على الأقل)'),
  rating: z.number().min(1, 'التقييم يجب أن يكون بين 1 و 5').max(5, 'التقييم يجب أن يكون بين 1 و 5'),
  title: z.string().optional(),
  comment: z.string().min(2, 'سبب الرفض مطلوب (حرفان على الأقل)'),
  status: z.enum(['pending', 'approved', 'rejected']),
})

type ReviewFormData = z.infer<typeof reviewSchema>

interface ReviewModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialData?: Partial<Review>
  onSave?: (data: ReviewFormData) => void
}

export function ReviewModal({ open, onOpenChange, initialData, onSave }: ReviewModalProps) {
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(false)

  const form = useForm<ReviewFormData>({
    resolver: zodResolver(reviewSchema),
    defaultValues: {
      productName: initialData?.productName ?? '',
      customerName: initialData?.customerName ?? '',
      rating: initialData?.rating ?? 5,
      title: initialData?.title ?? '',
      comment: initialData?.comment ?? '',
      status: initialData?.status ?? 'pending',
    },
  })

  const onSubmit = async (data: ReviewFormData) => {
    setIsLoading(true)
    await new Promise((r) => setTimeout(r, 800))
    onSave?.(data)
    toast.success('تم حفظ التقييم بنجاح')
    onOpenChange(false)
    form.reset()
    setIsLoading(false)
  }

  const modalTitle = initialData?.id ? 'رفض التقييم' : 'إضافة تقييم'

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
            {modalTitle}
          </span>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col flex-1 overflow-hidden">
            {/* Body */}
            <div className="px-4 sm:px-5 py-4 sm:py-5 space-y-4 overflow-y-auto flex-1">
              {/* Review preview card when editing */}
              {initialData?.customerName && (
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
                            fill: i < (initialData.rating ?? 0) ? '#F59E0B' : 'none',
                            color: i < (initialData.rating ?? 0) ? '#F59E0B' : '#D1D5DB',
                          }}
                        />
                      ))}
                    </div>
                    <span className="text-[13px] font-semibold" style={{ color: '#111827' }}>
                      {initialData.customerName}
                    </span>
                  </div>
                  <p className="text-[12px] text-right" style={{ color: '#6A7282' }}>
                    &quot;{initialData.comment}&quot;
                  </p>
                </div>
              )}

              {/* Reason field */}
              <FormField
                control={form.control}
                name="comment"
                render={({ field }) => (
                  <FormItem>
                    <div
                      className="text-[12px] text-right mb-1.5"
                      style={{ color: '#6A7282' }}
                    >
                      سبب الرفض
                    </div>
                    <FormControl>
                      <Input
                        placeholder=""
                        {...field}
                        className="h-10 text-[13px] text-right"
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

              {/* Additional notes */}
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <div
                      className="text-[12px] text-right mb-1.5"
                      style={{ color: '#6A7282' }}
                    >
                      ملاحظات إضافية (اختياري)
                    </div>
                    <FormControl>
                      <Textarea
                        placeholder="أضف أي سياق إضافي..."
                        rows={3}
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
                  backgroundColor: '#EF4444',
                  borderRadius: '8px',
                  color: '#FFFFFF',
                  border: 'none',
                }}
              >
                {isLoading ? 'جارٍ...' : 'رفض التقييم'}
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
