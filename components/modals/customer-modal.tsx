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
import type { Customer } from '@/types'

const customerSchema = z.object({
  name: z.string().min(2, 'الاسم مطلوب (حرفان على الأقل)'),
  email: z.string().min(1, 'البريد الإلكتروني مطلوب').email('البريد الإلكتروني غير صحيح'),
  phone: z.string().min(10, 'رقم الهاتف غير صحيح (10 أرقام على الأقل)'),
  address: z.string().optional(),
  notes: z.string().optional(),
})

import { ClientService } from '@/lib/api-services'

type CustomerFormData = z.infer<typeof customerSchema>

interface CustomerModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialData?: Partial<Customer>
  onSave?: () => void
}

export function CustomerModal({ open, onOpenChange, initialData, onSave }: CustomerModalProps) {
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(false)

  const form = useForm<CustomerFormData>({
    resolver: zodResolver(customerSchema),
    defaultValues: {
      name: initialData?.name ?? '',
      email: initialData?.email ?? '',
      phone: initialData?.phone ?? '',
      address: initialData?.addresses?.[0]?.street ?? '',
      notes: initialData?.notes ?? '',
    },
  })

  const onSubmit = async (data: CustomerFormData) => {
    setIsLoading(true)
    try {
      if (initialData?.id) {
        await ClientService.update(initialData.id, {
          name: data.name,
          email: data.email,
          phone: data.phone,
          notes: data.notes,
        })
        toast.success('تم حفظ العميل بنجاح')
      } else {
        toast.error('إنشاء العملاء متاح فقط عبر تسجيل الدخول والتسجيل بالهاتف')
      }
      onSave?.()
      onOpenChange(false)
      form.reset()
    } catch (err) {
      toast.error((err instanceof Error && err.message) || 'حدث خطأ أثناء حفظ العميل')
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
            {initialData ? 'تعديل العميل' : 'إضافة عميل'}
          </span>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col flex-1 overflow-hidden">
            <div className="px-4 sm:px-5 py-4 sm:py-5 space-y-4 overflow-y-auto flex-1">
              {/* Store logo */}
              <div className="space-y-1.5">
                <div className="text-[12px] text-right" style={{ color: '#6A7282' }}>
                  شعار المتجر
                </div>
                <div
                  className="w-full h-[80px] rounded-lg flex flex-col items-center justify-center gap-1 cursor-pointer hover:bg-slate-50 transition-colors"
                  style={{ border: '1.5px dashed #D1D5DB', backgroundColor: '#FAFAFA' }}
                >
                  <ImageIcon className="h-5 w-5" style={{ color: '#9CA3AF' }} />
                  <span className="text-[12px]" style={{ color: '#9CA3AF' }}>
                    اسحب الشعار هنا (SVG/PNG)
                  </span>
                </div>
              </div>

              {/* Store name */}
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <div className="text-[12px] text-right mb-1.5" style={{ color: '#6A7282' }}>
                      اسم المتجر
                    </div>
                    <FormControl>
                      <Input
                        placeholder="متجر الجوري"
                        {...field}
                        className="h-10 text-[13px] text-right"
                        style={{ border: '1px solid #E2E4E9', borderRadius: '8px' }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* SEO description */}
              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <div className="text-[12px] text-right mb-1.5" style={{ color: '#6A7282' }}>
                      وصف السيو (META)
                    </div>
                    <FormControl>
                      <Input
                        placeholder="وصف المتجر لمحركات البحث"
                        {...field}
                        className="h-10 text-[13px] text-right"
                        style={{ border: '1px solid #E2E4E9', borderRadius: '8px' }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Phone + Email in 2 columns */}
              <div className="grid grid-cols-2 gap-3">
                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <div className="text-[12px] text-right mb-1.5" style={{ color: '#6A7282' }}>
                        الهاتف
                      </div>
                      <FormControl>
                        <Input
                          placeholder="+966 50 000 0000"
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
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <div className="text-[12px] text-right mb-1.5" style={{ color: '#6A7282' }}>
                        البريد
                      </div>
                      <FormControl>
                        <Input
                          type="email"
                          placeholder="support@aljouri.com"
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
                {isLoading ? 'جارٍ الحفظ...' : 'حفظ البيانات'}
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
