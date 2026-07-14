'use client'

import { useState, useEffect, useCallback } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { X, Plus, Trash2, ImageIcon, Loader2 } from 'lucide-react'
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
  // Badges — UI checkboxes mapped to generic backend badge objects
  badgeBestSeller: z.boolean(),
  badgeNewArrival: z.boolean(),
  badgeRecommended: z.boolean(),
  badgeCustomTextAr: z.string(),
  badgeCustomTextEn: z.string(),
  // Highlights — backend stores text_ar, text_en, sort_order (no icon column)
  // We merge the icon emoji into text_ar as a prefix for a richer display
  highlight1TextAr: z.string(),
  highlight1TextEn: z.string(),
  highlight1Icon: z.string(),
  highlight2TextAr: z.string(),
  highlight2TextEn: z.string(),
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
  // Correct backend fields (was incorrectly merged into one "hasShipping")
  hasExtraSim: z.boolean(),
  requiresShipping: z.boolean(),
})

type ProductFormData = z.infer<typeof productSchema>

// Variant maps to ProductOption on the backend
interface Variant {
  id: string       // local UI id (may be temp)
  backendId?: string // set when loaded from backend
  name: string     // backend field: name
  price: number    // backend field: price (absolute, not modifier)
  quantity: number
}

interface ProductModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialData?: Partial<Product>
  onSave?: () => void
  /** قائمة الفئات المُمررة من الخارج — عند توفّرها تُستخدم بدلاً من fetch داخلي */
  externalCategories?: Array<{ id: string; name: string }>
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Extract a leading emoji from a string and return [emoji, rest] */
function extractLeadingEmoji(text: string): [string, string] {
  const match = text.match(/^(\p{Emoji_Presentation}|\p{Extended_Pictographic})\s*/u)
  if (match) return [match[1], text.slice(match[0].length)]
  return ['', text]
}

/** Merge icon emoji prefix into text for backend storage */
function mergeIconText(icon: string, text: string): string {
  const t = text.trim()
  if (!t) return ''
  return icon ? `${icon} ${t}` : t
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

// ─── Default form values ──────────────────────────────────────────────────────

function buildDefaults(p?: Partial<Product>): ProductFormData {
  return {
    nameAr: p?.nameAr ?? p?.name ?? '',
    nameEn: p?.nameEn ?? '',
    metaDescription: p?.metaDescription ?? '',
    description: p?.description ?? '',
    productType: (p?.productType ?? 'other') as 'sim' | 'mobile' | 'other',
    categoryId: String(p?.categoryId ?? ''),
    brandId: String(p?.brandId ?? ''),
    basePrice: p?.price ?? 0,
    discountPrice: p?.compareAtPrice ?? 0,
    cost: p?.cost ?? 0,
    includesTax: p?.isVatIncluded ?? false,
    sku: p?.sku ?? '',
    barcode: p?.barcode ?? '',
    quantity: p?.stock ?? 0,
    hasExtraSim: p?.hasExtraSim ?? false,
    requiresShipping: p?.requiresShipping ?? false,
    badgeBestSeller: false,
    badgeNewArrival: false,
    badgeRecommended: false,
    badgeCustomTextAr: '',
    badgeCustomTextEn: '',
    highlight1TextAr: '',
    highlight1TextEn: '',
    highlight1Icon: '',
    highlight2TextAr: '',
    highlight2TextEn: '',
    highlight2Icon: '',
  }
}

/** Populate badge & highlight form fields from a fully-loaded Product */
function applySubEntitiesToDefaults(
  defaults: ProductFormData,
  product: Product
): ProductFormData {
  const d = { ...defaults }

  // Badges
  if (product.badges) {
    for (const badge of product.badges) {
      if (badge.labelEn === 'Best Seller') d.badgeBestSeller = true
      else if (badge.labelEn === 'New Arrival') d.badgeNewArrival = true
      else if (badge.labelEn === 'Recommended') d.badgeRecommended = true
      else {
        d.badgeCustomTextAr = badge.labelAr
        d.badgeCustomTextEn = badge.labelEn
      }
    }
  }

  // Highlights
  if (product.highlights && product.highlights.length > 0) {
    const h0 = product.highlights[0]
    const [icon0, text0] = extractLeadingEmoji(h0.textAr)
    d.highlight1Icon = icon0
    d.highlight1TextAr = text0
    d.highlight1TextEn = h0.textEn
  }
  if (product.highlights && product.highlights.length > 1) {
    const h1 = product.highlights[1]
    const [icon1, text1] = extractLeadingEmoji(h1.textAr)
    d.highlight2Icon = icon1
    d.highlight2TextAr = text1
    d.highlight2TextEn = h1.textEn
  }

  return d
}

// ─── Component ───────────────────────────────────────────────────────────────

export function ProductModal({ open, onOpenChange, initialData, onSave, externalCategories }: ProductModalProps) {
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(false)
  const [isLoadingProduct, setIsLoadingProduct] = useState(false)
  const [mediaPreview, setMediaPreview] = useState<string | null>(initialData?.image ?? null)
  const [primaryImageFile, setPrimaryImageFile] = useState<File | null>(null)

  // Variants state (maps to ProductOption on backend)
  const [variants, setVariants] = useState<Variant[]>([])

  // Loaded full product (includes badges, highlights, options)
  const [fullProduct, setFullProduct] = useState<Product | null>(null)

  const [categories, setCategories] = useState<Array<{ id: string; name: string }>>([])
  const [brands, setBrands] = useState<Array<{ id: string; name: string }>>([])

  const form = useForm<ProductFormData>({
    resolver: zodResolver(productSchema),
    defaultValues: buildDefaults(initialData),
  })

  // ── Sync external categories whenever they change ──────────────────────
  useEffect(() => {
    if (externalCategories && externalCategories.length > 0) {
      setCategories(externalCategories)
    }
  }, [externalCategories])

  // ── Load categories & brands when modal opens ────────────────────────────

  useEffect(() => {
    if (!open) return
    // تحميل الفئات من الـ API فقط إذا لم تُمرَّر من الخارج
    if (!externalCategories || externalCategories.length === 0) {
      CategoryService.getAll()
        .then((res) => {
          if (res.success && Array.isArray(res.data))
            setCategories(res.data.map((c: any) => ({ id: c.id, name: c.name })))
        })
        .catch(() => {})
    }
    BrandService.getAll()
      .then((res) => {
        if (res.success && Array.isArray(res.data))
          setBrands(res.data.map((b: any) => ({ id: b.id, name: b.name })))
      })
      .catch(() => {})
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Load full product details (with sub-entities) when editing ────────────

  const loadFullProduct = useCallback(async (id: string) => {
    setIsLoadingProduct(true)
    try {
      const res = await ProductService.getById(id)
      if (res.success && res.data) {
        const p = res.data
        setFullProduct(p)
        // Populate variants from options
        if (p.options && p.options.length > 0) {
          setVariants(
            p.options.map((o) => ({
              id: String(o.id),
              backendId: String(o.id),
              name: o.name,
              price: o.price,
              quantity: o.quantity,
            }))
          )
        } else {
          setVariants([])
        }
        // Reset form with full data + sub-entities
        const defaults = buildDefaults(p)
        const withSubs = applySubEntitiesToDefaults(defaults, p)
        form.reset(withSubs)
        setMediaPreview(p.image ?? null)
      }
    } catch {
      // fall back to initialData on error
    } finally {
      setIsLoadingProduct(false)
    }
  }, [form])

  // ── Reset when modal opens ────────────────────────────────────────────────

  useEffect(() => {
    if (!open) {
      // Clean up when closing
      setFullProduct(null)
      setVariants([])
      setPrimaryImageFile(null)
      setMediaPreview(null)
      form.reset(buildDefaults(undefined))
      return
    }

    if (initialData?.id) {
      // Edit mode — load full product with sub-entities
      form.reset(buildDefaults(initialData))
      setMediaPreview(initialData.image ?? null)
      loadFullProduct(initialData.id)
    } else {
      // Create mode — fresh form
      form.reset(buildDefaults(undefined))
      setMediaPreview(null)
      setVariants([])
      setFullProduct(null)
    }
  }, [open, initialData?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Watched form fields ───────────────────────────────────────────────────

  const includesTax = form.watch('includesTax')
  const hasExtraSim = form.watch('hasExtraSim')
  const requiresShipping = form.watch('requiresShipping')
  const badgeBestSeller = form.watch('badgeBestSeller')
  const badgeNewArrival = form.watch('badgeNewArrival')
  const badgeRecommended = form.watch('badgeRecommended')

  // ── Variant helpers ───────────────────────────────────────────────────────

  const addVariant = () =>
    setVariants((prev) => [
      ...prev,
      { id: Date.now().toString(), name: '', price: 0, quantity: 0 },
    ])

  const removeVariant = (id: string) =>
    setVariants((prev) => prev.filter((v) => v.id !== id))

  const updateVariant = (id: string, field: keyof Variant, value: string | number) =>
    setVariants((prev) =>
      prev.map((v) => (v.id === id ? { ...v, [field]: value } : v))
    )

  // ── Sub-entity sync helpers ───────────────────────────────────────────────

  /** Delete all existing badges/highlights/options for a product */
  async function clearSubEntities(product: Product) {
    const tasks: Promise<any>[] = []

    if (product.badges) {
      for (const b of product.badges) {
        tasks.push(ProductService.deleteBadge(b.id).catch(() => {}))
      }
    }
    if (product.highlights) {
      for (const h of product.highlights) {
        tasks.push(ProductService.deleteHighlight(h.id).catch(() => {}))
      }
    }
    if (product.options) {
      for (const o of product.options) {
        tasks.push(ProductService.deleteOption(o.id).catch(() => {}))
      }
    }
    await Promise.all(tasks)
  }

  /** Create badges/highlights/options for a product after main product save */
  async function saveSubEntities(productId: string, data: ProductFormData) {
    const tasks: Promise<any>[] = []

    // Badges
    if (data.badgeBestSeller)
      tasks.push(
        ProductService.createBadge(productId, {
          label_ar: 'الأكثر مبيعاً',
          label_en: 'Best Seller',
          color: '#F59E0B',
        }).catch(() => {})
      )
    if (data.badgeNewArrival)
      tasks.push(
        ProductService.createBadge(productId, {
          label_ar: 'وصل حديثاً',
          label_en: 'New Arrival',
          color: '#10B981',
        }).catch(() => {})
      )
    if (data.badgeRecommended)
      tasks.push(
        ProductService.createBadge(productId, {
          label_ar: 'موصى به',
          label_en: 'Recommended',
          color: '#6366F1',
        }).catch(() => {})
      )
    if (data.badgeCustomTextAr.trim())
      tasks.push(
        ProductService.createBadge(productId, {
          label_ar: data.badgeCustomTextAr.trim(),
          label_en: data.badgeCustomTextEn.trim() || data.badgeCustomTextAr.trim(),
          color: '#1B2A8C',
        }).catch(() => {})
      )

    // Highlights
    if (data.highlight1TextAr.trim())
      tasks.push(
        ProductService.createHighlight(productId, {
          text_ar: mergeIconText(data.highlight1Icon, data.highlight1TextAr),
          text_en: data.highlight1TextEn.trim() || data.highlight1TextAr.trim(),
          sort_order: 1,
        }).catch(() => {})
      )
    if (data.highlight2TextAr.trim())
      tasks.push(
        ProductService.createHighlight(productId, {
          text_ar: mergeIconText(data.highlight2Icon, data.highlight2TextAr),
          text_en: data.highlight2TextEn.trim() || data.highlight2TextAr.trim(),
          sort_order: 2,
        }).catch(() => {})
      )

    // Options (Variants)
    for (const v of variants) {
      if (v.name.trim())
        tasks.push(
          ProductService.createOption(productId, {
            name: v.name,
            price: v.price,
            quantity: v.quantity,
          }).catch(() => {})
        )
    }

    await Promise.all(tasks)
  }

  // ── Submit ────────────────────────────────────────────────────────────────

  const onSubmit = async (data: ProductFormData) => {
    if (!initialData?.id && !primaryImageFile) {
      toast.error('الصورة الرئيسية مطلوبة', 'يرجى رفع صورة للمنتج')
      return
    }
    setIsLoading(true)
    try {
      // ── Build multipart/form-data for the main product ──────────────────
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
      fd.append('has_extra_sim', data.hasExtraSim ? '1' : '0')        // ✅ correct field
      fd.append('requires_shipping', data.requiresShipping ? '1' : '0') // ✅ correct field
      fd.append('active_on_app', '1')
      fd.append('active_on_website', '1')
      if (data.description) fd.append('description', data.description)
      if (data.metaDescription) fd.append('meta_description', data.metaDescription)
      if (data.sku) fd.append('sku', data.sku)
      if (data.barcode) fd.append('barcode', data.barcode)
      if (primaryImageFile) fd.append('primary_image', primaryImageFile)

      let savedProductId: string

      if (initialData?.id) {
        // Update existing product — use POST + _method=PUT for multipart
        fd.append('_method', 'PUT')
        const res = await ProductService.update(initialData.id, fd)
        savedProductId = initialData.id

        // ── Sync sub-entities: clear old, create new ──────────────────────
        // Use the full loaded product if available for deletion
        const productWithSubs = fullProduct ?? (res.data as Product | undefined)
        if (productWithSubs) {
          await clearSubEntities(productWithSubs)
        }
        await saveSubEntities(savedProductId, data)

        toast.success('تم تعديل المنتج بنجاح')
      } else {
        // Create new product
        const res = await ProductService.create(fd)
        savedProductId = String((res.data as any)?.id ?? '')

        // ── Create sub-entities for new product ───────────────────────────
        if (savedProductId) {
          await saveSubEntities(savedProductId, data)
        }

        toast.success('تم إضافة المنتج بنجاح')
      }

      onSave?.()
      onOpenChange(false)
    } catch (err: any) {
      if (err.errors) {
        const firstError = Object.values(err.errors as Record<string, string[]>)[0]?.[0]
        toast.error('فشل حفظ المنتج', firstError || err.message || 'يرجى التحقق من البيانات')
      } else {
        toast.error('فشل حفظ المنتج', err.message || 'يرجى التحقق من البيانات والمحاولة مرة أخرى')
      }
    } finally {
      setIsLoading(false)
    }
  }

  // ─────────────────────────────────────────────────────────────────────────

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
            {initialData?.id ? 'تعديل المنتج' : 'إضافة منتج جديد'}
          </span>
        </div>

        {/* ── Loading overlay for product fetch ── */}
        {isLoadingProduct && (
          <div className="flex items-center justify-center gap-2 py-3 text-[13px]" style={{ color: '#1B2A8C', backgroundColor: '#F0F4FF' }}>
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>جارٍ تحميل تفاصيل المنتج...</span>
          </div>
        )}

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
                      <label style={fieldLabel}>اسم المنتج (بالعربي) <span style={{ color: '#EF4444' }}>*</span></label>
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
                      <label style={fieldLabel}>اسم المنتج (بالإنجليزي) <span style={{ color: '#EF4444' }}>*</span></label>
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

                {/* Detailed Description */}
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
                          style={{ ...fieldInput, height: 'auto', minHeight: '100px' }}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Primary Image Upload */}
                <div>
                  <label style={{ ...fieldLabel, display: 'flex', alignItems: 'center', gap: '4px' }}>
                    الصورة الرئيسية
                    {!initialData?.id && <span style={{ color: '#EF4444', fontSize: '11px' }}>(مطلوبة)</span>}
                  </label>
                  <div
                    className="flex items-center justify-center rounded-xl cursor-pointer hover:bg-slate-50 transition-colors"
                    style={{
                      border: `2px dashed ${primaryImageFile || mediaPreview ? '#1B2A8C' : '#E2E4E9'}`,
                      minHeight: '130px',
                      backgroundColor: '#FAFAFA',
                    }}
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
                          onClick={(e) => {
                            e.stopPropagation()
                            setPrimaryImageFile(null)
                            setMediaPreview(null)
                          }}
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
                      { key: 'badgeBestSeller' as const, label: 'الأكثر مبيعاً', val: badgeBestSeller },
                      { key: 'badgeNewArrival' as const, label: 'وصل حديثاً', val: badgeNewArrival },
                      { key: 'badgeRecommended' as const, label: 'موصى به', val: badgeRecommended },
                    ]).map((badge) => (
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

                  {/* Custom badge (Arabic + English) */}
                  <div className="grid grid-cols-2 gap-2">
                    <FormField
                      control={form.control}
                      name="badgeCustomTextAr"
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <Input placeholder="شارة مخصصة بالعربي" style={fieldInput} {...field} />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="badgeCustomTextEn"
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <Input
                              placeholder="Custom badge in English"
                              style={{ ...fieldInput, direction: 'ltr', textAlign: 'left' }}
                              {...field}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                {/* Highlights */}
                <div>
                  <p style={sectionTitle}>مميزات المنتج (HIGHLIGHTS)</p>
                  <div className="space-y-3">
                    {/* Highlight 1 */}
                    <div>
                      <label style={{ ...fieldLabel, fontSize: '11px' }}>الميزة الأولى</label>
                      <div className="flex gap-2 mb-1.5">
                        <FormField
                          control={form.control}
                          name="highlight1Icon"
                          render={({ field }) => (
                            <FormItem>
                              <FormControl>
                                <Input
                                  placeholder="🏆"
                                  style={{ ...fieldInput, width: '56px', textAlign: 'center', direction: 'ltr' }}
                                  {...field}
                                />
                              </FormControl>
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="highlight1TextAr"
                          render={({ field }) => (
                            <FormItem className="flex-1">
                              <FormControl>
                                <Input placeholder="نص الميزة بالعربي" style={{ ...fieldInput }} {...field} />
                              </FormControl>
                            </FormItem>
                          )}
                        />
                      </div>
                      <FormField
                        control={form.control}
                        name="highlight1TextEn"
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Input
                                placeholder="Highlight text in English"
                                style={{ ...fieldInput, direction: 'ltr', textAlign: 'left' }}
                                {...field}
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                    </div>
                    {/* Highlight 2 */}
                    <div>
                      <label style={{ ...fieldLabel, fontSize: '11px' }}>الميزة الثانية</label>
                      <div className="flex gap-2 mb-1.5">
                        <FormField
                          control={form.control}
                          name="highlight2Icon"
                          render={({ field }) => (
                            <FormItem>
                              <FormControl>
                                <Input
                                  placeholder="🚚"
                                  style={{ ...fieldInput, width: '56px', textAlign: 'center', direction: 'ltr' }}
                                  {...field}
                                />
                              </FormControl>
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="highlight2TextAr"
                          render={({ field }) => (
                            <FormItem className="flex-1">
                              <FormControl>
                                <Input placeholder="نص الميزة بالعربي" style={{ ...fieldInput }} {...field} />
                              </FormControl>
                            </FormItem>
                          )}
                        />
                      </div>
                      <FormField
                        control={form.control}
                        name="highlight2TextEn"
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Input
                                placeholder="Highlight text in English"
                                style={{ ...fieldInput, direction: 'ltr', textAlign: 'left' }}
                                {...field}
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* ══════ Left Column — Pricing, Inventory, Variants ══════ */}
              <div className="px-4 sm:px-6 py-5 space-y-6 md:flex-shrink-0 md:w-[360px]">

                {/* Product Classification */}
                <div>
                  <p style={sectionTitle}>تصنيف المنتج</p>
                  <div className="grid grid-cols-3 gap-2">
                    {/* Product Type */}
                    <FormField
                      control={form.control}
                      name="productType"
                      render={({ field }) => {
                        const typeLabels: Record<string, string> = {
                          mobile: 'هاتف', sim: 'شريحة', other: 'أخرى',
                        }
                        return (
                          <FormItem>
                            <label style={{ ...fieldLabel, fontSize: '11px' }}>
                              نوع المنتج <span style={{ color: '#EF4444' }}>*</span>
                            </label>
                            <Select value={field.value} onValueChange={field.onChange}>
                              <SelectTrigger className="w-full text-right" style={{ ...fieldInput, paddingLeft: '8px', paddingRight: '12px' }} dir="rtl">
                                <SelectValue placeholder="اختر نوع">{typeLabels[field.value] || 'اختر نوع'}</SelectValue>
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

                    {/* Category */}
                    <FormField
                      control={form.control}
                      name="categoryId"
                      render={({ field }) => {
                        const selectedCat = categories.find((c) => String(c.id) === String(field.value))
                        return (
                          <FormItem>
                            <label style={{ ...fieldLabel, fontSize: '11px' }}>
                              الفئة <span style={{ color: '#EF4444' }}>*</span>
                            </label>
                            <Select value={field.value} onValueChange={field.onChange}>
                              <SelectTrigger className="w-full text-right" style={{ ...fieldInput, paddingLeft: '8px', paddingRight: '12px' }} dir="rtl">
                                <SelectValue placeholder="اختر الفئة">{selectedCat ? selectedCat.name : 'اختر الفئة'}</SelectValue>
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

                    {/* Brand */}
                    <FormField
                      control={form.control}
                      name="brandId"
                      render={({ field }) => {
                        const selectedBrd = brands.find((b) => String(b.id) === String(field.value))
                        return (
                          <FormItem>
                            <label style={{ ...fieldLabel, fontSize: '11px' }}>
                              العلامة التجارية <span style={{ color: '#EF4444' }}>*</span>
                            </label>
                            <Select value={field.value} onValueChange={field.onChange}>
                              <SelectTrigger className="w-full text-right" style={{ ...fieldInput, paddingLeft: '8px', paddingRight: '12px' }} dir="rtl">
                                <SelectValue placeholder="اختر العلامة">{selectedBrd ? selectedBrd.name : 'اختر العلامة'}</SelectValue>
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
                    {/* Base Price */}
                    <FormField
                      control={form.control}
                      name="basePrice"
                      render={({ field }) => (
                        <FormItem>
                          <label style={{ ...fieldLabel, textAlign: 'center', fontSize: '11px' }}>الأساسي</label>
                          <div className="relative">
                            <Input
                              type="number" step="0.01" placeholder="0.00"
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
                    {/* Sale Price */}
                    <FormField
                      control={form.control}
                      name="discountPrice"
                      render={({ field }) => (
                        <FormItem>
                          <label style={{ ...fieldLabel, textAlign: 'center', fontSize: '11px' }}>التخفيض</label>
                          <div className="relative">
                            <Input
                              type="number" step="0.01" placeholder="0.00"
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
                    {/* Cost Price */}
                    <FormField
                      control={form.control}
                      name="cost"
                      render={({ field }) => (
                        <FormItem>
                          <label style={{ ...fieldLabel, textAlign: 'center', fontSize: '11px' }}>الكلفة</label>
                          <div className="relative">
                            <Input
                              type="number" step="0.01" placeholder="0.00"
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
                      <FormItem className="mb-4">
                        <label style={{ ...fieldLabel, textAlign: 'center', fontSize: '11px' }}>الكمية</label>
                        <Input
                          type="number" placeholder="0"
                          style={{ ...fieldInput, textAlign: 'center' }}
                          {...field}
                          onChange={(e) => field.onChange(Number(e.target.value))}
                        />
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* ✅ Correct: has_extra_sim toggle */}
                  <div className="flex items-center justify-end gap-2.5 mb-3">
                    <span className="text-[12px]" style={{ color: '#374151' }}>
                      يحتاج شريحة إضافية (SIM)
                    </span>
                    <Switch
                      checked={hasExtraSim}
                      onCheckedChange={(checked) => form.setValue('hasExtraSim', checked)}
                      className="data-[state=checked]:bg-[#1B2A8C]"
                    />
                  </div>

                  {/* ✅ Correct: requires_shipping toggle */}
                  <div className="flex items-center justify-end gap-2.5">
                    <span className="text-[12px]" style={{ color: '#374151' }}>
                      يتطلب شحن للمنتج
                    </span>
                    <Switch
                      checked={requiresShipping}
                      onCheckedChange={(checked) => form.setValue('requiresShipping', checked)}
                      className="data-[state=checked]:bg-[#1B2A8C]"
                    />
                  </div>
                </div>

                {/* Options / Variants */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <button
                      type="button"
                      onClick={addVariant}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium border transition-colors hover:bg-slate-50"
                      style={{ borderColor: '#E2E4E9', color: '#374151' }}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      إضافة خيار
                    </button>
                    <p style={{ ...sectionTitle, marginBottom: 0 }}>الخيارات (OPTIONS)</p>
                  </div>

                  {variants.length > 0 && (
                    <div className="rounded-xl overflow-hidden" style={{ border: '1px solid #E2E4E9' }}>
                      {/* Table Header */}
                      <div
                        className="grid text-[11px] font-semibold px-3 py-2"
                        style={{
                          gridTemplateColumns: '1fr 80px 64px 56px',
                          backgroundColor: '#F9FAFB',
                          borderBottom: '1px solid #E2E4E9',
                          color: '#6A7282',
                          direction: 'rtl',
                        }}
                      >
                        <span className="text-right">الاسم</span>
                        <span className="text-center">السعر (ر.س)</span>
                        <span className="text-center">الكمية</span>
                        <span className="text-center">حذف</span>
                      </div>

                      {/* Table Rows */}
                      {variants.map((v, idx) => (
                        <div
                          key={v.id}
                          className="grid items-center px-3 py-2"
                          style={{
                            gridTemplateColumns: '1fr 80px 64px 56px',
                            borderBottom: idx < variants.length - 1 ? '1px solid #F3F4F6' : 'none',
                            direction: 'rtl',
                          }}
                        >
                          <input
                            className="text-[12px] bg-transparent outline-none text-right w-full pr-1"
                            style={{ color: '#374151' }}
                            value={v.name}
                            onChange={(e) => updateVariant(v.id, 'name', e.target.value)}
                            placeholder="مثال: أسود 256GB"
                          />
                          <input
                            type="number"
                            className="text-[12px] bg-transparent outline-none text-center w-full"
                            style={{ color: '#374151' }}
                            value={v.price}
                            onChange={(e) => updateVariant(v.id, 'price', Number(e.target.value))}
                            placeholder="0.00"
                            min={0}
                            step={0.01}
                          />
                          <input
                            type="number"
                            className="text-[12px] bg-transparent outline-none text-center w-full"
                            style={{ color: '#374151' }}
                            value={v.quantity}
                            onChange={(e) => updateVariant(v.id, 'quantity', Number(e.target.value))}
                            placeholder="0"
                            min={0}
                          />
                          <div className="flex justify-center">
                            <button
                              type="button"
                              onClick={() => removeVariant(v.id)}
                              className="flex items-center justify-center w-7 h-7 rounded-md transition-colors hover:bg-red-50"
                              style={{ color: '#EF4444' }}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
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
                disabled={isLoading || isLoadingProduct}
                className="flex-1 h-[42px] text-[14px] font-semibold"
                style={{ backgroundColor: '#1B2A8C', borderRadius: '10px', color: '#FFFFFF', border: 'none' }}
              >
                {isLoading ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    جارٍ الحفظ...
                  </span>
                ) : (
                  initialData?.id ? 'حفظ التغييرات' : 'إضافة المنتج'
                )}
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
