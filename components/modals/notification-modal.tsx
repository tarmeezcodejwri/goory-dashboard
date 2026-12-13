'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { X, Bell } from 'lucide-react'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Form, FormField, FormItem, FormControl, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import type { Notification } from '@/types'

const notificationSchema = z.object({
  title: z.string().min(3, 'العنوان مطلوب (3 أحرف على الأقل)'),
  message: z.string().min(10, 'الرسالة يجب أن تكون 10 أحرف على الأقل'),
  type: z.enum(['email', 'push', 'sms'], { error: 'نوع الإشعار مطلوب' }),
  status: z.enum(['active', 'paused']),
  scheduledDate: z.string().optional(),
  scheduledTime: z.string().optional(),
})

import { NotificationService } from '@/lib/api-services'

export type NotificationFormData = z.infer<typeof notificationSchema>

interface NotificationModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialData?: Partial<Notification>
  onSave?: (data: NotificationFormData) => void
}

import { useEffect } from 'react'

export function NotificationModal({ open, onOpenChange, initialData, onSave }: NotificationModalProps) {
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(false)

  const form = useForm<NotificationFormData>({
    resolver: zodResolver(notificationSchema),
    defaultValues: {
      title: initialData?.title ?? '',
      message: initialData?.message ?? '',
      type: initialData?.type ?? 'push',
      status: initialData?.status ?? 'active',
      scheduledDate: '',
      scheduledTime: '',
    },
  })

  useEffect(() => {
    if (open) {
      form.reset({
        title: initialData?.title ?? '',
        message: initialData?.message ?? '',
        type: initialData?.type ?? 'push',
        status: initialData?.status ?? 'active',
        scheduledDate: '',
        scheduledTime: '',
      })
    }
  }, [open, initialData, form])

  const onSubmit = async (data: NotificationFormData) => {
    // ❌ PUT /notifications/{id} does not exist on backend — only POST /notifications is supported
    if (initialData?.id) {
      toast.info(
        'تعديل الإشعارات غير مدعوم حالياً',
        'يُرجى حذف الإشعار وإعادة إنشائه بالبيانات الجديدة.'
      )
      return
    }

    setIsLoading(true)
    try {
      // NotificationService.create() maps payload.message → "content" internally
      await NotificationService.create({
        title: data.title,
        message: data.message, // ✅ service maps this to "content" for the backend
        type: data.type,
        status: data.status,
      })
      toast.success('تم إضافة الإشعار بنجاح')
      onSave?.(data)
      onOpenChange(false)
      form.reset()
    } catch (err) {
      toast.error(
        'فشل في إرسال الإشعار',
        (err instanceof Error && err.message) || 'يرجى التحقق من البيانات والمحاولة مرة أخرى'
      )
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
          maxWidth: '512px',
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
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4" style={{ color: '#1B2A8C' }} />
            <span className="text-[16px] font-bold" style={{ color: '#1B2A8C' }}>
              إضافة إشعار جديد
            </span>
          </div>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col flex-1 overflow-hidden">
            <div className="px-4 sm:px-5 py-4 sm:py-5 space-y-4 overflow-y-auto flex-1">
              {/* Title */}
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <div className="text-[12px] text-right mb-1.5" style={{ color: '#6A7282' }}>
                      عنوان الإشعار
                    </div>
                    <FormControl>
                      <Input
                        placeholder="مثال: تنبيه بعرض خاص"
                        {...field}
                        className="h-10 text-[13px] text-right"
                        style={{ border: '1px solid #E2E4E9', borderRadius: '8px' }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Message */}
              <FormField
                control={form.control}
                name="message"
                render={({ field }) => (
                  <FormItem>
                    <div className="text-[12px] text-right mb-1.5" style={{ color: '#6A7282' }}>
                      محتوى الرسالة
                    </div>
                    <FormControl>
                      <Textarea
                        placeholder="اكتب محتوى الإشعار هنا..."
                        {...field}
                        className="text-[13px] text-right min-h-[90px] resize-none"
                        style={{ border: '1px solid #E2E4E9', borderRadius: '8px' }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Type */}
              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <div className="text-[12px] text-right mb-1.5" style={{ color: '#6A7282' }}>
                      نوع الإشعار
                    </div>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger
                          className="h-10 text-[13px] text-right"
                          style={{ border: '1px solid #E2E4E9', borderRadius: '8px' }}
                        >
                          <SelectValue placeholder="اختر النوع" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="email">بريد إلكتروني</SelectItem>
                        <SelectItem value="push">إشعار دفع</SelectItem>
                        <SelectItem value="sms">رسالة نصية (SMS)</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Status Toggle */}
              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <div className="flex items-center justify-between">
                      <Switch
                        checked={field.value === 'active'}
                        onCheckedChange={(checked) =>
                          field.onChange(checked ? 'active' : 'paused')
                        }
                        className="data-checked:bg-[#1B2A8C]"
                      />
                      <div className="text-[12px]" style={{ color: '#6A7282' }}>
                        حالة الإشعار (مفعّل / متوقف)
                      </div>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Scheduling */}
              <div className="space-y-1.5">
                <div className="text-[12px] text-right" style={{ color: '#6A7282' }}>
                  جدولة الإرسال (اختياري)
                </div>
                <div className="flex gap-2">
                  <FormField
                    control={form.control}
                    name="scheduledDate"
                    render={({ field }) => (
                      <FormItem className="flex-1">
                        <FormControl>
                          <Input
                            type="date"
                            {...field}
                            className="h-10 text-[13px] text-left"
                            dir="ltr"
                            style={{ border: '1px solid #E2E4E9', borderRadius: '8px' }}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="scheduledTime"
                    render={({ field }) => (
                      <FormItem className="flex-1">
                        <FormControl>
                          <Input
                            type="time"
                            {...field}
                            className="h-10 text-[13px] text-left"
                            dir="ltr"
                            style={{ border: '1px solid #E2E4E9', borderRadius: '8px' }}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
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
                className="flex-1 h-[38px] text-[13px] font-medium"
                style={{ backgroundColor: '#1B2A8C', borderRadius: '8px', color: '#FFFFFF', border: 'none' }}
              >
                {isLoading ? 'جارٍ الحفظ...' : 'حفظ الإشعار'}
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
