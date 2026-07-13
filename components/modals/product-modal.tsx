'use client'

import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { X, Plus, Trash2, Bold, Italic, Heading1, Heading2, Pilcrow, ImageIcon } from 'lucide-react'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Form, FormField, FormItem, FormControl, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import type { Product } from '@/types'
import { ProductService, CategoryService, BrandService } from '@/lib/api-services'

// ─── Schema ──────────────────────────────────────────────────────────────────

const productSchema = z.object({
  nameAr: z.string().min(2, 'اسم المنتج (بالعربي) مطلوب'),
  nameEn: z.string().min(1, 'اسم المنتج بالإنجليزي مطلوب'),
  metaDescription: z.string().optional(),
  description: z.string().optional(),
  productType: z.enum(['sim', 'mobile', 'other']),
  categoryId: z.string().min(1, 'الفئة مطلوبة'),
  brandId: z.string().min(1, 'العلامة التجارية مطلوبة'),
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
  sku: z.string().optional(),
  barcode: z.string().optional(),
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
  const [primaryImageFile, setPrimaryImageFile] = useState<File | null>(null)
  const [variants, setVariants] = useState<Variant[]>([
    { id: '1', type: 'أسود / 256GB', priceModifier: 0, quantity: 50 },
  ])
  const [categories, setCategories] = useState<Array<{ id: string; name: string }>>(() => [])
  const [brands, setBrands] = useState<Array<{ id: string; name: string }>>(() => [])

  // Load categories and brands when modal opens
  useEffect(() => {
    if (!open) return
    CategoryService.getAll()
      .then((res) => {
        if (res.success && Array.isArray(res.data)) {
          setCategories(res.data.map((c: any) => ({ id: c.id, name: c.name })))
        }
      })
      .catch(() => {})
    BrandService.getAll()
      .then((res) => {
        if (res.success && Array.isArray(res.data)) {
          setBrands(res.data.map((b: any) => ({ id: b.id, name: b.name })))
        }
      })
      .catch(() => {})
  }, [open])

  const form = useForm<ProductFormData>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      nameAr: initialData?.name ?? '',
      nameEn: (initialData as any)?.nameEn ?? '',
      metaDescription: (initialData as any)?.metaDescription ?? '',
      description: initialData?.description ?? '',
      productType: (initialData as any)?.productType ?? 'other',
      categoryId: String(initialData?.categoryId ?? ''),
      brandId: String((initialData as any)?.brandId ?? ''),
      basePrice: initialData?.price ?? 0,
      discountPrice: initialData?.compareAtPrice ?? 0,
      cost: initialData?.cost ?? 0,
      includesTax: false,
      sku: initialData?.sku ?? '',
      barcode: (initialData as any)?.barcode ?? '',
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

  // Reset form when modal opens or initialData changes
  useEffect(() => {
    if (open) {
      form.reset({
        nameAr: initialData?.name ?? '',
        nameEn: (initialData as any)?.nameEn ?? '',
        metaDescription: (initialData as any)?.metaDescription ?? '',
        description: initialData?.description ?? '',
        productType: (initialData as any)?.productType ?? 'other',
        categoryId: String(initialData?.categoryId ?? ''),
        brandId: String((initialData as any)?.brandId ?? ''),
        basePrice: initialData?.price ?? 0,
        discountPrice: initialData?.compareAtPrice ?? 0,
        cost: initialData?.cost ?? 0,
        includesTax: false,
        sku: initialData?.sku ?? '',
        barcode: (initialData as any)?.barcode ?? '',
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
      })
      setMediaPreview(initialData?.image ?? null)
      setPrimaryImageFile(null)
    }
  }, [open, initialData, form])

  const includesTax = form.watch('includesTax')
  const hasShipping = form.watch('hasShipping')
  const badgeBestSeller = form.watch('badgeBestSeller')
  const badgeNewArrival = form.watch('badgeNewArrival')
  const badgeRecommended = form.watch('badgeRecommended')

  const onSubmit = async (data: ProductFormData) => {
    // Validate primary image on create
    if (!initialData?.id && !primaryImageFile) {
      toast.error('الصورة الرئيسية مطلوبة', 'يرجى رفع صورة للمنتج')
      return
    }
    setIsLoading(true)
    try {
      // ✅ Build multipart/form-data (backend requires it for primary_image upload)
      const fd = new FormData()
      fd.append('name_ar', data.nameAr)
      fd.append('name_en', data.nameEn)
      fd.append('product_type', data.productType)
      fd.append('category_id', data.categoryId)
      fd.append('brand_id', data.brandId)
      fd.append('base_price', String(data.basePrice))
      fd.append('cost_price', String(data.cost))
      if (data.discountPrice > 0) fd.append('sale_price', String(data.discountPrice))
      fd.append('quantity', String(data.quantity))
      fd.append('is_vat_included', data.includesTax ? '1' : '0')
      fd.append('requires_shipping', data.hasShipping ? '1' : '0')
      fd.append('active_on_app', '1')
      fd.append('active_on_website', '1')
      if (data.description) fd.append('description', data.description)
      if (data.metaDescription) fd.append('meta_description', data.metaDescription)
      if (data.sku) fd.append('sku', data.sku)
      if (data.barcode) fd.append('barcode', data.barcode)
      if (primaryImageFile) fd.append('primary_image', primaryImageFile)

      if (initialData?.id) {
        // PUT doesn't support multipart in some setups — use POST with _method
        fd.append('_method', 'PUT')
        await ProductService.update(initialData.id, fd)
        toast.success('تم تعديل المنتج بنجاح')
      } else {
        await ProductService.create(fd)
        toast.success('تم إضافة المنتج بنجاح')
      }
      onSave?.()
      onOpenChange(false)
      form.reset()
      setPrimaryImageFile(null)
      setMediaPreview(null)
    } catch (err: any) {
      // Show per-field validation errors if available
      if (err.errors) {
        const firstError = Object.values(err.errors as Record<string, string[]>)[0]?.[0]
        toast.error('فشل حفظ المنتج', firstError || err.message || 'يرجى التحقق من البيانات')
      } else {
        toast.error(
          'فشل حفظ المنتج',
          err.message || 'يرجى التحقق من البيانات والمحاولة مرة أخرى'
        )
      }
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
        className="p-0 overflow-hidden gap-0 flex flex-col"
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
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col flex-1 overflow-hidden">
            <div className="flex flex-col md:flex-row overflow-y-auto flex-1" style={{ direction: 'rtl' }}>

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

                {/* Textarea Description */}
                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <label style={fieldLabel}>الوصف التفصيلي</label>
                      <FormControl>
                        <textarea
                          placeholder="أدخل الوصف التفصيلي هنا..."
                          rows={4}
                          className="w-full p-3 text-[13px] outline-none resize-none bg-white"
                          style={{
                            ...fieldInput,
                            height: 'auto',
                            minHeight: '100px',
                          }}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Media Upload — Primary Image */}
                <div>
                  <label style={{ ...fieldLabel, display: 'flex', alignItems: 'center', gap: '4px' }}>
                    الصورة الرئيسية
                    {!initialData?.id && <span style={{ color: '#EF4444', fontSize: '11px' }}>(مطلوبة)</span>}
                  </label>
                  <div
                    className="flex items-center justify-center rounded-xl cursor-pointer hover:bg-slate-50 transition-colors"
                    style={{ border: `2px dashed ${primaryImageFile || mediaPreview ? '#1B2A8C' : '#E2E4E9'}`, minHeight: '130px', backgroundColor: '#FAFAFA' }}
                    onClick={() => document.getElementById('product-media-upload')?.click()}
                  >
                    <input
                      id="product-media-upload"
                      type="file"
                      accept="image/jpeg,image/png,image/jpg,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        if (file) {
                          setPrimaryImageFile(file)
                          setMediaPreview(URL.createObjectURL(file))
                        }
                      }}
                    />
                    {mediaPreview ? (
                      <div className="relative">
                        <img
                          src={mediaPreview}
                          alt="media"
                          className="max-h-32 max-w-full rounded-lg object-contain"
                        />
                        <button
                          type="button"
                          className="absolute top-1 left-1 w-5 h-5 rounded-full bg-red-500 flex items-center justify-center"
                          onClick={(e) => { e.stopPropagation(); setPrimaryImageFile(null); setMediaPreview(null) }}
                        >
                          <X className="h-3 w-3 text-white" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-2 py-6">
                        <div
                          className="flex items-center justify-center w-10 h-10 rounded-xl"
                          style={{ backgroundColor: '#EEF0F8' }}
                        >
                          <ImageIcon className="h-5 w-5" style={{ color: '#1B2A8C' }} />
                        </div>
                        <p className="text-[12px]" style={{ color: '#9CA3AF' }}>اسحب وأفلت الصورة هنا</p>
                        <p className="text-[11px]" style={{ color: '#1B2A8C' }}>JPEG · PNG · WebP · بحد أقصى 5MB</p>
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
                {/* Product Type */}
                <div>
                  <p style={sectionTitle}>تصنيف المنتج</p>
                  <div className="grid grid-cols-3 gap-2">
                    <FormField
                      control={form.control}
                      name="productType"
                      render={({ field }) => {
                        const typeLabels: Record<string, string> = {
                          mobile: 'هاتف',
                          sim: 'شريحة',
                          other: 'أخرى',
                        }
                        const label = typeLabels[field.value] || 'اختر نوع'
                        return (
                          <FormItem>
                            <label style={{ ...fieldLabel, fontSize: '11px' }}>
                              نوع المنتج <span style={{ color: '#EF4444' }}>*</span>
                            </label>
                            <Select value={field.value} onValueChange={field.onChange}>
                              <SelectTrigger className="w-full text-right" style={{ ...fieldInput, paddingLeft: '8px', paddingRight: '12px' }} dir="rtl">
                                <SelectValue placeholder="اختر نوع">{label}</SelectValue>
                              </SelectTrigger>
                              <SelectContent dir="rtl">
                                <SelectItem value="mobile">هاتف (mobile)</SelectItem>
                                <SelectItem value="sim">شريحة (sim)</SelectItem>
                                <SelectItem value="other">أخرى (other)</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )
                      }}
                    />
                    <FormField
                      control={form.control}
                      name="categoryId"
                      render={({ field }) => {
                        const selectedCat = categories.find(c => String(c.id) === String(field.value))
                        const label = selectedCat ? selectedCat.name : 'اختر الفئة'
                        return (
                          <FormItem>
                            <label style={{ ...fieldLabel, fontSize: '11px' }}>
                              الفئة <span style={{ color: '#EF4444' }}>*</span>
                            </label>
                            <Select value={field.value} onValueChange={field.onChange}>
                              <SelectTrigger className="w-full text-right" style={{ ...fieldInput, paddingLeft: '8px', paddingRight: '12px' }} dir="rtl">
                                <SelectValue placeholder="اختر الفئة">{label}</SelectValue>
                              </SelectTrigger>
                              <SelectContent dir="rtl">
                                {categories.map((c) => (
                                  <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )
                      }}
                    />
                    <FormField
                      control={form.control}
                      name="brandId"
                      render={({ field }) => {
                        const selectedBrd = brands.find(b => String(b.id) === String(field.value))
                        const label = selectedBrd ? selectedBrd.name : 'اختر العلامة'
                        return (
                          <FormItem>
                            <label style={{ ...fieldLabel, fontSize: '11px' }}>
                              العلامة التجارية <span style={{ color: '#EF4444' }}>*</span>
                            </label>
                            <Select value={field.value} onValueChange={field.onChange}>
                              <SelectTrigger className="w-full text-right" style={{ ...fieldInput, paddingLeft: '8px', paddingRight: '12px' }} dir="rtl">
                                <SelectValue placeholder="اختر العلامة">{label}</SelectValue>
                              </SelectTrigger>
                              <SelectContent dir="rtl">
                                {brands.map((b) => (
                                  <SelectItem key={b.id} value={String(b.id)}>{b.name}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )
                      }}
                    />
                  </div>
                </div>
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
              className="flex flex-col-reverse sm:flex-row items-center gap-2 sm:gap-3 px-4 sm:px-6 py-3 sm:py-4 border-t flex-shrink-0"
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
