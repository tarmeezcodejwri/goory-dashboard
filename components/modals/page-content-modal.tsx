'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { X } from 'lucide-react'
import { Dialog, DialogClose, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Form, FormField, FormItem, FormControl, FormLabel, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { RichTextEditor } from '@/components/ui/rich-text-editor'
import { Switch } from '@/components/ui/switch'
import { useToast } from '@/hooks/use-toast'
import { PageService } from '@/lib/api-services'
import { ApiError } from '@/lib/api-client'
import type { PageContent } from '@/types'

const pageSchema = z.object({
  titleAr: z.string().trim().min(1, 'العنوان العربي مطلوب').max(255),
  titleEn: z.string().trim().min(1, 'العنوان الإنجليزي مطلوب').max(255),
  slug: z.string().trim().min(1, 'الرابط المختصر مطلوب').max(255),
  contentAr: z.string().trim().min(1, 'المحتوى العربي مطلوب'),
  contentEn: z.string().trim().min(1, 'المحتوى الإنجليزي مطلوب'),
  visible: z.boolean(),
})

type PageForm = z.infer<typeof pageSchema>

interface PageContentModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialData?: PageContent
  onSave?: () => void
}

const titleFields = [
  { name: 'titleAr', label: 'العنوان بالعربية', dir: 'rtl' },
  { name: 'titleEn', label: 'العنوان بالإنجليزية', dir: 'ltr' },
  { name: 'slug', label: 'الرابط المختصر (Slug)', dir: 'ltr' },
] as const

const contentFields = [
  { name: 'contentAr', label: 'المحتوى بالعربية', dir: 'rtl' },
  { name: 'contentEn', label: 'المحتوى بالإنجليزية', dir: 'ltr' },
] as const

export function PageContentModal({ open, onOpenChange, initialData, onSave }: PageContentModalProps) {
  const { toast } = useToast()
  const [saving, setSaving] = useState(false)
  const form = useForm<PageForm>({
    resolver: zodResolver(pageSchema),
    defaultValues: {
      titleAr: initialData?.titleAr ?? '',
      titleEn: initialData?.titleEn ?? '',
      slug: initialData?.slug ?? '',
      contentAr: initialData?.contentAr ?? '',
      contentEn: initialData?.contentEn ?? '',
      visible: initialData?.visible ?? true,
    },
  })

  const onSubmit = async (data: PageForm) => {
    setSaving(true)
    try {
      const response = initialData
        ? await PageService.update(initialData.id, data)
        : await PageService.create(data)
      if (!response.success || !response.data?.id) throw new Error(response.message || 'تعذّر تأكيد الحفظ')
      toast.success('تم حفظ الصفحة')
      onSave?.()
      onOpenChange(false)
    } catch (error) {
      const fieldError = error instanceof ApiError ? Object.values(error.errors ?? {})[0]?.[0] : undefined
      toast.error('فشل حفظ الصفحة', fieldError || (error instanceof Error ? error.message : undefined))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!saving) onOpenChange(next) }}>
      <DialogContent className="h-fit max-w-[640px]" dir="rtl" showCloseButton={false}>
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-6">
          <DialogTitle className="text-lg font-bold text-[#1B2A8C]">
            {initialData ? 'تعديل الصفحة' : 'إضافة صفحة'}
          </DialogTitle>
          <DialogClose render={<Button variant="ghost" size="icon" aria-label="إغلاق" disabled={saving} />}>
            <X aria-hidden="true" />
          </DialogClose>
        </header>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex min-h-0 flex-1 flex-col">
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6 sm:py-5">
              <div className="grid gap-4 sm:grid-cols-2">
                {titleFields.map(({ name, label, dir }) => (
                  <FormField key={name} control={form.control} name={name} render={({ field }) => (
                    <FormItem>
                      <FormLabel htmlFor={`page-${name}`}>{label}</FormLabel>
                      <FormControl>
                        <Input {...field} id={`page-${name}`} dir={dir} className="h-10 text-start" />
                      </FormControl>
                      {name === 'slug' && (
                        <p className="text-[11px] leading-4 text-muted-foreground">
                          صفحات المتجر تقرأ الروابط: <bdi dir="ltr">terms</bdi> (الشروط والأحكام)، <bdi dir="ltr">privacy</bdi> (سياسة الخصوصية)، <bdi dir="ltr">returns</bdi> (سياسة الإرجاع).
                        </p>
                      )}
                      <FormMessage />
                    </FormItem>
                  )} />
                ))}
                <FormField control={form.control} name="visible" render={({ field }) => (
                  <FormItem className="flex min-h-10 items-center gap-2 space-y-0 self-end">
                    <Switch id="page-visible" checked={field.value} onCheckedChange={field.onChange} />
                    <FormLabel htmlFor="page-visible">عرض في المتجر</FormLabel>
                  </FormItem>
                )} />
              </div>
              {contentFields.map(({ name, label, dir }) => (
                <FormField key={name} control={form.control} name={name} render={({ field }) => (
                  <FormItem>
                    <fieldset className="min-w-0">
                      <legend className="mb-2 text-sm font-medium">{label}</legend>
                      <RichTextEditor value={field.value} onChange={field.onChange} dir={dir} rows={4} ariaLabel={label} />
                    </fieldset>
                    <FormMessage />
                  </FormItem>
                )} />
              ))}
            </div>
            <footer className="flex shrink-0 justify-end gap-2 border-t border-border px-4 py-3 sm:px-6">
              <DialogClose render={<Button type="button" variant="outline" className="h-10 px-4" disabled={saving} />}>
                إلغاء
              </DialogClose>
              <Button type="submit" disabled={saving} className="h-10 px-4">
                {saving ? 'جارٍ الحفظ...' : 'حفظ الصفحة'}
              </Button>
            </footer>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
