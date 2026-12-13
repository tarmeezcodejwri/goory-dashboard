'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { X } from 'lucide-react'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Form, FormField, FormItem, FormControl, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import type { Order } from '@/types'

const orderSchema = z.object({
  customerName: z.string().min(2, 'اسم العميل مطلوب (حرفان على الأقل)'),
  shippingAddress: z.string().min(5, 'عنوان الشحن مطلوب (5 أحرف على الأقل)'),
  paymentMethod: z.string().min(1, 'طريقة الدفع مطلوبة'),
  status: z.enum(['pending', 'processing', 'shipped', 'delivered', 'cancelled']),
  notes: z.string().optional(),
})

import { OrderService } from '@/lib/api-services'

type OrderFormData = z.infer<typeof orderSchema>

interface OrderModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialData?: Partial<Order>
  onSave?: () => void
}

export function OrderModal({ open, onOpenChange, initialData, onSave }: OrderModalProps) {
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(false)

  const form = useForm<OrderFormData>({
    resolver: zodResolver(orderSchema),
    defaultValues: {
      customerName: initialData?.customerName ?? '',
      shippingAddress: initialData?.shippingAddress ?? '',
      paymentMethod: initialData?.paymentMethod ?? '',
      status: initialData?.status ?? 'pending',
      notes: initialData?.notes ?? '',
    },
  })

  const onSubmit = async (data: OrderFormData) => {
    setIsLoading(true)
    try {
      if (initialData?.id) {
        await OrderService.updateStatus(initialData.id, data.status)
        toast.success('تم حفظ الطلب بنجاح')
      } else {
        toast.error('إنشاء الطلبات متاح فقط من جانب العملاء')
      }
      onSave?.()
      onOpenChange(false)
      form.reset()
    } catch (err) {
      toast.error((err instanceof Error && err.message) || 'حدث خطأ أثناء حفظ الطلب')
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
          maxWidth: '540px',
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
            {initialData ? 'تعديل الطلب' : 'طلب جديد'}
          </span>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col flex-1 overflow-hidden">
            <div className="px-4 sm:px-5 py-4 sm:py-5 space-y-4 overflow-y-auto flex-1">
              {/* Customer name + payment method */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FormField
                  control={form.control}
                  name="customerName"
                  render={({ field }) => (
                    <FormItem>
                      <div className="text-[12px] text-right mb-1.5" style={{ color: '#6A7282' }}>
                        اسم العميل
                      </div>
                      <FormControl>
                        <Input
                          placeholder="أدخل اسم العميل"
                          {...field}
                          className="h-10 text-[13px] text-right"
                          style={{ border: '1px solid #E2E4E9', borderRadius: '8px' }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="paymentMethod"
                  render={({ field }) => (
                    <FormItem>
                      <div className="text-[12px] text-right mb-1.5" style={{ color: '#6A7282' }}>
                        طريقة الدفع
                      </div>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger
                            className="h-10 text-[13px]"
                            style={{ border: '1px solid #E2E4E9', borderRadius: '8px' }}
                          >
                            <SelectValue placeholder="اختر طريقة الدفع" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent dir="rtl">
                          <SelectItem value="بطاقة ائتمان">بطاقة ائتمان</SelectItem>
                          <SelectItem value="تحويل بنكي">تحويل بنكي</SelectItem>
                          <SelectItem value="الدفع عند الاستلام">الدفع عند الاستلام</SelectItem>
                          <SelectItem value="Apple Pay">Apple Pay</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Shipping address */}
              <FormField
                control={form.control}
                name="shippingAddress"
                render={({ field }) => (
                  <FormItem>
                    <div className="text-[12px] text-right mb-1.5" style={{ color: '#6A7282' }}>
                      عنوان الشحن
                    </div>
                    <FormControl>
                      <Textarea
                        placeholder="أدخل عنوان الشحن بالتفصيل"
                        rows={3}
                        {...field}
                        className="text-[13px] text-right resize-none"
                        style={{ border: '1px solid #E2E4E9', borderRadius: '8px' }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Status + notes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FormField
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <div className="text-[12px] text-right mb-1.5" style={{ color: '#6A7282' }}>
                        حالة الطلب
                      </div>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger
                            className="h-10 text-[13px]"
                            style={{ border: '1px solid #E2E4E9', borderRadius: '8px' }}
                          >
                            <SelectValue placeholder="اختر الحالة" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent dir="rtl">
                          <SelectItem value="pending">معلق</SelectItem>
                          <SelectItem value="processing">قيد المعالجة</SelectItem>
                          <SelectItem value="shipped">قيد الشحن</SelectItem>
                          <SelectItem value="delivered">مُسلَّم</SelectItem>
                          <SelectItem value="cancelled">ملغي</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem>
                      <div className="text-[12px] text-right mb-1.5" style={{ color: '#6A7282' }}>
                        ملاحظات
                      </div>
                      <FormControl>
                        <Input
                          placeholder="ملاحظات إضافية"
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
                style={{ backgroundColor: '#1B2A8C', borderRadius: '8px', color: '#FFFFFF', border: 'none' }}
              >
                {isLoading ? 'جارٍ الحفظ...' : 'حفظ'}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="h-[38px] px-5 text-[13px] font-medium"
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
