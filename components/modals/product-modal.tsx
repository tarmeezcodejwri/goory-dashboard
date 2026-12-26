'use client'

import { useState, useEffect, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { X, Plus, Trash2, ImageIcon, Loader2 } from 'lucide-react'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { RichTextEditor } from '@/components/ui/rich-text-editor'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import RyalIcon from '@/components/shared/RyalIcon'
import type { Product } from '@/types'
import { SimPlanFields, simPlanForm, simPlanPayload } from '@/components/modals/sim-plan-fields'
import { categoryRows, productCategories } from '@/lib/category-tree'
import { ProductService, CategoryService, BrandService } from '@/lib/api-services'
import { SimPlanService } from '@/lib/storefront-service'
import { ApiError } from '@/lib/api-client'

// ─── Schema ──────────────────────────────────────────────────────────────────

const optionalPrice = z.string().regex(
  /^(?:\d{1,10}(?:\.\d{1,2})?)?$/,
  'أدخل سعرًا من 0 إلى 9,999,999,999.99 بمنزلتين عشريتين كحد أقصى',
)

const productSchema = z.object({
  nameAr: z.string().min(2, 'اسم المنتج (بالعربي) مطلوب'),
  nameEn: z.string().min(1, 'اسم المنتج بالإنجليزي مطلوب'),
  metaDescription: z.string().optional(),
  description: z.string().optional(),
  productType: z.enum(['sim', 'mobile', 'other']),
  categoryId: z.string(),
  brandId: z.string(),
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
  cashPrice: optionalPrice,
  tabbyPrice: optionalPrice,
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
  cashPrice: string
  tabbyPrice: string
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
    basePrice: p?.basePrice ?? p?.price ?? 0,
    cashPrice: String(p?.cashPrice ?? ''),
    tabbyPrice: String(p?.tabbyPrice ?? ''),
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

const presetBadges = [
  { key: 'badgeBestSeller', labelAr: 'الأكثر مبيعاً', labelEn: 'Best Seller', color: '#F59E0B' },
  { key: 'badgeNewArrival', labelAr: 'وصل حديثاً', labelEn: 'New Arrival', color: '#10B981' },
  { key: 'badgeRecommended', labelAr: 'موصى به', labelEn: 'Recommended', color: '#6366F1' },
] as const

function findCustomBadge(product?: Product) {
  return product?.badges?.findLast((badge) => !presetBadges.some(({ labelEn }) => labelEn === badge.labelEn))
}

/** Populate badge & highlight form fields from a fully-loaded Product */
function applySubEntitiesToDefaults(
  defaults: ProductFormData,
  product: Product
): ProductFormData {
  const d = { ...defaults }

  // Badges
  for (const badge of presetBadges) {
    d[badge.key] = product.badges?.some((current) => current.labelEn === badge.labelEn) ?? false
  }
  const customBadge = findCustomBadge(product)
  if (customBadge) {
    d.badgeCustomTextAr = customBadge.labelAr
    d.badgeCustomTextEn = customBadge.labelEn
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

type CatalogChanges<T> = {
  create: T[]
  update: (Partial<T> & { id: string })[]
  delete: string[]
}

function buildCatalogChanges(data: ProductFormData, variants: Variant[], product?: Product) {
  const previous = product ? applySubEntitiesToDefaults(buildDefaults(product), product) : buildDefaults()
  const badges: CatalogChanges<{ label_ar: string; label_en: string; color?: string }> = { create: [], update: [], delete: [] }
  const highlights: CatalogChanges<{ text_ar: string; text_en: string; sort_order: number }> = { create: [], update: [], delete: [] }
  const options: CatalogChanges<{ name: string; price: number; quantity: number; cash_price: string | null; tabby_price: string | null }> = { create: [], update: [], delete: [] }

  for (const { key, labelAr, labelEn, color } of presetBadges) {
    if (data[key] === previous[key]) continue
    if (data[key]) badges.create.push({ label_ar: labelAr, label_en: labelEn, color })
    else {
      badges.delete.push(...(product?.badges ?? []).filter((badge) => badge.labelEn === labelEn).map(({ id }) => id))
    }
  }

  if (data.badgeCustomTextAr !== previous.badgeCustomTextAr || data.badgeCustomTextEn !== previous.badgeCustomTextEn) {
    const badge = findCustomBadge(product)
    const labelAr = data.badgeCustomTextAr.trim()
    const labelEn = data.badgeCustomTextEn.trim()
    if (!labelAr && labelEn) throw new Error('أدخل النص العربي للشارة المخصصة')
    if (labelAr) {
      const fields = { label_ar: labelAr, label_en: labelEn || labelAr }
      if (badge) badges.update.push({ id: badge.id, ...fields })
      else badges.create.push({ ...fields, color: '#1B2A8C' })
    } else if (badge) badges.delete.push(badge.id)
  }

  for (const slot of [1, 2] as const) {
    const arabic = `highlight${slot}TextAr` as const
    const english = `highlight${slot}TextEn` as const
    const icon = `highlight${slot}Icon` as const
    if (data[arabic] === previous[arabic] && data[english] === previous[english] && data[icon] === previous[icon]) continue
    const existing = product?.highlights?.[slot - 1]
    const textAr = data[arabic].trim()
    const textEn = data[english].trim()
    if (!textAr && textEn) throw new Error('أدخل النص العربي لميزة المنتج')
    if (textAr) {
      const fields = { text_ar: mergeIconText(data[icon], textAr), text_en: textEn || textAr }
      if (existing) highlights.update.push({ id: existing.id, ...fields })
      else highlights.create.push({ ...fields, sort_order: slot })
    } else if (existing) highlights.delete.push(existing.id)
  }

  const previousOptions = new Map(product?.options?.map((option) => [option.id, option]))
  for (const variant of variants) {
    const original = variant.backendId ? previousOptions.get(variant.backendId) : undefined
    if (original) {
      previousOptions.delete(original.id)
      const fields = {
        ...(variant.name !== original.name && { name: variant.name.trim() }),
        ...(variant.price !== original.price && { price: variant.price }),
        ...(variant.cashPrice !== String(original.cashPrice ?? '') && { cash_price: variant.cashPrice || null }),
        ...(variant.tabbyPrice !== String(original.tabbyPrice ?? '') && { tabby_price: variant.tabbyPrice || null }),
        ...(variant.quantity !== original.quantity && { quantity: variant.quantity }),
      }
      if (Object.keys(fields).length > 0) options.update.push({ id: original.id, ...fields })
    } else options.create.push({ name: variant.name.trim(), price: variant.price, cash_price: variant.cashPrice || null, tabby_price: variant.tabbyPrice || null, quantity: variant.quantity })
  }
  // A removed option is retired, so old carts and orders still read it.
  const retired = Array.from(previousOptions.keys())

  return { badges, highlights, options: { ...options, retire: retired } }
}

// ─── Component ───────────────────────────────────────────────────────────────

export function ProductModal({ open, onOpenChange, initialData, onSave, externalCategories }: ProductModalProps) {
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(false)
  const [mediaPreview, setMediaPreview] = useState<string | null>(initialData?.image ?? null)
  const [primaryImageFile, setPrimaryImageFile] = useState<File | null>(null)
  const [variants, setVariants] = useState<Variant[]>([])
  const [simPlan, setSimPlan] = useState(simPlanForm)
  const [extraCategoryIds, setExtraCategoryIds] = useState<string[]>([])
  const [fullProduct, setFullProduct] = useState<Product>()
  const [loadError, setLoadError] = useState<string>()
  const [loadAttempt, setLoadAttempt] = useState(0)
  const submitting = useRef(false)
  const nextVariantId = useRef(0)
  const productId = initialData?.id
  const waitingForProduct = !!productId && fullProduct?.id !== productId

  const [loadedCategories, setLoadedCategories] = useState<Array<{ id: string; name: string }>>([])
  const [brands, setBrands] = useState<Array<{ id: string; name: string }>>([])
  const hasExternalCategories = !!externalCategories?.length
  const categories = hasExternalCategories ? externalCategories : loadedCategories

  const form = useForm<ProductFormData>({
    resolver: zodResolver(productSchema),
    defaultValues: buildDefaults(initialData),
  })
  const { reset } = form

  useEffect(() => {
    if (!open) return
    let active = true
    if (!hasExternalCategories) {
      void CategoryService.getAll().then((res) => {
        if (active && res.success && res.data) setLoadedCategories(productCategories(categoryRows(res.data)))
      }).catch(() => {})
    }
    void BrandService.getAll().then((res) => {
      if (active && res.success && res.data) setBrands(res.data)
    }).catch(() => {})
    return () => { active = false }
  }, [open, hasExternalCategories])

  useEffect(() => {
    if (!open || !productId) return
    const controller = new AbortController()
    const { signal } = controller
    void ProductService.getById(productId, signal).then(({ success, data, message }) => {
      if (signal.aborted) return
      if (!success || data?.id !== productId) throw new Error(message || "استجابة المنتج غير مكتملة")

      reset(applySubEntitiesToDefaults(buildDefaults(data), data))
      setVariants((data.options ?? []).map(({ id, name, price, cashPrice, tabbyPrice, quantity }) => ({
        id, backendId: id, name, price, quantity, cashPrice: String(cashPrice ?? ''), tabbyPrice: String(tabbyPrice ?? ''),
      })))
      setSimPlan(simPlanForm(data.simPlan))
      setExtraCategoryIds((data.categoryIds ?? []).filter((id) => id !== data.categoryId))
      setMediaPreview(data.image || null)
      setFullProduct(data)
    }).catch((error: unknown) => {
      if (!signal.aborted) setLoadError(error instanceof Error ? error.message : "تعذّر تحميل تفاصيل المنتج")
    })
    return () => controller.abort()
  }, [open, productId, loadAttempt, reset])

  useEffect(() => {
    if (mediaPreview?.startsWith("blob:")) return () => URL.revokeObjectURL(mediaPreview)
  }, [mediaPreview])

  // ── Watched form fields ───────────────────────────────────────────────────

  const isSim = form.watch('productType') === 'sim'
  const mainCategoryId = form.watch('categoryId')
  // An API without several categories sends none back, so the picker would not save.
  const supportsExtraCategories = !productId || fullProduct?.categoryIds !== undefined
  const includesTax = form.watch('includesTax')
  const hasExtraSim = form.watch('hasExtraSim')
  const requiresShipping = form.watch('requiresShipping')
  const badgeBestSeller = form.watch('badgeBestSeller')
  const badgeNewArrival = form.watch('badgeNewArrival')
  const badgeRecommended = form.watch('badgeRecommended')

  // ── Variant helpers ───────────────────────────────────────────────────────

  const addVariant = () => {
    const id = 'new-' + ++nextVariantId.current
    setVariants((prev) => [
      ...prev,
      { id, name: '', price: 0, cashPrice: '', tabbyPrice: '', quantity: 0 },
    ])
  }

  const removeVariant = (id: string) =>
    setVariants((prev) => prev.filter((v) => v.id !== id))

  const updateVariant = (id: string, field: keyof Variant, value: string | number) =>
    setVariants((prev) =>
      prev.map((v) => (v.id === id ? { ...v, [field]: value } : v))
    )

  const changeOpen = (next: boolean) => {
    if (!submitting.current) onOpenChange(next)
  }

  const onSubmit = async (data: ProductFormData) => {
    if (submitting.current || waitingForProduct) return
    if (!productId && !primaryImageFile) {
      toast.error("الصورة الرئيسية مطلوبة", "يرجى رفع صورة للمنتج")
      return
    }
    if (variants.some(v => !optionalPrice.safeParse(v.cashPrice).success || !optionalPrice.safeParse(v.tabbyPrice).success)) {
      toast.error('راجع سعر الكاش وسعر تابي للخيارات', 'أدخل سعرًا موجبًا بمنزلتين عشريتين كحد أقصى أو اترك الحقل فارغًا.')
      return
    }
    submitting.current = true
    setIsLoading(true)
    try {
      const savedPlan = fullProduct?.simPlan
      // A product that stops being a SIM loses its plan.
      const planForm = data.productType === 'sim' ? simPlan : simPlanForm()
      const planChanged = JSON.stringify(planForm) !== JSON.stringify(simPlanForm(savedPlan))
      const plan = planChanged ? simPlanPayload(planForm) : null
      const fd = new FormData()
      const defaults = buildDefaults(fullProduct)
      const values = [
        ["name_ar", "nameAr"], ["name_en", "nameEn"], ["product_type", "productType"],
        ["category_id", "categoryId"], ["brand_id", "brandId"], ["base_price", "basePrice"],
        ["cash_price", "cashPrice"], ["tabby_price", "tabbyPrice"],
        ["cost_price", "cost"], ["sale_price", "discountPrice"], ["quantity", "quantity"],
        ["is_vat_included", "includesTax"], ["has_extra_sim", "hasExtraSim"],
        ["requires_shipping", "requiresShipping"], ["description", "description"],
        ["meta_description", "metaDescription"], ["sku", "sku"], ["barcode", "barcode"],
      ] as const
      for (const [field, key] of values) {
        const value = data[key]
        if (fullProduct && value === defaults[key]) continue
        const encoded = typeof value === "boolean" ? String(Number(value)) : String(value ?? "")
        fd.append(field, key === "discountPrice" && value === 0 ? "" : encoded)
      }
      // Sent only when the set changes; an empty value clears it.
      const extras = extraCategoryIds.filter((id) => id !== data.categoryId)
      const savedExtras = (fullProduct?.categoryIds ?? []).filter((id) => id !== fullProduct?.categoryId)
      const extrasChanged = supportsExtraCategories
        && (extras.length !== savedExtras.length || extras.some((id) => !savedExtras.includes(id)))
      if (extrasChanged) {
        if (extras.length === 0) fd.append("category_ids", "")
        else extras.forEach((id) => fd.append("category_ids[]", id))
      }
      if (!productId) {
        fd.append("active_on_app", "1")
        fd.append("active_on_website", "1")
      }
      if (primaryImageFile) fd.append("primary_image", primaryImageFile)

      const catalog = buildCatalogChanges(data, variants, fullProduct)
      fd.append("catalog", JSON.stringify(catalog, (_, value: unknown) =>
        Array.isArray(value) && value.length === 0 ? undefined : value,
      ))
      const product = await ProductService.saveFromEditor(fd, productId)
      if (extrasChanged && product.categoryIds === undefined) {
        toast.error('تم حفظ المنتج دون الفئات الإضافية', 'الخادم الحالي لا يدعم أكثر من فئة للمنتج.')
      }
      try {
        if (plan) await SimPlanService.save(product.id, plan)
        else if (planChanged && savedPlan) await SimPlanService.remove(product.id)
      } catch (error) {
        // The product itself is saved: submitting this form again would create it or its options twice.
        toast.error('تم حفظ المنتج، لكن تعذّر حفظ باقة الشريحة', 'افتح المنتج وأعد حفظ الباقة.' + (error instanceof Error ? ' ' + error.message : ''))
        onSave?.()
        onOpenChange(false)
        return
      }
      toast.success(productId ? "تم تعديل المنتج بنجاح" : "تم إضافة المنتج بنجاح")
      onSave?.()
      onOpenChange(false)
    } catch (error) {
      const fieldError = error instanceof ApiError ? Object.values(error.errors ?? {})[0]?.[0] : undefined
      toast.error("فشل حفظ المنتج", fieldError || (error instanceof Error ? error.message : "يرجى المحاولة مرة أخرى"))
    } finally {
      submitting.current = false
      setIsLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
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
            onClick={() => changeOpen(false)}
            disabled={isLoading}
            className="flex items-center justify-center w-7 h-7 rounded-md hover:bg-slate-100 transition-colors"
          >
            <X className="h-4 w-4" style={{ color: '#9CA3AF' }} />
          </button>
          <span className="text-[17px] font-bold" style={{ color: '#1B2A8C' }}>
            {initialData?.id ? 'تعديل المنتج' : 'إضافة منتج جديد'}
          </span>
        </div>

        {/* ── Loading overlay for product fetch ── */}
        {waitingForProduct && !loadError && (
          <div className="flex items-center justify-center gap-2 py-3 text-[13px]" style={{ color: '#1B2A8C', backgroundColor: '#F0F4FF' }}>
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>جارٍ تحميل تفاصيل المنتج...</span>
          </div>
        )}

        {loadError && (
          <div role="alert" className="space-y-2 border-b px-6 py-3 text-sm">
            <p>تعذّر تحميل تفاصيل المنتج. {loadError}</p>
            <Button type="button" variant="outline" onClick={() => { setLoadError(undefined); setLoadAttempt((attempt) => attempt + 1) }}>
              إعادة المحاولة
            </Button>
          </div>
        )}

        {/* ── Two-Column Body ── */}
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col flex-1 overflow-hidden">
            <div className="flex flex-col md:flex-row overflow-y-auto flex-1" inert={waitingForProduct || isLoading} style={{ direction: 'rtl' }}>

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
                      <RichTextEditor
                        ariaLabel="الوصف التفصيلي"
                        dir="rtl"
                        rows={5}
                        placeholder="أدخل الوصف التفصيلي هنا…"
                        value={field.value ?? ''}
                        onChange={field.onChange}
                      />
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
                  <div className="grid grid-cols-2 gap-2">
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
                          <FormItem className="col-span-2 row-start-2 min-w-0">
                            <label style={{ ...fieldLabel, fontSize: '11px' }}>
                              الفئة (اختياري)
                            </label>
                            <Select value={field.value} onValueChange={field.onChange}>
                              <SelectTrigger className="w-full text-right" style={{ ...fieldInput, paddingLeft: '8px', paddingRight: '12px' }} dir="rtl">
                                <SelectValue title={selectedCat?.name} placeholder="اختر الفئة">{selectedCat ? selectedCat.name : 'اختر الفئة'}</SelectValue>
                              </SelectTrigger>
                              <SelectContent dir="rtl">
                                <SelectItem value="">بدون فئة</SelectItem>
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
                              العلامة التجارية (اختياري)
                            </label>
                            <Select value={field.value} onValueChange={field.onChange}>
                              <SelectTrigger className="w-full text-right" style={{ ...fieldInput, paddingLeft: '8px', paddingRight: '12px' }} dir="rtl">
                                <SelectValue placeholder="اختر العلامة">{selectedBrd ? selectedBrd.name : 'اختر العلامة'}</SelectValue>
                              </SelectTrigger>
                              <SelectContent dir="rtl">
                                <SelectItem value="">بدون علامة تجارية</SelectItem>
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

                  {supportsExtraCategories && categories.length > 1 && (
                    <fieldset className="mt-3 min-w-0">
                      <legend style={{ ...fieldLabel, fontSize: '11px' }}>
                        فئات إضافية{extraCategoryIds.some((id) => id !== mainCategoryId) && ` (${extraCategoryIds.filter((id) => id !== mainCategoryId).length})`}
                      </legend>
                      <div className="max-h-40 overflow-y-auto rounded-lg border px-3 py-1" style={{ borderColor: '#E2E4E9' }}>
                        {categories.filter((c) => String(c.id) !== mainCategoryId).map((c) => (
                          <label key={c.id} className="flex items-center gap-2 py-1.5 text-[13px] cursor-pointer">
                            <input
                              type="checkbox"
                              className="h-4 w-4 flex-shrink-0 accent-[#1B2A8C]"
                              checked={extraCategoryIds.includes(String(c.id))}
                              onChange={(e) => {
                                const id = String(c.id)
                                const { checked } = e.target
                                setExtraCategoryIds((prev) => checked ? [...prev, id] : prev.filter((other) => other !== id))
                              }}
                            />
                            <span className="min-w-0 break-words">{c.name}</span>
                          </label>
                        ))}
                      </div>
                      <p className="mt-1 text-[11px]" style={{ color: '#9CA3AF' }}>
                        يظهر المنتج في هذه الفئات أيضاً، وتبقى «الفئة» أعلاه هي الأساسية.
                      </p>
                    </fieldset>
                  )}
                </div>

                {isSim && (
                  <div>
                    <p style={sectionTitle}>باقة الشريحة</p>
                    <SimPlanFields value={simPlan} onChange={setSimPlan} />
                  </div>
                )}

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
                            <RyalIcon className="absolute left-2.5 top-1/2 h-[11px] w-[9px] -translate-y-1/2 pointer-events-none text-[#9CA3AF]" />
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
                            <RyalIcon className="absolute left-2.5 top-1/2 h-[11px] w-[9px] -translate-y-1/2 pointer-events-none text-[#9CA3AF]" />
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
                            <RyalIcon className="absolute left-2.5 top-1/2 h-[11px] w-[9px] -translate-y-1/2 pointer-events-none text-[#9CA3AF]" />
                          </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2" dir="rtl">
                    {([['cashPrice', 'سعر الكاش'], ['tabbyPrice', 'سعر تابي']] as const).map(([name, label]) => (
                      <FormField
                        key={name}
                        control={form.control}
                        name={name}
                        render={({ field, fieldState }) => (
                          <FormItem className="min-w-0">
                            <FormLabel htmlFor={name} style={{ ...fieldLabel, textAlign: 'center' }}>{label}</FormLabel>
                            <div className="relative">
                              <Input
                                {...field}
                                id={name}
                                aria-invalid={fieldState.invalid}
                                aria-describedby={fieldState.invalid ? `${name}-error` : undefined}
                                inputMode="decimal"
                                placeholder="اختياري"
                                style={{ ...fieldInput, direction: 'ltr', paddingInline: '26px', textAlign: 'center' }}
                                onChange={(event) => field.onChange(event.target.value
                                  .replace(/[٠-٩]/g, digit => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
                                  .replace(/[٫,]/g, '.'))}
                              />
                              <RyalIcon className="absolute left-2.5 top-1/2 h-[11px] w-[9px] -translate-y-1/2 pointer-events-none text-[#9CA3AF]" />
                            </div>
                            <FormMessage id={`${name}-error`} />
                          </FormItem>
                        )}
                      />
                    ))}
                  </div>
                  <p className="mt-2 mb-3 text-right text-[11px] text-gray-500">
                    يُطبّق الأقل من سعر الكاش والعرض الساري. سعر تابي مستقل. الفراغ أو الصفر يعني استخدام الأساسي للكاش والكاش الفعلي لتابي. لكل خيار أسعاره الخاصة. تُطبّق الكوبونات على الطريقتين.
                  </p>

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
                      aria-label="يحتاج شريحة إضافية"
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
                          gridTemplateColumns: 'minmax(0,1fr) minmax(54px,24%) 44px 32px',
                          backgroundColor: '#F9FAFB',
                          borderBottom: '1px solid #E2E4E9',
                          color: '#6A7282',
                          direction: 'rtl',
                        }}
                      >
                        <span className="text-right">الاسم</span>
                        <span className="inline-flex items-center justify-center gap-1 text-center">
                          السعر
                          <RyalIcon className="h-3 w-[10px]" />
                        </span>
                        <span className="text-center">الكمية</span>
                        <span className="text-center">حذف</span>
                      </div>

                      {/* Table Rows */}
                      {variants.map((v, idx) => (
                        <div
                          key={v.id}
                          className="grid items-center px-3 py-2"
                          style={{
                            gridTemplateColumns: 'minmax(0,1fr) minmax(54px,24%) 44px 32px',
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
                          <div className="col-span-full mt-2 grid grid-cols-2 gap-2">
                            {([['cashPrice', 'سعر الكاش للخيار'], ['tabbyPrice', 'سعر تابي للخيار']] as const).map(([key, label]) => (
                              <label key={key} className="min-w-0 text-[11px] text-slate-600">
                                {label}
                                <Input dir="ltr" inputMode="decimal" placeholder="اختياري" className="mt-1 h-8 text-center"
                                  value={v[key]} aria-invalid={!optionalPrice.safeParse(v[key]).success}
                                  onChange={event => updateVariant(v.id, key, event.target.value
                                    .replace(/[٠-٩]/g, digit => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit))).replace(/[٫,]/g, '.'))} />
                              </label>
                            ))}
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
                disabled={isLoading || waitingForProduct}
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
                onClick={() => changeOpen(false)}
                disabled={isLoading}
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
