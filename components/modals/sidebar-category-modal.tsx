'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Form, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { useToast } from '@/hooks/use-toast'
import { ApiError } from '@/lib/api-client'
import { SidebarService, type SidebarItem } from '@/lib/api-services'
import {
  Sparkles, Globe, Car, Trophy, Smartphone, Sticker, PlugZap, Headphones, Watch, Gamepad2,
} from 'lucide-react'

export const ICON_REGISTRY: Record<string, { label: string; icon: React.ElementType }> = {
  Sparkles: { label: 'لمعة', icon: Sparkles },
  Globe: { label: 'عالم', icon: Globe },
  Car: { label: 'سيارة', icon: Car },
  Trophy: { label: 'كأس', icon: Trophy },
  Smartphone: { label: 'هاتف', icon: Smartphone },
  Sticker: { label: 'ملصق', icon: Sticker },
  PlugZap: { label: 'شاحن', icon: PlugZap },
  Headphones: { label: 'سماعات', icon: Headphones },
  Watch: { label: 'ساعة ذكية', icon: Watch },
  Gamepad2: { label: 'يد ألعاب', icon: Gamepad2 },
}

const schema = z.object({
  titleAr: z.string().trim().min(1, 'العنوان العربي مطلوب').max(255),
  titleEn: z.string().trim().min(1, 'العنوان الإنجليزي مطلوب').max(255),
  link: z.string().trim().max(500),
  icon: z.string().max(255),
  isActive: z.boolean(),
})

type SidebarForm = z.infer<typeof schema>

export function SidebarCategoryModal({ item, onClose, onSaved }: {
  item: SidebarItem
  onClose: () => void
  onSaved: (item: SidebarItem) => void
}) {
  const { toast } = useToast()
  const [saving, setSaving] = useState(false)
  const form = useForm<SidebarForm>({
    resolver: zodResolver(schema),
    defaultValues: { ...item, icon: item.icon ?? '', link: item.link ?? '' },
  })

  async function save(data: SidebarForm) {
    setSaving(true)
    try {
      const response = await SidebarService.update(item.id, { ...data, icon: data.icon || null, link: data.link || null })
      if (!response.success || !response.data) throw new Error(response.message || 'تعذّر تأكيد تحديث العنصر')
      onSaved(response.data)
      toast.success('تم تحديث عنصر القائمة')
    } catch (error) {
      const fieldError = error instanceof ApiError ? Object.values(error.errors ?? {})[0]?.[0] : undefined
      toast.error('فشل تحديث عنصر القائمة', fieldError || (error instanceof Error ? error.message : undefined))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !saving) onClose() }}>
      <DialogContent dir="rtl" closeDisabled={saving} className="max-h-[calc(100dvh-24px)] w-[calc(100vw-24px)] max-w-[540px]">
        <DialogHeader>
          <DialogTitle className="text-lg leading-snug font-semibold text-goory-blue">تعديل عنصر القائمة</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form className="flex min-h-0 flex-1 flex-col" onSubmit={form.handleSubmit(save)}>
            <DialogBody className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                {([
                  { name: 'titleAr', label: 'العنوان بالعربية', dir: 'rtl' },
                  { name: 'titleEn', label: 'العنوان بالإنجليزية', dir: 'ltr' },
                  { name: 'link', label: 'الرابط', dir: 'ltr' },
                ] as const).map(({ name, label, dir }) => (
                  <FormField key={name} control={form.control} name={name} render={({ field, fieldState }) => (
                    <FormItem className={name === 'link' ? 'min-w-0 sm:col-span-2' : 'min-w-0'}>
                      <FormLabel htmlFor={`sidebar-item-${name}`} className="text-[13px] leading-5">{label}</FormLabel>
                      <Input
                        {...field}
                        id={`sidebar-item-${name}`}
                        dir={dir}
                        disabled={saving}
                        className="h-11 border-goory-border bg-white"
                        aria-invalid={fieldState.invalid}
                        aria-describedby={fieldState.invalid ? `sidebar-item-${name}-error` : undefined}
                      />
                      <FormMessage id={`sidebar-item-${name}-error`} />
                    </FormItem>
                  )} />
                ))}
              </div>
              <FormField control={form.control} name="icon" render={({ field, fieldState }) => (
                <FormItem className="min-w-0">
                  <FormLabel htmlFor="sidebar-item-icon" className="text-[13px] leading-5">الأيقونة</FormLabel>
                  <Input {...field} id="sidebar-item-icon" dir="ltr" disabled={saving} className="h-11 border-goory-border bg-white" aria-invalid={fieldState.invalid} aria-describedby={fieldState.invalid ? 'sidebar-item-icon-error' : undefined} />
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(ICON_REGISTRY).map(([key, { label, icon: Icon }]) => (
                      <Button type="button" key={key} variant="outline" disabled={saving} className="min-h-9 border-goory-border bg-white aria-pressed:border-goory-blue aria-pressed:bg-goory-blue-soft aria-pressed:text-goory-blue" aria-pressed={field.value === key} onClick={() => field.onChange(key)}>
                        <Icon className="size-4" aria-hidden="true" />
                        {label}
                      </Button>
                    ))}
                  </div>
                  <FormMessage id="sidebar-item-icon-error" />
                </FormItem>
              )} />
              <FormField control={form.control} name="isActive" render={({ field }) => (
                <FormItem className="flex items-center justify-between gap-3 space-y-0 rounded-xl border border-goory-border bg-goory-canvas px-3.5 py-3">
                  <FormLabel htmlFor="sidebar-item-visibility" className="leading-5">إظهار في قائمة المتجر</FormLabel>
                  <Switch id="sidebar-item-visibility" className="shrink-0" checked={field.value} disabled={saving} onCheckedChange={field.onChange} />
                </FormItem>
              )} />
            </DialogBody>
            <DialogFooter>
              <Button type="button" variant="outline" className="h-11 border-goory-border bg-white px-5 text-goory-blue" disabled={saving} onClick={onClose}>إلغاء</Button>
              <Button type="submit" className="h-11 bg-goory-blue px-5 text-white hover:bg-goory-blue/90" disabled={saving}>
                {saving ? 'جارٍ الحفظ...' : 'حفظ العنصر'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
