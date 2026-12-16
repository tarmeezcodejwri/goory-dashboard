'use client'

import { useState, useRef, useEffect } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { X, Monitor, Smartphone, ImageIcon, Upload, Trash2 } from 'lucide-react'
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Form, FormField, FormItem, FormControl, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { BannerTargetField } from '@/components/modals/banner-target-field'
import { useToast } from '@/hooks/use-toast'
import type { Banner } from '@/types'
import { BannerService } from '@/lib/api-services'
import { BANNER_PLACEMENTS } from '@/lib/constants'

const LINK_TYPES = {
  none: 'بدون رابط',
  product: 'منتج',
  category: 'فئة',
  collection: 'مجموعة',
  url: 'رابط مخصص',
}

// ─── Validation Schema ───────────────────────────────────────────────────────
const bannerSchema = z.object({
  placement:  z.string(),
  link_type:  z.enum(['none', 'product', 'category', 'collection', 'url']),
  link_id:    z.string(),
  link:       z.string().max(500, 'الرابط طويل جداً'),
  sort_order: z.number().int().min(0, 'الترتيب يجب أن يكون 0 أو أكثر'),
  is_active:  z.boolean(),
  start_date: z.string().optional().or(z.literal('')),
  end_date:   z.string().optional().or(z.literal('')),
}).refine(({ link_type, link }) => link_type !== 'url' || link.trim(), {
  path: ['link'], message: 'أدخل الرابط',
}).refine(({ link_type, link_id }) => link_type === 'none' || link_type === 'url' || link_id, {
  path: ['link_id'], message: 'اختر ما يفتحه البانر',
})

type BannerFormData = z.infer<typeof bannerSchema>

// Accepted image MIME types (matching backend: jpeg,png,jpg,webp)
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp']
const ACCEPTED_EXTS  = '.jpg,.jpeg,.png,.webp'
const MAX_SIZE_MB    = 5

interface BannerModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialData?: Partial<Banner>
  onSave?: () => void
}

export function BannerModal(props: BannerModalProps) {
  if (!props.open) return null
  return <BannerModalContent key={props.initialData?.id ?? 'new'} {...props} />
}

function BannerModalContent({ open, onOpenChange, initialData, onSave }: BannerModalProps) {
  const { toast }     = useToast()
  const isEdit        = Boolean(initialData?.id)
  const inputRef      = useRef<HTMLInputElement>(null)

  const [imageFile,    setImageFile]    = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string>(initialData?.image ?? '')
  const [imageError,   setImageError]   = useState<string>('')
  const [isLoading,    setIsLoading]    = useState(false)

  const form = useForm<BannerFormData>({
    resolver: zodResolver(bannerSchema),
    defaultValues: {
      placement:  initialData?.placement  ?? 'home_slider',
      link_type:  initialData?.linkType   ?? 'none',
      link_id:    initialData?.linkId     ?? '',
      link:       initialData?.link       ?? '',
      sort_order: initialData?.order      ?? 0,
      is_active:  initialData?.status     === 'active' ? true : (initialData?.id ? false : true),
      start_date: '',
      end_date:   '',
    },
  })

  const placement = useWatch({ control: form.control, name: 'placement' })
  const slider = placement === 'home_slider'
  const [mobile, setMobile] = useState(false)
  const [dimensions, setDimensions] = useState<{ width: number; height: number } | null>(null)
  useEffect(() => () => {
    if (imagePreview.startsWith('blob:')) URL.revokeObjectURL(imagePreview)
  }, [imagePreview])

  const linkType = useWatch({ control: form.control, name: 'link_type' })


  // ── Image Selection ───────────────────────────────────────────────────────
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    e.target.value = ''

    setImageError('')

    if (!ACCEPTED_TYPES.includes(file.type)) {
      setImageError('نوع الملف غير مدعوم. الأنواع المقبولة: JPG، PNG، WEBP')
      return
    }
    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      setImageError(`حجم الصورة يجب أن لا يتجاوز ${MAX_SIZE_MB} ميجابايت`)
      return
    }

    setDimensions(null)
    setImageFile(file)
    setImagePreview(URL.createObjectURL(file))
  }

  const clearImage = () => {
    setDimensions(null)
    setImageFile(null)
    setImagePreview(isEdit ? (initialData?.image ?? '') : '')
    setImageError('')
  }

  // ── Submit ────────────────────────────────────────────────────────────────
  const onSubmit = async (data: BannerFormData) => {
    // Require image on create; optional on edit
    if (!isEdit && !imageFile) {
      setImageError('صورة البانر مطلوبة')
      return
    }

    setIsLoading(true)
    try {
      const fd = new FormData()

      if (imageFile) {
        fd.append('image', imageFile)
      }
      // The target is sent whole, so changing its type clears the previous one.
      const opensItem = data.link_type !== 'none' && data.link_type !== 'url'
      fd.append('placement', data.placement)
      fd.append('link_type', data.link_type === 'none' ? '' : data.link_type)
      fd.append('link_id',   opensItem ? data.link_id : '')
      fd.append('link',      data.link_type === 'url' ? data.link.trim() : '')
      fd.append('sort_order', String(data.sort_order))
      fd.append('is_active',  data.is_active ? '1' : '0')
      if (data.start_date) fd.append('start_date', data.start_date)
      if (data.end_date)   fd.append('end_date',   data.end_date)

      if (isEdit && initialData?.id) {
        // Laravel doesn't accept PUT/PATCH with multipart → use POST + _method
        fd.append('_method', 'PUT')
        await BannerService.updateFormData(initialData.id, fd)
        toast.success('تم تعديل البانر بنجاح')
      } else {
        await BannerService.createFormData(fd)
        toast.success('تم إضافة البانر بنجاح')
      }

      onSave?.()
      onOpenChange(false)
    } catch (err) {
      toast.error((err instanceof Error && err.message) || 'حدث خطأ أثناء حفظ البانر')
    } finally {
      setIsLoading(false)
    }
  }

  // ── UI ────────────────────────────────────────────────────────────────────
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="p-0 overflow-hidden gap-0 flex flex-col"
        style={{
          maxHeight: '92dvh',
          maxWidth: '520px',
          width: '95vw',
          borderRadius: '16px',
          boxShadow: '0px 8px 40px rgba(0,0,0,0.12)',
        }}
        dir="rtl"
      >
        {/* ── Header ── */}
        <div
          className="flex items-center justify-between px-5 py-4 border-b flex-shrink-0"
          style={{ borderColor: '#E2E4E9' }}
        >
          <button
            type="button"
            aria-label="إغلاق"
            onClick={() => onOpenChange(false)}
            className="flex items-center justify-center w-7 h-7 rounded-md hover:bg-slate-100 transition-colors"
          >
            <X className="h-4 w-4" style={{ color: '#9CA3AF' }} />
          </button>
          <DialogTitle className="text-[16px] font-bold" style={{ color: '#1B2A8C' }}>
            {isEdit ? 'تعديل البانر' : 'إضافة بانر جديد'}
          </DialogTitle>
        </div>

        {/* ── Body ── */}
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="flex min-h-0 flex-col flex-1 overflow-hidden"
          >
            <div className="px-5 py-5 space-y-4 overflow-y-auto flex-1">

              {/* ── Image Upload ── */}
              <div className="space-y-1.5">
                <div className="text-[12px] font-medium text-right" style={{ color: '#6A7282' }}>
                  صورة البانر {!isEdit && <span style={{ color: '#962616' }}>*</span>}
                </div>

                <DialogDescription className="text-xs leading-5 text-slate-600">
                  {slider ? <>المقاس المقترح <bdi dir="ltr">1920 × 1136</bdi> بكسل. تظهر الصورة كاملة وقد تبقى هوامش إذا اختلفت النسبة.</>
                    : 'بانر فاصل بين الأقسام. يُعرض بأبعاد الصورة الأصلية دون قصّ.'}
                </DialogDescription>

                {/* Hidden file input */}
                <input
                  ref={inputRef}
                  type="file"
                  accept={ACCEPTED_EXTS}
                  className="hidden"
                  onChange={handleFileChange}
                />

                {imagePreview ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div role="group" aria-label="معاينة البانر" className="flex rounded-lg bg-slate-100 p-1">
                        {[false, true].map((phone) => (
                          <button type="button" key={String(phone)} aria-pressed={mobile === phone}
                            onClick={() => setMobile(phone)}
                            className="flex min-h-8 items-center gap-1 rounded-md px-2 text-xs text-slate-600 aria-pressed:bg-white aria-pressed:text-[#1b2a8c] aria-pressed:shadow-sm">
                            {phone ? <Smartphone size={14} /> : <Monitor size={14} />}
                            {phone ? 'جوال' : 'كمبيوتر'}
                          </button>
                        ))}
                      </div>
                      {dimensions && <bdi className="text-xs tabular-nums text-slate-600" dir="ltr">{dimensions.width} × {dimensions.height}</bdi>}
                    </div>
                    <div className={`mx-auto overflow-hidden rounded-lg bg-[#f5f6fa] ring-1 ring-slate-200 ${mobile ? 'w-[210px] max-w-full' : 'w-full'} ${slider ? 'aspect-[120/71]' : ''}`}>
                      {/* The preview also displays local blob URLs before upload. */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img key={imagePreview} src={imagePreview} alt="معاينة البانر"
                        className={slider ? 'h-full w-full object-contain' : 'h-auto w-full'}
                        onLoad={({ currentTarget }) => setDimensions({ width: currentTarget.naturalWidth, height: currentTarget.naturalHeight })}
                        onError={() => setImageError('تعذّرت معاينة الصورة. اختر صورة سليمة.')} />
                    </div>
                    <div className="flex justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => inputRef.current?.click()}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-medium text-white transition-colors"
                        style={{ backgroundColor: '#1B2A8C' }}
                      >
                        <Upload className="h-3.5 w-3.5" />
                        تغيير
                      </button>
                      <button
                        type="button"
                        onClick={clearImage}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-medium text-white transition-colors"
                        style={{ backgroundColor: '#962616' }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        حذف
                      </button>
                    </div>
                  </div>
                ) : (
                  /* ── Drop Zone ── */
                  <button
                    type="button"
                    onClick={() => inputRef.current?.click()}
                    className="w-full rounded-lg flex flex-col items-center justify-center gap-2 transition-colors hover:bg-slate-50 focus:outline-none"
                    style={{
                      height: '110px',
                      border: imageError ? '1.5px dashed #962616' : '1.5px dashed #D1D5DB',
                      backgroundColor: imageError ? '#FFF5F5' : '#FAFAFA',
                    }}
                  >
                    <div
                      className="flex items-center justify-center w-9 h-9 rounded-full"
                      style={{ backgroundColor: '#EEF1F8' }}
                    >
                      <ImageIcon className="h-4 w-4" style={{ color: '#1B2A8C' }} />
                    </div>
                    <div className="text-center">
                      <p className="text-[12px] font-medium" style={{ color: '#374151' }}>
                        اضغط لرفع صورة
                      </p>
                      <p className="text-[11px] mt-0.5" style={{ color: '#9CA3AF' }}>
                        JPG، PNG، WEBP — حجم أقصى 5 ميجابايت
                      </p>
                    </div>
                  </button>
                )}

                {imageError && (
                  <p className="text-[11px] text-right" style={{ color: '#962616' }}>
                    {imageError}
                  </p>
                )}
              </div>

              {/* ── Placement + link type (row) ── */}
              <div className="flex items-start gap-3">
                {([
                  { name: 'placement', label: 'مكان الظهور', items: BANNER_PLACEMENTS },
                  { name: 'link_type', label: 'عند الضغط يفتح', items: LINK_TYPES },
                ] as const).map(({ name, label, items }) => (
                  <FormField
                    key={name}
                    control={form.control}
                    name={name}
                    render={({ field }) => (
                      <FormItem className="min-w-0 flex-1">
                        <div id={`banner-${name}-label`} className="text-[12px] font-medium text-right mb-1.5" style={{ color: '#6A7282' }}>
                          {label}
                        </div>
                        <Select
                          items={items}
                          value={field.value}
                          onValueChange={(value) => {
                            if (!value) return
                            field.onChange(value)
                            if (name === 'link_type') form.setValue('link_id', '')
                          }}
                        >
                          <SelectTrigger aria-labelledby={`banner-${name}-label`} className="w-full min-w-0 border-[#E2E4E9] text-[13px] data-[size=default]:h-10">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent dir="rtl">
                            {Object.entries(items).map(([value, text]) => <SelectItem key={value} value={value}>{text}</SelectItem>)}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                ))}
              </div>

              {/* ── Link target ── */}
              {linkType !== 'none' && linkType !== 'url' && (
                <FormField
                  control={form.control}
                  name="link_id"
                  render={({ field }) => (
                    <FormItem>
                      <BannerTargetField key={linkType} type={linkType} value={field.value} onChange={field.onChange} />
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              {/* ── Link ── */}
              {linkType === 'url' && <FormField
                control={form.control}
                name="link"
                render={({ field }) => (
                  <FormItem>
                    <div className="text-[12px] font-medium text-right mb-1.5" style={{ color: '#6A7282' }}>
                      الرابط المستهدف
                    </div>
                    <FormControl>
                      <Input
                        placeholder="/category/phones"
                        {...field}
                        dir="ltr"
                        className="h-10 text-[13px] text-left"
                        style={{ border: '1px solid #E2E4E9', borderRadius: '8px' }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />}

              {/* ── Sort Order + Is Active (row) ── */}
              <div className="flex items-start gap-3">
                {/* Sort Order */}
                <FormField
                  control={form.control}
                  name="sort_order"
                  render={({ field }) => (
                    <FormItem className="flex-1">
                      <div className="text-[12px] font-medium text-right mb-1.5" style={{ color: '#6A7282' }}>
                        الترتيب
                      </div>
                      <FormControl>
                        <Input
                          type="number"
                          min={0}
                          placeholder="0"
                          {...field}
                          onChange={e => field.onChange(e.target.valueAsNumber)}
                          className="h-10 text-[13px]"
                          style={{ border: '1px solid #E2E4E9', borderRadius: '8px' }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Is Active */}
                <FormField
                  control={form.control}
                  name="is_active"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <div className="text-[12px] font-medium text-right mb-1.5" style={{ color: '#6A7282' }}>
                        الحالة
                      </div>
                      <div className="flex items-center gap-2 h-10">
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          className="data-[state=checked]:bg-[#1B2A8C]"
                        />
                        <span className="text-[12px]" style={{ color: field.value ? '#1B2A8C' : '#9CA3AF' }}>
                          {field.value ? 'مفعّل' : 'معطّل'}
                        </span>
                      </div>
                    </FormItem>
                  )}
                />
              </div>

              {/* ── Date Range (row) ── */}
              <div className="flex items-start gap-3">
                <FormField
                  control={form.control}
                  name="start_date"
                  render={({ field }) => (
                    <FormItem className="flex-1">
                      <div className="text-[12px] font-medium text-right mb-1.5" style={{ color: '#6A7282' }}>
                        تاريخ البدء <span style={{ color: '#9CA3AF' }}>(اختياري)</span>
                      </div>
                      <FormControl>
                        <Input
                          type="date"
                          {...field}
                          className="h-10 text-[13px]"
                          style={{ border: '1px solid #E2E4E9', borderRadius: '8px' }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="end_date"
                  render={({ field }) => (
                    <FormItem className="flex-1">
                      <div className="text-[12px] font-medium text-right mb-1.5" style={{ color: '#6A7282' }}>
                        تاريخ الانتهاء <span style={{ color: '#9CA3AF' }}>(اختياري)</span>
                      </div>
                      <FormControl>
                        <Input
                          type="date"
                          {...field}
                          className="h-10 text-[13px]"
                          style={{ border: '1px solid #E2E4E9', borderRadius: '8px' }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

            </div>

            {/* ── Footer ── */}
            <div
              className="flex items-center gap-2.5 px-5 py-4 border-t flex-shrink-0"
              style={{ borderColor: '#E2E4E9', backgroundColor: '#F9FAFB' }}
            >
              <Button
                type="submit"
                disabled={isLoading || Boolean(imageFile && !dimensions)}
                className="flex-1 h-[38px] text-[13px] font-medium"
                style={{ backgroundColor: '#1B2A8C', borderRadius: '8px', color: '#FFFFFF', border: 'none' }}
              >
                {isLoading ? 'جارٍ الحفظ...' : isEdit ? 'حفظ التعديلات' : 'إضافة البانر'}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isLoading}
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
