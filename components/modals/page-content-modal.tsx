'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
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
      <DialogContent className="max-w-[640px]" dir="rtl">
        <DialogTitle>{initialData ? 'تعديل الصفحة' : 'إضافة صفحة'}</DialogTitle>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="min-h-0 space-y-4 overflow-y-auto">
            <div className="grid gap-4 sm:grid-cols-2">
              {titleFields.map(({ name, label, dir }) => (
                <FormField key={name} control={form.control} name={name} render={({ field }) => (
                  <FormItem>
                    <FormLabel htmlFor={`page-${name}`}>{label}</FormLabel>
                    <FormControl><Input {...field} id={`page-${name}`} dir={dir} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              ))}
              <FormField control={form.control} name="visible" render={({ field }) => (
                <FormItem className="flex items-center gap-2">
                  <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} aria-labelledby="page-visibility-label" /></FormControl>
                  <span id="page-visibility-label" className="text-sm font-medium">عرض في المتجر</span>
                </FormItem>
              )} />
            </div>
            {contentFields.map(({ name, label, dir }) => (
              <FormField key={name} control={form.control} name={name} render={({ field }) => (
                <FormItem>
                  <fieldset>
                    <legend className="mb-2 text-sm font-medium">{label}</legend>
                    <RichTextEditor value={field.value} onChange={field.onChange} dir={dir} rows={4} />
                  </fieldset>
                  <FormMessage />
                </FormItem>
              )} />
            ))}
            <Button type="submit" disabled={saving} className="w-full bg-[#1B2A8C] text-white">
              {saving ? 'جارٍ الحفظ...' : 'حفظ الصفحة'}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
