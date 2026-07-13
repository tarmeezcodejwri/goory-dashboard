'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { X, ImageIcon } from 'lucide-react'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Form, FormField, FormItem, FormControl, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { useToast } from '@/hooks/use-toast'
import type { Banner } from '@/types'

const bannerSchema = z.object({
  title: z.string().min(3, 'العنوان مطلوب (3 أحرف على الأقل)'),
  titleEn: z.string().optional(),
  image: z.string().min(1, 'صورة البانر مطلوبة'),
  link: z.string().min(1, 'الرابط المستهدف مطلوب'),
  couponCode: z.string().optional(),
  order: z.number().int().min(0, 'الترتيب يجب أن يكون صفراً أو أكثر'),
  status: z.enum(['active', 'inactive']),
})

import { BannerService } from '@/lib/api-services'

type BannerFormData = z.infer<typeof bannerSchema>

interface BannerModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialData?: Partial<Banner>
  onSave?: (data: BannerFormData) => void
}

export function BannerModal({ open, onOpenChange, initialData, onSave }: BannerModalProps) {
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(false)

  const form = useForm<BannerFormData>({
    resolver: zodResolver(bannerSchema),
    defaultValues: {
      title: initialData?.title ?? '',
      titleEn: '',
      image: initialData?.image ?? '',
      link: initialData?.link ?? '',
      couponCode: '',
      order: initialData?.order ?? 0,
      status: initialData?.status ?? 'active',
    },
  })

  const onSubmit = async (data: BannerFormData) => {
    setIsLoading(true)
    try {
      if (initialData?.id) {
        await BannerService.update(initialData.id, data)
        toast.success('تم حفظ البانر بنجاح')
      } else {
        await BannerService.create(data)
        toast.success('تم إضافة البانر بنجاح')
      }
      onSave?.(data)
      onOpenChange(false)
      form.reset()
    } catch (err: any) {
      toast.error(err.message || 'حدث خطأ أثناء حفظ البانر')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="p-0 overflow-hidden gap-0 flex flex-col"
        style={{
          maxWidth: '520px',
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
          <span className="text-[16px] font-bold" style={{ color: '#1B2A8C' }}>
            {initialData?.id ? 'تعديل البانر' : 'اضافة نافذة منبثقة'}
          </span>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col flex-1 overflow-hidden">
            <div className="px-4 sm:px-5 py-4 sm:py-5 space-y-4 overflow-y-auto flex-1">
              {/* Image Upload */}
              <div className="space-y-1.5">
                <div className="text-[12px] text-right" style={{ color: '#6A7282' }}>الصوره</div>
                <div
                  className="w-full h-[80px] rounded-lg flex flex-col items-center justify-center gap-1 cursor-pointer hover:bg-slate-50 transition-colors"
                  style={{
                    border: '1.5px dashed #D1D5DB',
                    backgroundColor: '#FAFAFA',
                  }}
                >
                  <ImageIcon className="h-5 w-5" style={{ color: '#9CA3AF' }} />
                  <span className="text-[12px]" style={{ color: '#9CA3AF' }}>
                    ارفع أيقونة SVG أو اختر من المكتبة
                  </span>
                </div>
              </div>

              {/* Target Link */}
              <FormField
                control={form.control}
                name="link"
                render={({ field }) => (
                  <FormItem>
                    <div className="text-[12px] text-right mb-1.5" style={{ color: '#6A7282' }}>
                      الرابط المستهدف
                    </div>
                    <FormControl>
                      <Input
                        placeholder="/category/phones"
                        {...field}
                        dir="ltr"
                        className="h-10 text-[13px] text-left"
                        style={{ border: '1px solid #E2E4E9', borderRadius: '8px' }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Coupon code */}
              <FormField
                control={form.control}
                name="couponCode"
                render={({ field }) => (
                  <FormItem>
                    <div className="text-[12px] text-right mb-1.5" style={{ color: '#6A7282' }}>
                      كود الخصم
                    </div>
                    <FormControl>
                      <Input
                        placeholder="اختر"
                        {...field}
                        className="h-10 text-[13px] text-right"
                        style={{ border: '1px solid #E2E4E9', borderRadius: '8px' }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Footer */}
            <div
              className="flex items-center gap-2 sm:gap-2.5 px-4 sm:px-5 py-3 sm:py-4 border-t flex-shrink-0"
              style={{ borderColor: '#E2E4E9', backgroundColor: '#F9FAFB' }}
            >
              <Button
                type="submit"
                disabled={isLoading}
                className="flex-1 h-[38px] text-[13px] font-medium"
                style={{ backgroundColor: '#1B2A8C', borderRadius: '8px', color: '#FFFFFF', border: 'none' }}
              >
                {isLoading ? 'جارٍ الحفظ...' : 'حفظ الرابط'}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="flex-1 h-[38px] text-[13px] font-medium"
                style={{ borderColor: '#E2E4E9', color: '#374151', backgroundColor: '#FFFFFF', borderRadius: '8px' }}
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
