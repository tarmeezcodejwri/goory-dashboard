'use client'

import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { X, ImageIcon } from 'lucide-react'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Form, FormField, FormItem, FormControl, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { useToast } from '@/hooks/use-toast'
import type { Category } from '@/types'
import { CategoryService } from '@/lib/api-services'

const categorySchema = z.object({
  nameAr: z.string().min(2, 'اسم التصنيف (بالعربي) مطلوب'),
  nameEn: z.string().min(2, 'اسم التصنيف (بالإنجليزي) مطلوب'),
  description: z.string().optional(),
  order: z.number().int().min(0, 'الترتيب يجب أن يكون 0 أو أكثر'),
  isActive: z.boolean(),
})

type CategoryFormData = z.infer<typeof categorySchema>

interface CategoryModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialData?: Partial<Category> & { isActive?: boolean; nameAr?: string; nameEn?: string }
  onSave?: () => void
}

const fieldLabel: React.CSSProperties = {
  color: '#6A7282',
  fontSize: '12px',
  marginBottom: '6px',
  display: 'block',
  textAlign: 'right',
}

const fieldInput: React.CSSProperties = {
  border: '1px solid #E2E4E9',
  borderRadius: '8px',
  height: '40px',
  fontSize: '13px',
  direction: 'rtl',
  textAlign: 'right',
}

export function CategoryModal({ open, onOpenChange, initialData, onSave }: CategoryModalProps) {
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(false)
  const [mediaPreview, setMediaPreview] = useState<string | null>(null)
  const [categoryImageFile, setCategoryImageFile] = useState<File | null>(null)

  const form = useForm<CategoryFormData>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      nameAr: '',
      nameEn: '',
      description: '',
      order: 0,
      isActive: true,
    },
  })

  // Pre-fill form when editing
  useEffect(() => {
    if (open && initialData) {
      form.reset({
        nameAr: initialData.nameAr || initialData.name || '',
        nameEn: initialData.nameEn || initialData.name || '',
        description: initialData.description || '',
        order: initialData.order ?? 0,
        isActive: initialData.isActive !== false,
      })
      setMediaPreview(initialData.image || null)
      setCategoryImageFile(null)
    } else if (open) {
      form.reset({
        nameAr: '',
        nameEn: '',
        description: '',
        order: 0,
        isActive: true,
      })
      setMediaPreview(null)
      setCategoryImageFile(null)
    }
  }, [open, initialData, form])

  const onSubmit = async (data: CategoryFormData) => {
    setIsLoading(true)
    try {
      const fd = new FormData()
      fd.append('name_ar', data.nameAr)
      fd.append('name_en', data.nameEn)
      if (data.description) fd.append('description', data.description)
      fd.append('display_order', String(data.order))
      fd.append('is_active', data.isActive ? '1' : '0')
      
      if (categoryImageFile) {
        fd.append('image', categoryImageFile)
      }

      if (initialData?.id) {
        fd.append('_method', 'PUT')
        await CategoryService.update(initialData.id, fd)
        toast.success('تم تعديل التصنيف بنجاح')
      } else {
        await CategoryService.create(fd)
        toast.success('تم إضافة التصنيف بنجاح')
      }

      onSave?.()
      onOpenChange(false)
      form.reset()
      setCategoryImageFile(null)
      setMediaPreview(null)
    } catch (err: any) {
      if (err.errors) {
        const firstError = Object.values(err.errors as Record<string, string[]>)[0]?.[0]
        toast.error('فشل حفظ التصنيف', firstError || err.message || 'يرجى التحقق من البيانات')
      } else {
        toast.error('فشل حفظ التصنيف', err.message || 'حدث خطأ غير متوقع')
      }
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
          maxWidth: '480px',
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
            {initialData?.id ? 'تعديل التصنيف' : 'إضافة تصنيف'}
          </span>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col flex-1 overflow-hidden">
            <div className="px-4 sm:px-5 py-4 sm:py-5 space-y-4 overflow-y-auto flex-1">
              {/* Category Name Arabic */}
              <FormField
                control={form.control}
                name="nameAr"
                render={({ field }) => (
                  <FormItem>
                    <label style={fieldLabel}>اسم التصنيف (بالعربي)</label>
                    <FormControl>
                      <Input
                        placeholder="مثال: إلكترونيات"
                        {...field}
                        style={fieldInput}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Category Name English */}
              <FormField
                control={form.control}
                name="nameEn"
                render={({ field }) => (
                  <FormItem>
                    <label style={fieldLabel}>اسم التصنيف (بالإنجليزي)</label>
                    <FormControl>
                      <Input
                        placeholder="e.g. Electronics"
                        {...field}
                        style={{ ...fieldInput, direction: 'ltr', textAlign: 'left' }}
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
                    <label style={fieldLabel}>الوصف (اختياري)</label>
                    <FormControl>
                      <Textarea
                        placeholder="أدخل وصف التصنيف..."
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

              {/* Display Order */}
              <FormField
                control={form.control}
                name="order"
                render={({ field }) => (
                  <FormItem>
                    <label style={fieldLabel}>ترتيب العرض</label>
                    <FormControl>
                      <Input
                        type="number"
                        placeholder="0"
                        {...field}
                        onChange={(e) => field.onChange(Number(e.target.value))}
                        style={fieldInput}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Image Upload */}
              <div className="space-y-1.5">
                <label style={fieldLabel}>صورة التصنيف</label>
                <div
                  className="w-full h-[100px] rounded-lg flex flex-col items-center justify-center gap-1 cursor-pointer hover:bg-slate-50 transition-colors"
                  style={{ border: `1.5px dashed ${categoryImageFile || mediaPreview ? '#1B2A8C' : '#D1D5DB'}`, backgroundColor: '#FAFAFA' }}
                  onClick={() => document.getElementById('category-image-upload')?.click()}
                >
                  <input
                    id="category-image-upload"
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      if (file) {
                        setCategoryImageFile(file)
                        setMediaPreview(URL.createObjectURL(file))
                      }
                    }}
                  />
                  {mediaPreview ? (
                    <div className="relative">
                      <img
                        src={mediaPreview}
                        alt="category preview"
                        className="max-h-20 max-w-full rounded object-contain"
                      />
                      <button
                        type="button"
                        className="absolute -top-1 -left-1 w-4 h-4 rounded-full bg-red-500 flex items-center justify-center"
                        onClick={(e) => { e.stopPropagation(); setCategoryImageFile(null); setMediaPreview(null) }}
                      >
                        <X className="h-2.5 w-2.5 text-white" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <ImageIcon className="h-5 w-5" style={{ color: '#9CA3AF' }} />
                      <span className="text-[12px]" style={{ color: '#9CA3AF' }}>
                        ارفع صورة التصنيف
                      </span>
                    </>
                  )}
                </div>
              </div>

              {/* Active Toggle */}
              <FormField
                control={form.control}
                name="isActive"
                render={({ field }) => (
                  <FormItem className="flex items-center justify-between">
                    <label style={{ ...fieldLabel, marginBottom: 0 }}>نشط</label>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        className="data-[state=checked]:bg-[#1B2A8C]"
                      />
                    </FormControl>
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
