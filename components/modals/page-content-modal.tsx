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
import { RichTextEditor } from '@/components/ui/rich-text-editor'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import type { PageContent } from '@/types'

const pageContentSchema = z.object({
  title: z.string().min(2, 'العنوان مطلوب (حرفان على الأقل)'),
  subtitle: z.string().min(1, 'العنوان الفرعي مطلوب'),
  slug: z.string().min(2, 'الرابط المختصر مطلوب (حرفان على الأقل)'),
  content: z.string().min(10, 'المحتوى يجب أن يكون 10 أحرف على الأقل'),
  visible: z.boolean(),
  status: z.enum(['published', 'draft']),
})

import { PageService } from '@/lib/api-services'

export type PageContentFormData = z.infer<typeof pageContentSchema>

interface PageContentModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialData?: Partial<PageContent>
  onSave?: (data: PageContentFormData) => void
}

export function PageContentModal({ open, onOpenChange, initialData, onSave }: PageContentModalProps) {
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(false)

  const form = useForm<PageContentFormData>({
    resolver: zodResolver(pageContentSchema),
    defaultValues: {
      title: initialData?.title ?? 'الصفحات الثابتة والمعلومات',
      subtitle: initialData?.subtitle ?? 'تصنيف',
      slug: initialData?.slug ?? '',
      content: initialData?.content ?? 'أهلاً بك في الجوري. نحن نحرص على خصوصيتك...',
      visible: initialData?.visible ?? true,
      status: initialData?.status ?? 'draft',
    },
  })

  const onSubmit = async (data: PageContentFormData) => {
    setIsLoading(true)
    try {
      if (initialData?.id) {
        await PageService.update(initialData.id, data)
        toast.success('تم حفظ محتوى الصفحة بنجاح')
      } else {
        await PageService.create(data)
        toast.success('تم إضافة الصفحة بنجاح')
      }
      onSave?.(data)
      onOpenChange(false)
      form.reset()
    } catch (err: any) {
      toast.error(err.message || 'حدث خطأ أثناء حفظ الصفحة')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="p-0 overflow-hidden gap-0 flex flex-col"
        style={{
          maxWidth: '640px',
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
          <div className="flex items-center gap-1.5">
            <ImageIcon className="h-4 w-4" style={{ color: '#1B2A8C' }} />
          </div>
          <span className="text-[16px] font-bold" style={{ color: '#1B2A8C' }}>
            {initialData?.id ? 'تعديل محتوى الصفحة' : form.watch('title') || 'الصفحات الثابتة والمعلومات'}
          </span>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col flex-1 overflow-hidden">
            <div className="px-4 sm:px-5 py-4 sm:py-5 space-y-4 overflow-y-auto flex-1">
              {/* Rich text editor */}
              <FormField
                control={form.control}
                name="content"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <RichTextEditor
                        value={field.value}
                        onChange={field.onChange}
                        placeholder="اكتب محتوى الصفحة هنا..."
                        rows={8}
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
                {isLoading ? 'جارٍ الحفظ...' : 'حفظ محتوى الصفحة'}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
