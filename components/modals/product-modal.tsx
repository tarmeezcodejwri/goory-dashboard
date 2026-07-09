'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { X, Plus, Trash2, Bold, Italic, Heading1, Heading2, Pilcrow, ImageIcon } from 'lucide-react'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Form, FormField, FormItem, FormControl, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { useToast } from '@/hooks/use-toast'
import type { Product } from '@/types'
import { ProductService } from '@/lib/api-services'

// ─── Schema ──────────────────────────────────────────────────────────────────

const productSchema = z.object({
  nameAr: z.string().min(2, 'اسم المنتج (بالعربي) مطلوب'),
  nameEn: z.string().min(1, 'اسم المنتج بالإنجليزي مطلوب'),
  metaDescription: z.string().min(1, 'الوصف المختصر مطلوب'),
  description: z.string().min(1, 'الوصف التفصيلي مطلوب'),
  // Badges
  badgeBestSeller: z.boolean(),
  badgeNewArrival: z.boolean(),
  badgeRecommended: z.boolean(),
  badgeCustomText: z.string(),
  // Highlights
  highlight1Text: z.string(),
  highlight1Icon: z.string(),
  highlight2Text: z.string(),
  highlight2Icon: z.string(),
  // Pricing
  basePrice: z.number().min(0, 'السعر الأساسي يجب أن يكون صفراً أو أكثر'),
  discountPrice: z.number().min(0, 'سعر التخفيض يجب أن يكون صفراً أو أكثر'),
  cost: z.number().min(0, 'التكلفة يجب أن تكون صفراً أو أكثر'),
  includesTax: z.boolean(),
  // Inventory
  sku: z.string().min(1, 'رمز المنتج (SKU) مطلوب'),
  barcode: z.string().min(1, 'الباركود مطلوب'),
  quantity: z.number().int().min(0, 'الكمية يجب أن تكون صفراً أو أكثر'),
  hasShipping: z.boolean(),
})

type ProductFormData = z.infer<typeof productSchema>

interface Variant {
  id: string
  type: string
  priceModifier: number
  quantity: number
}

interface ProductModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialData?: Partial<Product>
  onSave?: () => void
}

// ─── Styles ──────────────────────────────────────────────────────────────────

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

const sectionTitle: React.CSSProperties = {
  color: '#1B2A8C',
  fontSize: '13px',
  fontWeight: 700,
  textAlign: 'right',
  marginBottom: '12px',
}

// ─── Component ───────────────────────────────────────────────────────────────

export function ProductModal({ open, onOpenChange, initialData, onSave }: ProductModalProps) {
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(false)
  const [mediaPreview, setMediaPreview] = useState<string | null>(initialData?.image ?? null)
  const [variants, setVariants] = useState<Variant[]>([
    { id: '1', type: 'أسود / 256GB', priceModifier: 0, quantity: 50 },
  ])

  const form = useForm<ProductFormData>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      nameAr: initialData?.name ?? '',
      nameEn: '',
      metaDescription: '',
      description: initialData?.description ?? '',
      basePrice: initialData?.price ?? 0,
      discountPrice: initialData?.compareAtPrice ?? 0,
      cost: initialData?.cost ?? 0,
      includesTax: false,
      sku: initialData?.sku ?? 'SKU-001',
      barcode: '1234567890',
      quantity: initialData?.stock ?? 0,
      hasShipping: false,
      badgeBestSeller: false,
      badgeNewArrival: false,
      badgeRecommended: false,
      badgeCustomText: '',
      highlight1Text: '',
      highlight1Icon: '',
      highlight2Text: '',
      highlight2Icon: '',
    },
  })

  const includesTax = form.watch('includesTax')
  const hasShipping = form.watch('hasShipping')
  const badgeBestSeller = form.watch('badgeBestSeller')
  const badgeNewArrival = form.watch('badgeNewArrival')
  const badgeRecommended = form.watch('badgeRecommended')

  const onSubmit = async (data: ProductFormData) => {
    setIsLoading(true)
    try {
      const payload: Partial<Product> = {
        name: data.nameAr,
        description: data.description,
        price: data.basePrice,
        compareAtPrice: data.discountPrice,
        cost: data.cost,
        sku: data.sku,
        stock: data.quantity,
        status: initialData?.status ?? 'active',
      }
      
      if (initialData?.id) {
        await ProductService.update(initialData.id, payload)
        toast.success('تم تعديل المنتج بنجاح')
      } else {
        await ProductService.create(payload)
        toast.success('تم إضافة المنتج بنجاح')
      }
      onSave?.()
      onOpenChange(false)
      form.reset()
    } catch (err: any) {
      toast.error(err.message || 'حدث خطأ أثناء حفظ المنتج')
    } finally {
      setIsLoading(false)
    }
  }

  const addVariant = () => {
    setVariants((prev) => [
      ...prev,
      { id: Date.now().toString(), type: '', priceModifier: 0, quantity: 0 },
    ])
  }

  const removeVariant = (id: string) => {
    setVariants((prev) => prev.filter((v) => v.id !== id))
  }

  const updateVariant = (id: string, field: keyof Variant, value: string | number) => {
    setVariants((prev) =>
      prev.map((v) => (v.id === id ? { ...v, [field]: value } : v))
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="p-0 overflow-hidden gap-0"
        style={{
          maxWidth: '1040px',
          width: '95vw',
          borderRadius: '16px',
          boxShadow: '0px 8px 40px rgba(0,0,0,0.14)',
        }}
        dir="rtl"
      >
        {/* ── Header ── */}
        <div
          className="flex items-center justify-between px-6 py-4 border-b flex-shrink-0"
          style={{ borderColor: '#E2E4E9' }}
        >
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="flex items-center justify-center w-7 h-7 rounded-md hover:bg-slate-100 transition-colors"
          >
            <X className="h-4 w-4" style={{ color: '#9CA3AF' }} />
          </button>
          <span className="text-[17px] font-bold" style={{ color: '#1B2A8C' }}>
            {initialData?.name ? 'تعديل المنتج' : 'تفاصيل المنتج'}
          </span>
        </div>

        {/* ── Two-Column Body ── */}
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <div className="flex flex-col md:flex-row max-h-[78vh] overflow-y-auto" style={{ direction: 'rtl' }}>

              {/* ══════ Right Column — Content & Media ══════ */}
              <div
                className="flex-1 px-4 sm:px-6 py-5 space-y-5 md:border-l border-b md:border-b-0"
                style={{ borderColor: '#E2E4E9', minWidth: 0 }}
              >
                {/* Arabic Name */}
                <FormField
                  control={form.control}
                  name="nameAr"
                  render={({ field }) => (
                    <FormItem>
                      <label style={fieldLabel}>اسم المنتج (بالعربي)</label>
                      <FormControl>
                        <Input placeholder="اسم المنتج بالعربي" style={fieldInput} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* English Name */}
                <FormField
                  control={form.control}
                  name="nameEn"
                  render={({ field }) => (
                    <FormItem>
                      <label style={fieldLabel}>اسم المنتج (بالإنجليزي)</label>
                      <FormControl>
                        <Input
                          placeholder="Product name in english"
                          style={{ ...fieldInput, direction: 'ltr', textAlign: 'left' }}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Meta Description */}
                <FormField
                  control={form.control}
                  name="metaDescription"
                  render={({ field }) => (
                    <FormItem>
                      <label style={fieldLabel}>الوصف المختصر (META)</label>
                      <FormControl>
                        <Input placeholder="وصف سيو مختصر" style={fieldInput} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Rich Text Description */}
                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <label style={fieldLabel}>الوصف التفصيلي</label>
                      <FormControl>
                        <div style={{ border: '1px solid #E2E4E9', borderRadius: '10px', overflow: 'hidden' }}>
                          {/* Toolbar */}
                          <div
                            className="flex items-center gap-1 px-3 py-2 border-b flex-row-reverse"
                            style={{ borderColor: '#E2E4E9', backgroundColor: '#F9FAFB' }}
                          >
                            {[
                              { label: 'B', icon: <Bold className="h-3.5 w-3.5" /> },
                              { label: 'I', icon: <Italic className="h-3.5 w-3.5" /> },
                              { label: 'H1', icon: <Heading1 className="h-3.5 w-3.5" /> },
                              { label: 'H2', icon: <Heading2 className="h-3.5 w-3.5" /> },
                              { label: '¶', icon: <Pilcrow className="h-3.5 w-3.5" /> },
                            ].map((btn) => (
                              <button
                                key={btn.label}
                                type="button"
                                className="flex items-center justify-center w-7 h-7 rounded text-xs font-medium hover:bg-white transition-colors"
                                style={{ color: '#374151' }}
                              >
                                {btn.icon}
                              </button>
                            ))}
                          </div>
                          <textarea
                            placeholder="أدخل الوصف التفصيلي هنا..."
                            rows={4}
                            className="w-full px-3 py-2.5 text-[13px] outline-none resize-none bg-white"
                            style={{ direction: 'rtl', textAlign: 'right', color: '#374151' }}
                            value={field.value}
                            onChange={field.onChange}
                          />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Media Upload */}
                <div>
                  <label style={fieldLabel}>الوسائط</label>
                  <div
                    className="flex items-center justify-center rounded-xl cursor-pointer hover:bg-slate-50 transition-colors"
                    style={{ border: '2px dashed #E2E4E9', minHeight: '130px', backgroundColor: '#FAFAFA' }}
                    onClick={() => document.getElementById('product-media-upload')?.click()}
                  >
                    <input
                      id="product-media-upload"
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        if (file) setMediaPreview(URL.createObjectURL(file))
                      }}
                    />
                    {mediaPreview ? (
                      <img
                        src={mediaPreview}
                        alt="media"
                        className="max-h-32 max-w-full rounded-lg object-contain"
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-2 py-6">
                        <div
                          className="flex items-center justify-center w-10 h-10 rounded-xl"
                          style={{ backgroundColor: '#EEF0F8' }}
                        >
                          <ImageIcon className="h-5 w-5" style={{ color: '#1B2A8C' }} />
                        </div>
                        <p className="text-[12px]" style={{ color: '#9CA3AF' }}>اسحب وأفلت الصور هنا</p>
                        <p className="text-[11px]" style={{ color: '#1B2A8C' }}>الصورة الأولى = غلاف المنتج</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Badges */}
                <div>
                  <p style={sectionTitle}>شارات المنتج (BADGES)</p>
                  <div className="flex items-center gap-5 mb-3 justify-end flex-row-reverse">
                    {([
                      { key: 'badgeBestSeller', label: 'الأكثر مبيعاً', val: badgeBestSeller },
                      { key: 'badgeNewArrival', label: 'وصول حديث', val: badgeNewArrival },
                      { key: 'badgeRecommended', label: 'موصى به', val: badgeRecommended },
                    ] as const).map((badge) => (
                      <label key={badge.key} className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={badge.val}
                          onChange={(e) => form.setValue(badge.key, e.target.checked)}
                          className="w-4 h-4 accent-[#1B2A8C] cursor-pointer"
                        />
                        <span className="text-[12px]" style={{ color: '#374151' }}>{badge.label}</span>
                      </label>
                    ))}
                  </div>
                  <FormField
                    control={form.control}
                    name="badgeCustomText"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <Input
                            placeholder="نص شارة مخصص (مثلاً: خصم ٢٠٪)"
                            style={fieldInput}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {/* Highlights */}
                <div>
                  <p style={sectionTitle}>مميزات المنتج (HIGHLIGHTS)</p>
                  <div className="space-y-2.5">
                    <div className="flex gap-2">
                      <FormField
                        control={form.control}
                        name="highlight1Text"
                        render={({ field }) => (
                          <FormItem className="flex-1">
                            <FormControl>
                              <Input
                                placeholder="نص الميزة (مثلاً: أصلي ١٠٠٪)"
                                style={{ ...fieldInput }}
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="highlight1Icon"
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Input
                                placeholder="🏆"
                                style={{ ...fieldInput, width: '56px', textAlign: 'center' }}
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <div className="flex gap-2">
                      <FormField
                        control={form.control}
                        name="highlight2Text"
                        render={({ field }) => (
                          <FormItem className="flex-1">
                            <FormControl>
                              <Input
                                placeholder="نص الميزة (مثلاً: توصيل مجاني)"
                                style={{ ...fieldInput }}
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="highlight2Icon"
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Input
                                placeholder="🚚"
                                style={{ ...fieldInput, width: '56px', textAlign: 'center' }}
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* ══════ Left Column — Pricing, Inventory, Variants ══════ */}
              <div
                className="px-4 sm:px-6 py-5 space-y-6 md:flex-shrink-0 md:w-[360px]"
              >
                {/* Pricing */}
                <div>
                  <p style={sectionTitle}>التسعير</p>
                  <div className="grid grid-cols-3 gap-2 mb-3">
                    <FormField
                      control={form.control}
                      name="basePrice"
                      render={({ field }) => (
                        <FormItem>
                          <label style={{ ...fieldLabel, textAlign: 'center', fontSize: '11px' }}>الأساسي</label>
                          <div className="relative">
                            <Input
                              type="number"
                              step="0.01"
                              placeholder="0.00"
                              style={{ ...fieldInput, paddingLeft: '36px', textAlign: 'center' }}
                              {...field}
                              onChange={(e) => field.onChange(Number(e.target.value))}
                            />
                            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] pointer-events-none" style={{ color: '#9CA3AF' }}>ر.س</span>
                          </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="discountPrice"
                      render={({ field }) => (
                        <FormItem>
                          <label style={{ ...fieldLabel, textAlign: 'center', fontSize: '11px' }}>التخفيض</label>
                          <div className="relative">
                            <Input
                              type="number"
                              step="0.01"
                              placeholder="0.00"
                              style={{ ...fieldInput, paddingLeft: '36px', textAlign: 'center' }}
                              {...field}
                              onChange={(e) => field.onChange(Number(e.target.value))}
                            />
                            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] pointer-events-none" style={{ color: '#9CA3AF' }}>ر.س</span>
                          </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="cost"
                      render={({ field }) => (
                        <FormItem>
                          <label style={{ ...fieldLabel, textAlign: 'center', fontSize: '11px' }}>الكلفة</label>
                          <div className="relative">
                            <Input
                              type="number"
                              step="0.01"
                              placeholder="0.00"
                              style={{ ...fieldInput, paddingLeft: '36px', textAlign: 'center' }}
                              {...field}
                              onChange={(e) => field.onChange(Number(e.target.value))}
                            />
                            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] pointer-events-none" style={{ color: '#9CA3AF' }}>ر.س</span>
                          </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  {/* VAT Toggle */}
                  <div className="flex items-center justify-end gap-2.5">
                    <span className="text-[12px]" style={{ color: '#374151' }}>
                      السعر يشمل ضريبة القيمة المضافة
                    </span>
                    <Switch
                      checked={includesTax}
                      onCheckedChange={(checked) => form.setValue('includesTax', checked)}
                      className="data-[state=checked]:bg-[#1B2A8C]"
                    />
                  </div>
                </div>

                {/* Inventory */}
                <div>
                  <p style={sectionTitle}>المخزون</p>
                  <div className="grid grid-cols-2 gap-2 mb-3">
                    <FormField
                      control={form.control}
                      name="sku"
                      render={({ field }) => (
                        <FormItem>
                          <label style={{ ...fieldLabel, textAlign: 'center', fontSize: '11px' }}>SKU</label>
                          <Input
                            placeholder="SKU-001"
                            style={{ ...fieldInput, textAlign: 'center', direction: 'ltr' }}
                            {...field}
                          />
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="barcode"
                      render={({ field }) => (
                        <FormItem>
                          <label style={{ ...fieldLabel, textAlign: 'center', fontSize: '11px' }}>باركود</label>
                          <Input
                            placeholder="1234567890"
                            style={{ ...fieldInput, textAlign: 'center', direction: 'ltr' }}
                            {...field}
                          />
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="quantity"
                    render={({ field }) => (
                      <FormItem className="mb-3">
                        <label style={{ ...fieldLabel, textAlign: 'center', fontSize: '11px' }}>الكمية</label>
                        <Input
                          type="number"
                          placeholder="0"
                          style={{ ...fieldInput, textAlign: 'center' }}
                          {...field}
                          onChange={(e) => field.onChange(Number(e.target.value))}
                        />
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="flex items-center justify-end gap-2.5">
                    <span className="text-[12px]" style={{ color: '#374151' }}>
                      هل تريد شريحه اضافيه ؟
                    </span>
                    <Switch
                      checked={hasShipping}
                      onCheckedChange={(checked) => form.setValue('hasShipping', checked)}
                      className="data-[state=checked]:bg-[#1B2A8C]"
                    />
                  </div>
                </div>

                {/* Variants */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <button
                      type="button"
                      onClick={addVariant}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium border transition-colors hover:bg-slate-50"
                      style={{ borderColor: '#E2E4E9', color: '#374151' }}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      إضافة خيار (مثل اللون)
                    </button>
                    <p style={{ ...sectionTitle, marginBottom: 0 }}>الخيارات (VARIANTS)</p>
                  </div>

                  {variants.length > 0 && (
                    <div className="rounded-xl overflow-hidden" style={{ border: '1px solid #E2E4E9' }}>
                      {/* Table Header */}
                      <div
                        className="grid text-[11px] font-semibold px-3 py-2"
                        style={{
                          gridTemplateColumns: '1fr 72px 64px 56px',
                          backgroundColor: '#F9FAFB',
                          borderBottom: '1px solid #E2E4E9',
                          color: '#6A7282',
                          direction: 'rtl',
                        }}
                      >
                        <span className="text-right">النوع</span>
                        <span className="text-center">السعر (+)</span>
                        <span className="text-center">الكمية</span>
                        <span className="text-center">إجراءات</span>
                      </div>

                      {/* Table Rows */}
                      {variants.map((v, idx) => (
                        <div
                          key={v.id}
                          className="grid items-center px-3 py-2"
                          style={{
                            gridTemplateColumns: '1fr 72px 64px 56px',
                            borderBottom: idx < variants.length - 1 ? '1px solid #F3F4F6' : 'none',
                            direction: 'rtl',
                          }}
                        >
                          <input
                            className="text-[12px] bg-transparent outline-none text-right w-full pr-1"
                            style={{ color: '#374151' }}
                            value={v.type}
                            onChange={(e) => updateVariant(v.id, 'type', e.target.value)}
                            placeholder="النوع..."
                          />
                          <span className="text-[12px] text-center block" style={{ color: '#374151' }}>
                            + {v.priceModifier.toFixed(2)}
                          </span>
                          <span className="text-[12px] text-center block" style={{ color: '#374151' }}>
                            {v.quantity}
                          </span>
                          <div className="flex justify-center">
                            <button
                              type="button"
                              onClick={() => removeVariant(v.id)}
                              className="flex items-center gap-0.5 px-2 py-1 rounded-md text-[11px] font-medium border transition-colors hover:bg-red-50"
                              style={{ borderColor: '#FECACA', color: '#EF4444' }}
                            >
                              <Trash2 className="h-3 w-3" />
                              حذف
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* ── Footer ── */}
            <div
              className="flex items-center gap-3 px-6 py-4 border-t flex-shrink-0"
              style={{ borderColor: '#E2E4E9', backgroundColor: '#FFFFFF' }}
            >
              <Button
                type="submit"
                disabled={isLoading}
                className="flex-1 h-[42px] text-[14px] font-semibold"
                style={{ backgroundColor: '#1B2A8C', borderRadius: '10px', color: '#FFFFFF', border: 'none' }}
              >
                {isLoading ? 'جارٍ الحفظ...' : 'حفظ التغييرات'}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="flex-1 h-[42px] text-[14px] font-medium"
                style={{ borderColor: '#E2E4E9', color: '#374151', backgroundColor: '#FFFFFF', borderRadius: '10px' }}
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
