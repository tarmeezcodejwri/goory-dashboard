'use client'

import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Form, FormField, FormItem, FormControl, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { useToast } from '@/hooks/use-toast'
import { X } from 'lucide-react'
import {
  Sparkles, Globe, Car, Trophy, Smartphone, Sticker,
  PlugZap, Headphones, Watch, Gamepad2,
} from 'lucide-react'

// ── Icon registry ────────────────────────────────────────────
export const ICON_REGISTRY: Record<string, { label: string; icon: React.ElementType }> = {
  Sparkles:   { label: 'لمعة',          icon: Sparkles },
  Globe:      { label: 'عالم',          icon: Globe },
  Car:        { label: 'سيارة',         icon: Car },
  Trophy:     { label: 'كأس',           icon: Trophy },
  Smartphone: { label: 'هاتف',          icon: Smartphone },
  Sticker:    { label: 'ملصق',          icon: Sticker },
  PlugZap:    { label: 'شاحن',          icon: PlugZap },
  Headphones: { label: 'سماعات',        icon: Headphones },
  Watch:      { label: 'ساعة ذكية',     icon: Watch },
  Gamepad2:   { label: 'يد ألعاب',      icon: Gamepad2 },
}

// ── Schema ───────────────────────────────────────────────────
const sidebarCategorySchema = z.object({
  label: z.string().min(2, 'اسم العنصر مطلوب (حرفان على الأقل)'),
  subtitle: z.string().min(1, 'الوصف الفرعي مطلوب'),
  iconKey: z.string().min(1, 'يجب اختيار أيقونة'),
  visible: z.boolean(),
})

export type SidebarCategoryFormData = z.infer<typeof sidebarCategorySchema>

export interface SidebarCategoryEditData {
  id: string
  label: string
  subtitle: string
  iconKey: string
  visible: boolean
}

// ── Props ────────────────────────────────────────────────────
interface SidebarCategoryModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialData?: SidebarCategoryEditData | null
  onSave?: (data: SidebarCategoryFormData) => void
}

// ── Component ────────────────────────────────────────────────
export function SidebarCategoryModal({
  open,
  onOpenChange,
  initialData,
  onSave,
}: SidebarCategoryModalProps) {
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(false)

  const form = useForm<SidebarCategoryFormData>({
    resolver: zodResolver(sidebarCategorySchema),
    defaultValues: {
      label: '',
      subtitle: '',
      iconKey: '',
      visible: true,
    },
  })

  // Reset form when modal opens with new data
  useEffect(() => {
    if (open && initialData) {
      form.reset({
        label: initialData.label,
        subtitle: initialData.subtitle,
        iconKey: initialData.iconKey,
        visible: initialData.visible,
      })
    } else if (open) {
      form.reset({ label: '', subtitle: '', iconKey: '', visible: true })
    }
  }, [open, initialData, form])

  const onSubmit = async (data: SidebarCategoryFormData) => {
    setIsLoading(true)
    await new Promise((r) => setTimeout(r, 600))
    onSave?.(data)
    toast.success('تم حفظ التغييرات بنجاح')
    onOpenChange(false)
    setIsLoading(false)
  }

  const iconKeys = Object.keys(ICON_REGISTRY)
  const selectedIconKey = form.watch('iconKey')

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
            type="button"
            onClick={() => onOpenChange(false)}
            className="flex items-center justify-center w-7 h-7 rounded-md hover:bg-slate-100 transition-colors"
          >
            <X className="h-4 w-4" style={{ color: '#9CA3AF' }} />
          </button>
          <span className="text-[16px] font-bold" style={{ color: '#1B2A8C' }}>
            تعديل عنصر القائمة
          </span>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col flex-1 overflow-hidden">
            <div className="px-4 sm:px-5 py-4 sm:py-5 space-y-4 overflow-y-auto flex-1">
              {/* Name */}
              <FormField
                control={form.control}
                name="label"
                render={({ field }) => (
                  <FormItem>
                    <div className="text-[12px] text-right mb-1.5" style={{ color: '#6A7282' }}>
                      اسم العنصر <span className="text-red-500">*</span>
                    </div>
                    <FormControl>
                      <Input
                        placeholder="مثال: الهواتف"
                        className="h-10 text-[13px] text-right"
                        style={{ border: '1px solid #E2E4E9', borderRadius: '8px' }}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Subtitle */}
              <FormField
                control={form.control}
                name="subtitle"
                render={({ field }) => (
                  <FormItem>
                    <div className="text-[12px] text-right mb-1.5" style={{ color: '#6A7282' }}>
                      الوصف الفرعي
                    </div>
                    <FormControl>
                      <Input
                        placeholder="مثال: تصنيف"
                        className="h-10 text-[13px] text-right"
                        style={{ border: '1px solid #E2E4E9', borderRadius: '8px' }}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Icon Selector */}
              <FormField
                control={form.control}
                name="iconKey"
                render={({ field }) => (
                  <FormItem>
                    <div className="text-[12px] text-right mb-1.5" style={{ color: '#6A7282' }}>
                      الأيقونة <span className="text-red-500">*</span>
                    </div>
                    <FormControl>
                      <div className="grid grid-cols-5 gap-2">
                        {iconKeys.map((key) => {
                          const { label, icon: IconComp } = ICON_REGISTRY[key]
                          const isSelected = field.value === key
                          return (
                            <button
                              key={key}
                              type="button"
                              onClick={() => field.onChange(key)}
                              className={[
                                'flex flex-col items-center justify-center gap-1 p-2 rounded-lg border transition-all cursor-pointer',
                                isSelected
                                  ? 'border-[#1B2A8C] bg-[#1B2A8C]/5 ring-2 ring-[#1B2A8C]/20'
                                  : 'border-[#E2E4E9] hover:border-[#1B2A8C]/40 hover:bg-gray-50',
                              ].join(' ')}
                            >
                              <IconComp className="w-5 h-5 text-slate-700" />
                              <span className="text-[10px] text-slate-500 leading-tight">
                                {label}
                              </span>
                            </button>
                          )
                        })}
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Preview */}
              {selectedIconKey && ICON_REGISTRY[selectedIconKey] && (
                <div className="flex items-center gap-3 p-3 bg-[#F4F5F7] rounded-lg">
                  <div className="flex items-center justify-center w-8 h-8 bg-white rounded-lg border border-[#E2E4E9]">
                    {(() => {
                      const PreviewIcon = ICON_REGISTRY[selectedIconKey].icon
                      return <PreviewIcon className="w-[14px] h-[14px] text-black" />
                    })()}
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[12px] leading-[18px] text-[#000000] font-medium">
                      {form.watch('label') || 'اسم العنصر'}
                    </span>
                    <span className="text-[10px] leading-[15px] text-[#6A7282]">
                      {form.watch('subtitle') || 'الوصف الفرعي'}
                    </span>
                  </div>
                </div>
              )}

              {/* Visibility */}
              <FormField
                control={form.control}
                name="visible"
                render={({ field }) => (
                  <FormItem>
                    <div className="flex items-center justify-between h-10 px-3 rounded-lg border bg-white" style={{ borderColor: '#E2E4E9' }}>
                      <span className="text-[13px]" style={{ color: '#6A7282' }}>إظهار في القائمة</span>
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
                {isLoading ? 'جارٍ الحفظ...' : 'حفظ التغييرات'}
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
