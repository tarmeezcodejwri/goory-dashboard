'use client'

import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { X } from 'lucide-react'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Form, FormField, FormItem, FormControl, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import type { Coupon } from '@/types'

const couponSchema = z.object({
  code: z.string().min(3, 'كود الكوبون مطلوب (3 أحرف على الأقل)'),
  discountType: z.enum(['percentage', 'fixed']),
  discountValue: z.number().min(1, 'القيمة يجب أن تكون أكبر من صفر'),
  minOrderValue: z.number().min(0, 'الحد الأدنى للطلب يجب أن يكون صفراً أو أكثر'),
  usageLimit: z.number().int().min(1, 'حد الاستخدام يجب أن يكون 1 على الأقل').optional(),
  perClientLimit: z.number().int().min(1, 'حد العميل يجب أن يكون 1 على الأقل').optional(),
  status: z.enum(['active', 'inactive', 'expired']),
  validFrom: z.union([z.iso.date(), z.literal('')]),
  validUntil: z.union([z.iso.date(), z.literal('')]),
}).refine(({ validFrom, validUntil }) => !validFrom || !validUntil || validFrom <= validUntil, {
  path: ['validUntil'], message: 'اختر تاريخ انتهاء يساوي تاريخ البدء أو يليه',
}).refine(({ discountType, discountValue }) => discountType !== 'percentage' || discountValue <= 100, {
  path: ['discountValue'], message: 'النسبة المئوية لا تتجاوز 100%',
})

import { CouponService } from '@/lib/api-services'

type CouponFormData = z.infer<typeof couponSchema>

interface CouponModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialData?: Partial<Coupon>
  onSave?: () => void
}

export function CouponModal({ open, onOpenChange, initialData, onSave }: CouponModalProps) {
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(false)

  const form = useForm<CouponFormData>({
    resolver: zodResolver(couponSchema),
    defaultValues: {
      code: '',
      discountType: 'percentage',
      discountValue: 0,
      minOrderValue: 0,
      usageLimit: undefined,
      perClientLimit: undefined,
      status: 'active',
      validFrom: '',
      validUntil: '',
    },
  })

  const formatIsoDate = (d?: Date | string | null) => {
    if (!d) return ''
    try {
      const dateObj = new Date(d)
      return dateObj.toISOString().split('T')[0]
    } catch {
      return ''
    }
  }

  // Pre-fill / reset form when modal opens
  useEffect(() => {
    if (open) {
      form.reset({
        code: initialData?.code ?? '',
        discountType: initialData?.discountType ?? 'percentage',
        discountValue: initialData?.discountValue ?? 0,
        minOrderValue: initialData?.minOrderValue ?? 0,
        usageLimit: initialData?.usageLimit ?? undefined,
        perClientLimit: initialData?.perClientLimit ?? undefined,
        status: initialData?.status ?? 'active',
        validFrom: formatIsoDate(initialData?.validFrom),
        validUntil: formatIsoDate(initialData?.validUntil),
      })
    }
  }, [open, initialData, form])

  const onSubmit = async (data: CouponFormData) => {
    setIsLoading(true)
    try {
      const payload: Parameters<typeof CouponService.create>[0] = {
        ...data,
        usageLimit: data.usageLimit ?? null,
        perClientLimit: data.perClientLimit ?? null,
        validFrom: data.validFrom ? new Date(data.validFrom) : null,
        validUntil: data.validUntil ? new Date(data.validUntil) : null,
      }
      if (initialData?.id && data.validFrom === formatIsoDate(initialData.validFrom)) delete payload.validFrom
      if (initialData?.id && data.validUntil === formatIsoDate(initialData.validUntil)) delete payload.validUntil

      const response = initialData?.id
        ? await CouponService.update(initialData.id, payload)
        : await CouponService.create(payload)
      if (!response.success || !response.data) throw new Error(response.message || 'تعذّر تأكيد الحفظ')
      toast.success(initialData?.id ? 'تم تعديل الكوبون بنجاح' : 'تم إضافة الكوبون بنجاح')
      onSave?.()
      onOpenChange(false)
      form.reset()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'حدث خطأ أثناء حفظ الكوبون')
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
          <span className="text-[16px] font-bold" style={{ color: '#1B2A8C' }}>
            {initialData ? 'تعديل الكوبون' : 'إضافة كوبون'}
          </span>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col flex-1 overflow-hidden">
            <div className="px-4 sm:px-5 py-4 sm:py-5 space-y-4 overflow-y-auto flex-1">
              {/* Code */}
              <FormField
                control={form.control}
                name="code"
                render={({ field }) => (
                  <FormItem>
                    <div className="text-[12px] text-right mb-1.5" style={{ color: '#6A7282' }}>
                      كود الكوبون
                    </div>
                    <FormControl>
                      <Input
                        placeholder="مثال: SAVE20"
                        {...field}
                        dir="ltr"
                        className="h-10 text-[13px] text-left uppercase"
                        style={{ border: '1px solid #E2E4E9', borderRadius: '8px' }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Discount type + value */}
              <div className="grid grid-cols-2 gap-3">
                <FormField
                  control={form.control}
                  name="discountType"
                  render={({ field }) => (
                    <FormItem>
                      <div className="text-[12px] text-right mb-1.5" style={{ color: '#6A7282' }}>
                        نوع الخصم
                      </div>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger
                            className="h-10 text-[13px]"
                            style={{ border: '1px solid #E2E4E9', borderRadius: '8px' }}
                          >
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent dir="rtl">
                          <SelectItem value="percentage">نسبة مئوية %</SelectItem>
                          <SelectItem value="fixed">مبلغ ثابت</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="discountValue"
                  render={({ field }) => (
                    <FormItem>
                      <div className="text-[12px] text-right mb-1.5" style={{ color: '#6A7282' }}>
                        القيمة
                      </div>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="0"
                          {...field}
                          onChange={(e) => field.onChange(Number(e.target.value))}
                          className="h-10 text-[13px]"
                          style={{ border: '1px solid #E2E4E9', borderRadius: '8px' }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Min order + usage limits */}
              <div className="grid grid-cols-2 gap-3">
                <FormField
                  control={form.control}
                  name="minOrderValue"
                  render={({ field }) => (
                    <FormItem>
                      <div className="text-[12px] text-right mb-1.5" style={{ color: '#6A7282' }}>
                        الحد الأدنى للطلب
                      </div>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="0"
                          {...field}
                          onChange={(e) => field.onChange(Number(e.target.value))}
                          className="h-10 text-[13px]"
                          style={{ border: '1px solid #E2E4E9', borderRadius: '8px' }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="usageLimit"
                  render={({ field }) => (
                    <FormItem>
                      <div className="text-[12px] text-right mb-1.5" style={{ color: '#6A7282' }}>
                        حد الاستخدام
                      </div>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="غير محدود"
                          {...field}
                          onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : undefined)}
                          className="h-10 text-[13px]"
                          style={{ border: '1px solid #E2E4E9', borderRadius: '8px' }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="perClientLimit"
                  render={({ field }) => (
                    <FormItem>
                      <div className="text-[12px] text-right mb-1.5" style={{ color: '#6A7282' }}>
                        حد الاستخدام لكل عميل
                      </div>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="غير محدود"
                          {...field}
                          value={field.value ?? ''}
                          onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : undefined)}
                          className="h-10 text-[13px]"
                          style={{ border: '1px solid #E2E4E9', borderRadius: '8px' }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Date Range (validFrom + validUntil) */}
              <div className="grid grid-cols-2 gap-3">
                <FormField
                  control={form.control}
                  name="validFrom"
                  render={({ field }) => (
                    <FormItem>
                      <div className="text-[12px] text-right mb-1.5" style={{ color: '#6A7282' }}>
                        تاريخ البدء
                      </div>
                      <FormControl>
                        <Input
                          type="date"
                          {...field}
                          className="h-10 text-[13px]"
                          style={{ border: '1px solid #E2E4E9', borderRadius: '8px' }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="validUntil"
                  render={({ field }) => (
                    <FormItem>
                      <div className="text-[12px] text-right mb-1.5" style={{ color: '#6A7282' }}>
                        تاريخ الانتهاء
                      </div>
                      <FormControl>
                        <Input
                          type="date"
                          {...field}
                          className="h-10 text-[13px]"
                          style={{ border: '1px solid #E2E4E9', borderRadius: '8px' }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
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
                {isLoading ? 'جارٍ الحفظ...' : 'حفظ'}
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
