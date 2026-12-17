'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Copy, ImageIcon, Loader2, Upload } from 'lucide-react'
import { DashboardShell } from '@/components/layout/dashboard-shell'
import { PageHeader } from '@/components/layout/page-header'
import { DeleteConfirmModal } from '@/components/modals/delete-confirm-modal'
import { Button } from '@/components/ui/button'
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { useToast } from '@/hooks/use-toast'
import { ApiError } from '@/lib/api-client'
import { PopupService, type Popup, type PopupCoupon, type PopupFrequency, type PopupWrite } from '@/lib/content-service'
import { useAuthStore } from '@/store/auth-store'
import { cn } from '@/lib/utils'

const FREQUENCY_LABELS: Record<PopupFrequency, string> = {
  once_per_session: 'مرة لكل جلسة تصفح',
  once_per_visit: 'مرة لكل زيارة',
  always: 'في كل زيارة للصفحة',
}

const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp']
const MAX_BYTES = 5 * 1024 * 1024

function dateOnly(value: string | null) {
  return value ? value.slice(0, 10) : ''
}

/** Whether the storefront shows the popup today (active and inside its date window). */
function isLive(popup: Popup) {
  const today = new Date().toISOString().slice(0, 10)
  return popup.isActive && (!popup.startDate || dateOnly(popup.startDate) <= today) && (!popup.endDate || dateOnly(popup.endDate) >= today)
}

function couponIssue(coupon: PopupCoupon, fields: PopupWrite, now: number) {
  if (!coupon.isActive) return 'معطّل'
  if (coupon.usageLimit !== null && coupon.usageCount >= coupon.usageLimit) return 'نفد عدد الاستخدامات'
  const from = fields.startDate ? Math.max(now, Date.parse(fields.startDate)) : now
  if (coupon.expireAt && Date.parse(coupon.expireAt) < from) return 'منتهي قبل العرض'
  if (fields.endDate && coupon.startDate && dateOnly(coupon.startDate) > fields.endDate) return 'يبدأ بعد العرض'
  return ''
}

function PopupDialog({ popup, onClose, onSaved }: { popup?: Popup; onClose: () => void; onSaved: () => void }) {
  const { toast } = useToast()
  const [fields, setFields] = useState<PopupWrite>({
    discountCodeId: popup?.discountCodeId ?? null,
    image: null,
    title: popup?.title ?? '',
    buttonText: popup?.buttonText ?? '',
    link: popup?.link ?? '',
    displayFrequency: popup?.displayFrequency ?? 'once_per_session',
    startDate: dateOnly(popup?.startDate ?? null),
    endDate: dateOnly(popup?.endDate ?? null),
    isActive: popup?.isActive ?? true,
  })
  const [preview, setPreview] = useState(popup?.imageUrl ?? '')
  const previewUrl = useRef<string | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const set = <K extends keyof PopupWrite>(key: K, value: PopupWrite[K]) => setFields((current) => ({ ...current, [key]: value }))

  useEffect(() => () => {
    if (previewUrl.current) URL.revokeObjectURL(previewUrl.current)
  }, [])

  const [catalog, setCatalog] = useState<{ coupons: PopupCoupon[]; now: number } | 'failed'>()
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    PopupService.coupons(controller.signal).then(coupons => {
      if (!controller.signal.aborted) setCatalog({ coupons, now: Date.now() })
    }).catch(() => {
      if (!controller.signal.aborted) setCatalog('failed')
    })
    return () => controller.abort()
  }, [attempt])

  const options = catalog && catalog !== 'failed'
    ? catalog.coupons.map(coupon => ({ ...coupon, issue: couponIssue(coupon, fields, catalog.now) }))
    : []
  const selected = options.find(coupon => coupon.id === fields.discountCodeId)
  const linked = fields.discountCodeId != null
  const code = selected && !selected.issue ? selected.code : null
  const scheduled = selected?.startDate && catalog && catalog !== 'failed' && Date.parse(selected.startDate) > catalog.now

  function pickImage(file?: File) {
    if (!file || saving) return
    if (!ACCEPTED.includes(file.type)) return setErrors((e) => ({ ...e, image: 'الصيغ المسموحة: JPG, PNG, WEBP' }))
    if (file.size > MAX_BYTES) return setErrors((e) => ({ ...e, image: 'الحد الأقصى 5 ميجابايت' }))
    setErrors((e) => ({ ...e, image: '' }))
    set('image', file)
    if (previewUrl.current) URL.revokeObjectURL(previewUrl.current)
    previewUrl.current = URL.createObjectURL(file)
    setPreview(previewUrl.current)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const local: Record<string, string> = {}
    if (!popup && !fields.image) local.image = 'صورة النافذة مطلوبة'
    if (fields.startDate && fields.endDate && fields.endDate < fields.startDate) local.endDate = 'تاريخ الانتهاء بعد تاريخ البدء'
    if (selected?.issue) local.discountCodeId = 'الكوبون غير متاح. اختر كوبونًا آخر أو أزل الربط.'
    setErrors(local)
    const firstInvalid = Object.keys(local)[0]
    if (firstInvalid) {
      event.currentTarget.querySelector<HTMLInputElement>(`#popup-${firstInvalid}`)?.focus()
      return
    }

    setSaving(true)
    try {
      const response = popup ? await PopupService.update(popup.id, fields) : await PopupService.create(fields)
      if (!response.success) throw new Error(response.message)
      toast.success(popup ? 'تم تحديث النافذة' : 'تمت إضافة النافذة')
      onSaved()
    } catch (failure) {
      if (failure instanceof ApiError && failure.errors) {
        setErrors(Object.fromEntries(Object.entries(failure.errors).map(([key, messages]) => [key, messages[0]])))
      }
      toast.error('تعذّر حفظ النافذة', failure instanceof Error ? failure.message : undefined)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !saving) onClose() }}>
      <DialogContent dir="rtl" closeDisabled={saving} className="max-h-[calc(100dvh-24px)] w-[calc(100vw-24px)] max-w-[560px] lg:max-w-[920px]">
        <DialogHeader>
          <DialogTitle className="text-lg leading-snug font-semibold text-goory-blue">{popup ? 'تعديل النافذة المنبثقة' : 'إضافة نافذة منبثقة'}</DialogTitle>
          <DialogDescription>اختر صورة النافذة واضبط متى يراها زوّار المتجر.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
          <DialogBody className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
            <div className="min-w-0 space-y-4">
            <div className="min-w-0 space-y-2">
              <span id="popup-image-label" className="block text-[13px] leading-5 font-medium text-goory-ink">
                الصورة{!popup && <span aria-hidden="true" className="ms-1 text-destructive">*</span>}
              </span>
              <input
                id="popup-image"
                type="file"
                accept=".jpg,.jpeg,.png,.webp"
                className="peer sr-only"
                disabled={saving}
                required={!popup && !fields.image}
                aria-labelledby="popup-image-label"
                aria-describedby={errors.image ? 'popup-image-hint popup-image-error' : 'popup-image-hint'}
                aria-invalid={errors.image ? true : undefined}
                onChange={(event) => {
                  pickImage(event.currentTarget.files?.[0])
                  event.currentTarget.value = ''
                }}
              />
              <label
                htmlFor="popup-image"
                className={cn(
                  'flex min-h-28 cursor-pointer flex-col items-center justify-center gap-2.5 rounded-xl border border-dashed border-goory-border bg-goory-canvas p-3 text-center text-sm leading-5 text-goory-blue transition-colors',
                  'hover:border-goory-blue/50 hover:bg-goory-blue-soft peer-focus-visible:ring-2 peer-focus-visible:ring-goory-blue/70 peer-disabled:cursor-not-allowed peer-disabled:opacity-60',
                  errors.image && 'border-destructive',
                )}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault()
                  pickImage(event.dataTransfer.files[0])
                }}
              >
                {preview ? (
                  <img src={preview} alt="معاينة صورة النافذة" className="max-h-32 w-full rounded-lg object-contain" />
                ) : (
                  <span className="grid size-9 place-items-center rounded-lg bg-white">
                    <ImageIcon className="size-4" aria-hidden="true" />
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5 font-medium">
                  {preview && <Upload className="size-4" aria-hidden="true" />}
                  {preview ? 'تغيير الصورة' : 'اختر صورة أو اسحبها هنا'}
                </span>
                <span id="popup-image-hint" className="text-xs text-goory-muted">JPG أو PNG أو WebP حتى 5 ميجابايت</span>
              </label>
              {fields.image && <p className="truncate text-xs text-goory-muted" title={fields.image.name}><bdi>{fields.image.name}</bdi></p>}
              {errors.image && <p id="popup-image-error" className="text-xs text-destructive">{errors.image}</p>}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {([
                { key: 'title', label: 'العنوان' },
                { key: 'buttonText', label: 'نص الزر' },
                { key: 'link', label: 'الرابط عند الضغط' },
              ] as const).map(({ key, label }) => (
                <div key={key} className="min-w-0 space-y-1.5">
                  <Label htmlFor={`popup-${key}`} className="text-[13px] leading-5 text-goory-ink">{label}</Label>
                  <Input
                    id={`popup-${key}`}
                    dir={key === 'link' ? 'ltr' : undefined}
                    value={fields[key]}
                    disabled={saving}
                    className="h-11 border-goory-border bg-white"
                    aria-invalid={errors[key] ? true : undefined}
                    aria-describedby={errors[key] ? `popup-${key}-error` : undefined}
                    onChange={(event) => set(key, event.target.value)}
                  />
                  {errors[key] && <p id={`popup-${key}-error`} className="text-xs text-destructive">{errors[key]}</p>}
                </div>
              ))}
              <div className="min-w-0 space-y-1.5">
                <Label id="popup-frequency-label" htmlFor="popup-frequency" className="text-[13px] leading-5 text-goory-ink">مرات الظهور</Label>
                <Select items={FREQUENCY_LABELS} value={fields.displayFrequency} disabled={saving} onValueChange={(value) => { if (value) set('displayFrequency', value as PopupFrequency) }}>
                  <SelectTrigger
                    id="popup-frequency"
                    aria-labelledby="popup-frequency-label"
                    aria-invalid={errors.displayFrequency ? true : undefined}
                    aria-describedby={errors.displayFrequency ? 'popup-frequency-error' : undefined}
                    className="w-full min-w-0 border-goory-border bg-white data-[size=default]:h-11"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent dir="rtl">
                    {(Object.keys(FREQUENCY_LABELS) as PopupFrequency[]).map((value) => (
                      <SelectItem key={value} value={value}>{FREQUENCY_LABELS[value]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.displayFrequency && <p id="popup-frequency-error" className="text-xs text-destructive">{errors.displayFrequency}</p>}
              </div>
              {([['startDate', 'تاريخ البدء'], ['endDate', 'تاريخ الانتهاء']] as const).map(([key, label]) => (
                <div key={key} className="min-w-0 space-y-1.5">
                  <Label htmlFor={`popup-${key}`} className="text-[13px] leading-5 text-goory-ink">{label}</Label>
                  <Input
                    id={`popup-${key}`}
                    type="date"
                    dir="ltr"
                    min={key === 'endDate' && fields.startDate ? fields.startDate : undefined}
                    value={fields[key]}
                    disabled={saving}
                    className="h-11 border-goory-border bg-white"
                    aria-invalid={errors[key] ? true : undefined}
                    aria-describedby={errors[key] ? `popup-${key}-error` : undefined}
                    onChange={(event) => set(key, event.target.value)}
                  />
                  {errors[key] && <p id={`popup-${key}-error`} className="text-xs text-destructive">{errors[key]}</p>}
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between gap-3 rounded-xl border border-goory-border bg-goory-canvas px-3.5 py-3">
              <Label htmlFor="popup-active" className="block leading-5 text-goory-ink">مفعّلة في المتجر</Label>
              <Switch id="popup-active" className="shrink-0" checked={fields.isActive} disabled={saving} onCheckedChange={(value) => set('isActive', value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="popup-discountCodeId">كوبون الخصم (اختياري)</Label>
              <select
                id="popup-discountCodeId"
                value={fields.discountCodeId ?? ''}
                disabled={saving || !catalog}
                aria-invalid={!!errors.discountCodeId}
                className="h-11 w-full min-w-0 rounded-lg border border-goory-border bg-white px-3 text-sm"
                onChange={event => {
                  set('discountCodeId', event.target.value ? Number(event.target.value) : null)
                  setErrors(current => ({ ...current, discountCodeId: '' }))
                }}
              >
                <option value="">{catalog ? 'بدون كوبون' : 'جارٍ تحميل الكوبونات…'}</option>
                {linked && !selected && <option value={fields.discountCodeId ?? ''}>{popup?.discountCode?.code ?? 'الكوبون المرتبط'}</option>}
                {options.map(coupon => (
                  <option key={coupon.id} value={coupon.id} disabled={!!coupon.issue}>
                    {coupon.code}{coupon.issue ? ' — ' + coupon.issue : ''}
                  </option>
                ))}
              </select>
              {catalog === 'failed' && <p role="alert" className="text-xs text-destructive">تعذّر تحميل الكوبونات. <button type="button" className="underline" onClick={() => setAttempt(value => value + 1)}>إعادة المحاولة</button></p>}
              {linked && <button type="button" disabled={saving} className="text-xs font-medium text-goory-blue underline underline-offset-4"
                onClick={() => { set('discountCodeId', null); setErrors(current => ({ ...current, discountCodeId: '' })) }}>إزالة الربط</button>}
              {(errors.discountCodeId || selected?.issue) && <p role="alert" className="text-xs text-destructive">{errors.discountCodeId || selected?.issue}</p>}
            </div>
            </div>
            <aside aria-label="معاينة النافذة" className="min-w-0 space-y-3 self-start rounded-xl bg-goory-canvas p-3 lg:sticky lg:top-0">
              <p className="text-sm font-semibold text-goory-blue">معاينة النافذة</p>
              <div className="overflow-hidden rounded-2xl border border-goory-border bg-white text-center">
                {preview
                  ? <img src={preview} alt={fields.title || 'عرض من الجوري'} className="aspect-[4/3] w-full bg-[#ebfbfc] object-contain" />
                  : <div className="grid aspect-[4/3] place-items-center text-xs text-goory-muted">اختر صورة للمعاينة</div>}
                {code && <div className="space-y-2 p-4 font-bold text-[#007b8e]">
                  <bdi className="block rounded-xl border-2 border-dashed border-[#00b4c5]/50 bg-[#f0feff] p-2 text-lg tracking-widest break-all">{code}</bdi>
                  <span className="flex items-center justify-center gap-2"><Copy className="size-4" aria-hidden />نسخ الكود</span>
                </div>}
                {fields.link.trim() && fields.buttonText.trim() && <p className="border-t p-3 font-bold break-all text-goory-blue">{fields.buttonText}</p>}
              </div>
              {code && <p className="text-xs leading-5 text-goory-muted">{scheduled ? 'الكوبون مجدول. ' : ''}يظهر زر النسخ خلال صلاحية الكوبون وحتى نفاد الاستخدامات.</p>}
            </aside>
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="outline" className="h-11 border-goory-border bg-white px-5 text-goory-blue" disabled={saving} onClick={onClose}>إلغاء</Button>
            <Button type="submit" className="h-11 bg-goory-blue px-5 text-white hover:bg-goory-blue/90" disabled={saving}>{saving ? 'جارٍ الحفظ...' : 'حفظ النافذة'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default function PopupsSettingsPage() {
  const { toast } = useToast()
  const authenticated = useAuthStore((state) => state.isAuthenticated)
  const [revision, setRevision] = useState(0)
  const [result, setResult] = useState<{ revision: number; popups?: Popup[]; error?: string }>()
  const [editing, setEditing] = useState<Popup | 'new'>()
  const [deleting, setDeleting] = useState<Popup>()
  const [busy, setBusy] = useState(false)
  const current = result?.revision === revision ? result : undefined
  const reload = () => setRevision((value) => value + 1)

  useEffect(() => {
    if (!authenticated) return
    const controller = new AbortController()
    PopupService.list(controller.signal).then((response) => {
      if (controller.signal.aborted) return
      if (!response.success) throw new Error(response.message)
      setResult({ revision, popups: response.data ?? [] })
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setResult({ revision, error: (error instanceof Error && error.message) || 'أعد المحاولة.' })
    })
    return () => controller.abort()
  }, [authenticated, revision])

  async function toggle(popup: Popup) {
    setBusy(true)
    try {
      const response = await PopupService.setActive(popup.id, !popup.isActive)
      if (!response.success || response.data?.isActive !== !popup.isActive) throw new Error(response.message)
      reload()
    } catch {
      toast.error('تعذّر تحديث حالة النافذة')
    } finally {
      setBusy(false)
    }
  }

  async function confirmDelete() {
    if (!deleting) return
    setBusy(true)
    try {
      const response = await PopupService.remove(deleting.id)
      if (!response.success) throw new Error(response.message)
      toast.success('تم حذف النافذة')
      setDeleting(undefined)
      reload()
    } catch {
      toast.error('تعذّر حذف النافذة')
    } finally {
      setBusy(false)
    }
  }

  return (
    <DashboardShell>
      <div className="space-y-5">
        <PageHeader
          title="النوافذ المنبثقة"
          description="العروض التي تظهر للزوار عند فتح المتجر. النافذة المعطّلة أو خارج فترة العرض لا تظهر."
          action={<Button onClick={() => setEditing('new')}>+ إضافة نافذة</Button>}
        />
        {!current ? (
          <div role="status" aria-label="جارٍ تحميل النوافذ" className="flex h-40 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-[#1B2A8C]" />
          </div>
        ) : current.error ? (
          <div role="alert" className="space-y-2 rounded-xl border bg-white p-4">
            <p>تعذّر تحميل النوافذ. {current.error}</p>
            <Button variant="outline" onClick={reload}>إعادة المحاولة</Button>
          </div>
        ) : !current.popups?.length ? (
          <p className="rounded-xl border bg-white p-4 text-sm">لا توجد نوافذ منبثقة</p>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">
            {current.popups.map((popup) => (
              <li key={popup.id} className="flex gap-3 rounded-[10px] border border-[#E2E4E9] bg-white p-3">
                {popup.imageUrl
                  ? <img src={popup.imageUrl} alt="" className="h-20 w-20 shrink-0 rounded-lg border object-cover" />
                  : <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg bg-[#F4F5F7]"><ImageIcon className="h-6 w-6" /></div>}
                <div className="min-w-0 flex-1 space-y-1 text-xs">
                  <p className="truncate text-sm font-medium">{popup.title || 'بدون عنوان'}</p>
                  <p className="text-muted-foreground">{FREQUENCY_LABELS[popup.displayFrequency]}</p>
                  <p className="text-muted-foreground">
                    {popup.startDate || popup.endDate ? <>من {dateOnly(popup.startDate) || '—'} إلى {dateOnly(popup.endDate) || '—'}</> : 'بدون فترة محددة'}
                  </p>
                  {popup.discountCode && <p className="truncate">كوبون <bdi>{popup.discountCode.code}</bdi></p>}
                  <span className={`inline-block rounded-full px-2 py-0.5 ${isLive(popup) ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-700'}`}>
                    {isLive(popup) ? 'تظهر في المتجر الآن' : 'لا تظهر في المتجر'}
                  </span>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <Switch checked={popup.isActive} disabled={busy} aria-label={`تفعيل ${popup.title || 'النافذة'}`} onCheckedChange={() => void toggle(popup)} />
                  <Button size="sm" variant="outline" onClick={() => setEditing(popup)}>تعديل</Button>
                  <Button size="sm" variant="outline" className="border-destructive text-destructive" onClick={() => setDeleting(popup)}>حذف</Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {editing && (
        <PopupDialog
          key={editing === 'new' ? 'new' : editing.id}
          popup={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(undefined)}
          onSaved={() => { setEditing(undefined); reload() }}
        />
      )}
      <DeleteConfirmModal
        open={!!deleting}
        onOpenChange={(open) => { if (!open) setDeleting(undefined) }}
        title="حذف النافذة"
        itemName={deleting?.title || 'النافذة المنبثقة'}
        isLoading={busy}
        onConfirm={confirmDelete}
      />
    </DashboardShell>
  )
}
