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
import { RichTextEditor } from '@/components/ui/rich-text-editor'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import type { Term } from '@/types'

const termSchema = z.object({
  key: z.string().min(2, 'المفتاح مطلوب (حرفان على الأقل)'),
  value: z.string().min(1, 'القيمة مطلوبة'),
  category: z.string().min(1, 'التصنيف مطلوب'),
  visible: z.boolean(),
})

export type TermFormData = z.infer<typeof termSchema>

interface TermModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialData?: Partial<Term>
  onSave: (data: TermFormData) => void
}

const CATEGORIES = ['عام', 'مالي', 'شحن', 'إرجاع', 'ضمان', 'اتصال']

export function TermModal({ open, onOpenChange, initialData, onSave }: TermModalProps) {
  const [isLoading, setIsLoading] = useState(false)

  const form = useForm<TermFormData>({
    resolver: zodResolver(termSchema),
    defaultValues: {
      key: initialData?.key ?? '',
      value: initialData?.value ?? '',
      category: initialData?.category ?? 'عام',
      visible: initialData?.visible ?? true,
    },
  })

  const onSubmit = async (data: TermFormData) => {
    setIsLoading(true)
    await new Promise((r) => setTimeout(r, 500))
    onSave(data)
    form.reset()
    setIsLoading(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="p-0 overflow-hidden gap-0 flex flex-col"
        style={{
          maxWidth: '560px',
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
            type="button"
            onClick={() => onOpenChange(false)}
            className="flex items-center justify-center w-7 h-7 rounded-md hover:bg-slate-100 transition-colors"
          >
            <X className="h-4 w-4" style={{ color: '#9CA3AF' }} />
          </button>
          <span className="text-[16px] font-bold" style={{ color: '#1B2A8C' }}>
            {initialData?.id ? 'تعديل المصطلح' : 'إضافة مصطلح'}
          </span>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col flex-1 overflow-hidden">
            <div className="px-4 sm:px-5 py-4 sm:py-5 space-y-4 overflow-y-auto flex-1">
              <FormField
                control={form.control}
                name="key"
                render={({ field }) => (
                  <FormItem>
                    <div className="text-[12px] text-right mb-1.5" style={{ color: '#6A7282' }}>
                      المفتاح <span className="text-red-500">*</span>
                    </div>
                    <FormControl>
                      <Input
                        placeholder="مثال: site_name"
                        className="h-10 text-[13px] text-left font-mono"
                        style={{ border: '1px solid #E2E4E9', borderRadius: '8px' }}
                        dir="ltr"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="value"
                render={({ field }) => (
                  <FormItem>
                    <div className="text-[12px] text-right mb-1.5" style={{ color: '#6A7282' }}>
                      القيمة <span className="text-red-500">*</span>
                    </div>
                    <FormControl>
                      <RichTextEditor
                        value={field.value}
                        onChange={field.onChange}
                        placeholder="أدخل القيمة..."
                        rows={6}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="category"
                render={({ field }) => (
                  <FormItem>
                    <div className="text-[12px] text-right mb-1.5" style={{ color: '#6A7282' }}>
                      التصنيف <span className="text-red-500">*</span>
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
                        {CATEGORIES.map((c) => (
                          <SelectItem key={c} value={c}>{c}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="visible"
                render={({ field }) => (
                  <FormItem>
                    <div className="flex items-center justify-between h-10 px-3 rounded-lg border bg-white" style={{ borderColor: '#E2E4E9' }}>
                      <span className="text-[13px]" style={{ color: '#6A7282' }}>مرئي</span>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          className="data-checked:bg-[#1B2A8C]"
                        />
                      </FormControl>
                    </div>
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
