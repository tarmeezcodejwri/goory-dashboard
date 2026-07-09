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
import { Textarea } from '@/components/ui/textarea'
import { useToast } from '@/hooks/use-toast'
import type { Category } from '@/types'

const categorySchema = z.object({
  name: z.string().min(2, 'اسم التصنيف مطلوب'),
  description: z.string().optional(),
  image: z.string(),
  order: z.number().int().min(0),
})

type CategoryFormData = z.infer<typeof categorySchema>

interface CategoryModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialData?: Partial<Category>
  onSave?: (data: CategoryFormData) => void
}

export function CategoryModal({ open, onOpenChange, initialData, onSave }: CategoryModalProps) {
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(false)

  const form = useForm<CategoryFormData>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: initialData?.name ?? '',
      description: initialData?.description ?? '',
      image: initialData?.image ?? '',
      order: initialData?.order ?? 0,
    },
  })

  const onSubmit = async (data: CategoryFormData) => {
    setIsLoading(true)
    await new Promise((r) => setTimeout(r, 800))
    onSave?.(data)
    toast.success('تم حفظ التصنيف بنجاح')
    onOpenChange(false)
    form.reset()
    setIsLoading(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="p-0 overflow-hidden gap-0"
        style={{
          maxWidth: '480px',
          borderRadius: '16px',
          boxShadow: '0px 8px 40px rgba(0,0,0,0.12)',
        }}
        dir="rtl"
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-5 py-4 border-b"
          style={{ borderColor: '#E2E4E9' }}
        >
          <button
            onClick={() => onOpenChange(false)}
            className="flex items-center justify-center w-7 h-7 rounded-md hover:bg-slate-100 transition-colors"
          >
            <X className="h-4 w-4" style={{ color: '#9CA3AF' }} />
          </button>
          <span className="text-[16px] font-bold" style={{ color: '#1B2A8C' }}>
            {initialData?.id ? 'تعديل التصنيف' : 'إضافة تصنيف'}
          </span>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <div className="px-5 py-5 space-y-4">
              {/* Category Name */}
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <div className="text-[12px] text-right mb-1.5" style={{ color: '#6A7282' }}>
                      اسم التصنيف
                    </div>
                    <FormControl>
                      <Input
                        placeholder="مثال: إلكترونيات"
                        {...field}
                        className="h-10 text-[13px] text-right"
                        style={{ border: '1px solid #E2E4E9', borderRadius: '8px' }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Description */}
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <div className="text-[12px] text-right mb-1.5" style={{ color: '#6A7282' }}>
                      الوصف
                    </div>
                    <FormControl>
                      <Textarea
                        placeholder="وصف التصنيف..."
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

              {/* Image Upload */}
              <div className="space-y-1.5">
                <div className="text-[12px] text-right" style={{ color: '#6A7282' }}>
                  صورة التصنيف
                </div>
                <div
                  className="w-full h-[80px] rounded-lg flex flex-col items-center justify-center gap-1 cursor-pointer hover:bg-slate-50 transition-colors"
                  style={{ border: '1.5px dashed #D1D5DB', backgroundColor: '#FAFAFA' }}
                >
                  <ImageIcon className="h-5 w-5" style={{ color: '#9CA3AF' }} />
                  <span className="text-[12px]" style={{ color: '#9CA3AF' }}>
                    ارفع صورة أو اختر من المكتبة
                  </span>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div
              className="flex items-center gap-2.5 px-5 py-4 border-t"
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
