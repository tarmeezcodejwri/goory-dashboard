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
import { Switch } from '@/components/ui/switch'
import { useToast } from '@/hooks/use-toast'
import RyalIcon from '@/components/shared/RyalIcon'
import type { ShippingZone } from '@/types'

const shippingZoneSchema = z.object({
  name: z.string().min(2, 'اسم المنطقة مطلوب (حرفان على الأقل)'),
  cities: z.string().min(1, 'أدخل المدن'),
  price: z.number().min(0, 'السعر يجب أن يكون أكبر من صفر'),
  freeShippingThreshold: z.number().min(0),
  estimatedDays: z.string().optional(),
  status: z.enum(['active', 'inactive']),
})

type ShippingZoneFormData = z.infer<typeof shippingZoneSchema>

interface ShippingZoneModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialData?: Partial<ShippingZone>
  onSave: (data: Omit<ShippingZone, 'id'>) => void
}

export function ShippingZoneModal({ open, onOpenChange, initialData, onSave }: ShippingZoneModalProps) {
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(false)
  const [tags, setTags] = useState<string[]>(['الرياض', 'جدة', 'مكة المكرمة'])
  const [tagInput, setTagInput] = useState('')
  const [isActive, setIsActive] = useState(true)

  const form = useForm<ShippingZoneFormData>({
    resolver: zodResolver(shippingZoneSchema),
    defaultValues: {
      name: initialData?.name ?? '',
      cities: '',
      price: initialData?.price ?? 15,
      freeShippingThreshold: 200,
      estimatedDays: '',
      status: initialData?.status ?? 'active',
    },
  })

  const onSubmit = async (data: ShippingZoneFormData) => {
    setIsLoading(true)
    await new Promise((r) => setTimeout(r, 800))
    onSave({
      name: data.name,
      price: data.price,
      estimatedDays: Number(data.estimatedDays) || 0,
      status: data.status,
    })
    toast.success('تم حفظ منطقة الشحن بنجاح')
    form.reset()
    setIsLoading(false)
  }

  const removeTag = (tag: string) => setTags(tags.filter((t) => t !== tag))
  const addTag = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && tagInput.trim()) {
      e.preventDefault()
      setTags([...tags, tagInput.trim()])
      setTagInput('')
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
          <span
            className="text-[16px] font-bold"
            style={{ color: '#1B2A8C', lineHeight: '24px' }}
          >
            {initialData?.id ? 'تعديل منطقة توصيل' : 'إضافة منطقة توصيل'}
          </span>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col flex-1 overflow-hidden">
            {/* Body */}
            <div className="px-4 sm:px-5 py-4 sm:py-5 space-y-4 overflow-y-auto flex-1">
              {/* Zone name */}
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <div className="text-[12px] text-right mb-1.5" style={{ color: '#6A7282' }}>
                      اسم المنطقة
                    </div>
                    <FormControl>
                      <Input
                        placeholder="مثلاً: الرياض — الوسطى"
                        {...field}
                        className="h-10 text-[13px] text-right"
                        style={{
                          border: '1px solid #E2E4E9',
                          borderRadius: '8px',
                          backgroundColor: '#FFFFFF',
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Cities / Regions */}
              <div className="space-y-1.5">
                <div className="text-[12px] text-right mb-1.5" style={{ color: '#6A7282' }}>
                  المدن / المناطق
                </div>
                <Input
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={addTag}
                  placeholder="الرياض، الخبر، الدمام..."
                  className="h-10 text-[13px] text-right"
                  style={{
                    border: '1px solid #E2E4E9',
                    borderRadius: '8px',
                    backgroundColor: '#FFFFFF',
                  }}
                />
                {tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2 justify-end">
                    {tags.map((tag) => (
                      <span
                        key={tag}
                        className="flex items-center gap-1 px-2.5 py-1 text-[12px] rounded-full"
                        style={{ backgroundColor: '#EEF0F8', color: '#1B2A8C' }}
                      >
                        <button
                          type="button"
                          onClick={() => removeTag(tag)}
                          className="text-[#1B2A8C] hover:text-red-500 font-bold leading-none"
                        >
                          ×
                        </button>
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Shipping cost & free threshold */}
              <div className="grid grid-cols-2 gap-3">
                <FormField
                  control={form.control}
                  name="price"
                  render={({ field }) => (
                    <FormItem>
                      <div className="flex items-center gap-1 text-[12px] text-right mb-1.5" style={{ color: '#6A7282' }}>
                        تكلفة الشحن
                        <RyalIcon className="h-3 w-[10px]" />
                      </div>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="15.00"
                          {...field}
                          onChange={(e) => field.onChange(Number(e.target.value))}
                          className="h-10 text-[13px]"
                          style={{
                            border: '1px solid #E2E4E9',
                            borderRadius: '8px',
                            backgroundColor: '#FFFFFF',
                          }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="freeShippingThreshold"
                  render={({ field }) => (
                    <FormItem>
                      <div className="flex items-center gap-1 text-[12px] text-right mb-1.5" style={{ color: '#6A7282' }}>
                        شحن مجاني فوق
                        <RyalIcon className="h-3 w-[10px]" />
                      </div>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="200.00"
                          {...field}
                          onChange={(e) => field.onChange(Number(e.target.value))}
                          className="h-10 text-[13px]"
                          style={{
                            border: '1px solid #E2E4E9',
                            borderRadius: '8px',
                            backgroundColor: '#FFFFFF',
                          }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Estimated delivery time */}
              <FormField
                control={form.control}
                name="estimatedDays"
                render={({ field }) => (
                  <FormItem>
                    <div className="text-[12px] text-right mb-1.5" style={{ color: '#6A7282' }}>
                      وقت التسليم المتوقع
                    </div>
                    <FormControl>
                      <Input
                        placeholder=""
                        {...field}
                        className="h-10 text-[13px] text-right"
                        style={{
                          border: '1px solid #E2E4E9',
                          borderRadius: '8px',
                          backgroundColor: '#FFFFFF',
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Active toggle */}
              <div className="flex items-center justify-end gap-2">
                <Switch
                  checked={isActive}
                  onCheckedChange={setIsActive}
                  className="data-checked:bg-[#1B2A8C]"
                />
                <span className="text-[13px] font-medium" style={{ color: '#111827' }}>
                  المنطقة نشطة
                </span>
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
                style={{
                  backgroundColor: '#1B2A8C',
                  borderRadius: '8px',
                  color: '#FFFFFF',
                  border: 'none',
                }}
              >
                {isLoading ? 'جارٍ الحفظ...' : 'حفظ المنطقة'}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="h-[38px] px-5 text-[13px] font-medium"
                style={{
                  borderColor: '#E2E4E9',
                  color: '#374151',
                  backgroundColor: '#FFFFFF',
                  borderRadius: '8px',
                }}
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
