'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Form, FormField, FormItem, FormControl, FormLabel, FormMessage } from '@/components/ui/form'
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
      <DialogContent dir="rtl" className="max-w-[540px]">
        <DialogTitle>تعديل عنصر القائمة</DialogTitle>
        <Form {...form}>
          <form className="space-y-4 overflow-y-auto" onSubmit={form.handleSubmit(save)}>
            {([
              { name: 'titleAr', label: 'العنوان بالعربية', dir: 'rtl' },
              { name: 'titleEn', label: 'العنوان بالإنجليزية', dir: 'ltr' },
              { name: 'link', label: 'الرابط', dir: 'ltr' },
            ] as const).map(({ name, label, dir }) => (
              <FormField key={name} control={form.control} name={name} render={({ field }) => (
                <FormItem>
                  <FormLabel htmlFor={`sidebar-item-${name}`}>{label}</FormLabel>
                  <FormControl><Input {...field} id={`sidebar-item-${name}`} dir={dir} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            ))}
            <FormField control={form.control} name="icon" render={({ field }) => (
              <FormItem>
                <FormLabel htmlFor="sidebar-item-icon">الأيقونة</FormLabel>
                <FormControl><Input {...field} id="sidebar-item-icon" dir="ltr" /></FormControl>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(ICON_REGISTRY).map(([key, { label, icon: Icon }]) => (
                    <Button type="button" key={key} variant="outline" size="sm" aria-pressed={field.value === key} onClick={() => field.onChange(key)}>
                      <Icon className="size-4" />
                      {label}
                    </Button>
                  ))}
                </div>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="isActive" render={({ field }) => (
              <FormItem className="flex items-center gap-2">
                <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} aria-labelledby="sidebar-item-visibility-label" /></FormControl>
                <span id="sidebar-item-visibility-label" className="text-sm font-medium">إظهار في قائمة المتجر</span>
              </FormItem>
            )} />
            <Button type="submit" disabled={saving} className="w-full bg-[#1B2A8C] text-white">
              {saving ? 'جارٍ الحفظ...' : 'حفظ العنصر'}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
