'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { Loader2, MapPin } from 'lucide-react'
import { DashboardShell } from '@/components/layout/dashboard-shell'
import { PageHeader } from '@/components/layout/page-header'
import { DeleteConfirmModal } from '@/components/modals/delete-confirm-modal'
import { Button } from '@/components/ui/button'
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { useToast } from '@/hooks/use-toast'
import { ApiError } from '@/lib/api-client'
import { BranchService, type Branch, type BranchWrite } from '@/lib/content-service'
import { useAuthStore } from '@/store/auth-store'

type FormFields = Record<'nameAr' | 'nameEn' | 'addressAr' | 'addressEn' | 'phone' | 'workingHoursAr' | 'workingHoursEn' | 'latitude' | 'longitude' | 'sortOrder', string> & { isOpen: boolean }

type BranchField = {
  name: Exclude<keyof FormFields, 'isOpen'>
  label: string
  dir?: 'ltr'
  required?: boolean
  inputMode?: 'decimal' | 'numeric' | 'tel'
}

const FIELD_GROUPS: { label: string; fields: BranchField[] }[] = [
  {
    label: 'بيانات الفرع',
    fields: [
      { name: 'nameAr', label: 'اسم الفرع بالعربية', required: true },
      { name: 'nameEn', label: 'اسم الفرع بالإنجليزية', dir: 'ltr' },
      { name: 'addressAr', label: 'العنوان بالعربية', required: true },
      { name: 'addressEn', label: 'العنوان بالإنجليزية', dir: 'ltr' },
      { name: 'phone', label: 'رقم الهاتف', dir: 'ltr', inputMode: 'tel' },
      { name: 'sortOrder', label: 'ترتيب الظهور', dir: 'ltr', inputMode: 'numeric' },
    ],
  },
  {
    label: 'ساعات العمل',
    fields: [
      { name: 'workingHoursAr', label: 'ساعات العمل بالعربية' },
      { name: 'workingHoursEn', label: 'ساعات العمل بالإنجليزية', dir: 'ltr' },
    ],
  },
  {
    label: 'الموقع على الخريطة',
    fields: [
      { name: 'latitude', label: 'خط العرض', dir: 'ltr', inputMode: 'decimal' },
      { name: 'longitude', label: 'خط الطول', dir: 'ltr', inputMode: 'decimal' },
    ],
  },
]

function toForm(branch?: Branch): FormFields {
  return {
    nameAr: branch?.nameAr ?? '', nameEn: branch?.nameEn ?? '',
    addressAr: branch?.addressAr ?? '', addressEn: branch?.addressEn ?? '',
    phone: branch?.phone ?? '',
    workingHoursAr: branch?.workingHoursAr ?? '', workingHoursEn: branch?.workingHoursEn ?? '',
    latitude: branch?.latitude?.toString() ?? '', longitude: branch?.longitude?.toString() ?? '',
    sortOrder: branch?.sortOrder?.toString() ?? '0',
    isOpen: branch?.isOpen ?? true,
  }
}

function toPayload(fields: FormFields): BranchWrite {
  const optional = (value: string) => value.trim() || null
  const number = (value: string) => (value.trim() === '' ? null : Number(value))
  return {
    nameAr: fields.nameAr.trim(), nameEn: optional(fields.nameEn),
    addressAr: fields.addressAr.trim(), addressEn: optional(fields.addressEn),
    phone: optional(fields.phone),
    workingHoursAr: optional(fields.workingHoursAr), workingHoursEn: optional(fields.workingHoursEn),
    latitude: number(fields.latitude), longitude: number(fields.longitude),
    sortOrder: Number(fields.sortOrder || 0),
    isOpen: fields.isOpen,
  }
}

function BranchDialog({ branch, onClose, onSaved }: { branch?: Branch; onClose: () => void; onSaved: () => void }) {
  const { toast } = useToast()
  const [fields, setFields] = useState(() => toForm(branch))
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const local: Record<string, string> = {}
    if (!fields.nameAr.trim()) local.nameAr = 'اسم الفرع مطلوب'
    if (!fields.addressAr.trim()) local.addressAr = 'العنوان مطلوب'
    const sortOrder = Number(fields.sortOrder)
    if (!Number.isInteger(sortOrder) || sortOrder < 0) local.sortOrder = 'أدخل رقمًا صحيحًا يبدأ من 0'
    for (const [key, min, max] of [['latitude', -90, 90], ['longitude', -180, 180]] as const) {
      const raw = fields[key].trim()
      if (raw && (!Number.isFinite(Number(raw)) || Number(raw) < min || Number(raw) > max)) local[key] = `قيمة بين ${min} و ${max}`
    }
    setErrors(local)
    const firstInvalid = Object.keys(local)[0]
    if (firstInvalid) {
      event.currentTarget.querySelector<HTMLInputElement>(`#branch-${firstInvalid}`)?.focus()
      return
    }

    setSaving(true)
    try {
      const response = branch ? await BranchService.update(branch.id, toPayload(fields)) : await BranchService.create(toPayload(fields))
      if (!response.success) throw new Error(response.message)
      toast.success(branch ? 'تم تحديث الفرع' : 'تمت إضافة الفرع')
      onSaved()
    } catch (failure) {
      if (failure instanceof ApiError && failure.errors) {
        setErrors(Object.fromEntries(Object.entries(failure.errors).map(([key, messages]) => [key, messages[0]])))
      }
      toast.error('تعذّر حفظ الفرع', failure instanceof Error ? failure.message : undefined)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !saving) onClose() }}>
      <DialogContent dir="rtl" closeDisabled={saving} className="max-h-[calc(100dvh-24px)] w-[calc(100vw-24px)] max-w-[640px]">
        <DialogHeader>
          <DialogTitle className="text-lg leading-snug font-semibold text-goory-blue">{branch ? 'تعديل الفرع' : 'إضافة فرع'}</DialogTitle>
          <DialogDescription>تظهر هذه البيانات للعملاء في خريطة المتجر وخيارات الاستلام.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
          <DialogBody className="space-y-4 sm:py-4">
            {FIELD_GROUPS.map((group) => (
              <fieldset key={group.label} className="min-w-0">
                <legend className="mb-2 w-full border-b border-goory-border pb-2 text-sm font-semibold text-goory-ink">{group.label}</legend>
                <div className="grid gap-x-4 gap-y-3 sm:grid-cols-2">
                  {group.fields.map(({ name, label, dir, required, inputMode }) => (
                    <div key={name} className="min-w-0 space-y-1.5">
                      <Label htmlFor={`branch-${name}`} className="block text-[13px] leading-5 text-goory-ink">
                        {label}{required && <span aria-hidden="true" className="ms-1 text-destructive">*</span>}
                      </Label>
                      <Input
                        id={`branch-${name}`}
                        dir={dir}
                        inputMode={inputMode}
                        value={fields[name]}
                        required={required}
                        disabled={saving}
                        className="h-11 border-goory-border bg-white sm:h-10"
                        aria-invalid={errors[name] ? true : undefined}
                        aria-describedby={errors[name] ? `branch-${name}-error` : undefined}
                        onChange={(event) => setFields((current) => ({ ...current, [name]: event.target.value }))}
                      />
                      {errors[name] && <p id={`branch-${name}-error`} className="text-xs text-destructive">{errors[name]}</p>}
                    </div>
                  ))}
                </div>
              </fieldset>
            ))}
            <div className="flex items-center justify-between gap-3 rounded-xl border border-goory-border bg-goory-canvas px-3.5 py-3">
              <div className="min-w-0 space-y-1">
                <Label htmlFor="branch-open" className="block leading-5 text-goory-ink">مفتوح ويقبل الاستلام من الفرع</Label>
                <p id="branch-open-hint" className="text-xs leading-relaxed text-goory-muted">عند الإغلاق يظهر الفرع في الخريطة بعلامة «مغلق حاليًا» ويختفي من خيارات الاستلام.</p>
              </div>
              <Switch id="branch-open" aria-describedby="branch-open-hint" className="shrink-0" checked={fields.isOpen} disabled={saving} onCheckedChange={(isOpen) => setFields((current) => ({ ...current, isOpen }))} />
            </div>
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="outline" className="h-11 border-goory-border bg-white px-5 text-goory-blue" disabled={saving} onClick={onClose}>إلغاء</Button>
            <Button type="submit" className="h-11 bg-goory-blue px-5 text-white hover:bg-goory-blue/90" disabled={saving}>{saving ? 'جارٍ الحفظ...' : 'حفظ الفرع'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default function BranchesSettingsPage() {
  const { toast } = useToast()
  const authenticated = useAuthStore((state) => state.isAuthenticated)
  const [revision, setRevision] = useState(0)
  const [result, setResult] = useState<{ revision: number; branches?: Branch[]; error?: string }>()
  const [editing, setEditing] = useState<Branch | 'new'>()
  const [deleting, setDeleting] = useState<Branch>()
  const [busy, setBusy] = useState(false)
  const current = result?.revision === revision ? result : undefined
  const reload = () => setRevision((value) => value + 1)

  useEffect(() => {
    if (!authenticated) return
    const controller = new AbortController()
    BranchService.list(controller.signal).then((response) => {
      if (controller.signal.aborted) return
      if (!response.success) throw new Error(response.message)
      setResult({ revision, branches: response.data ?? [] })
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setResult({ revision, error: (error instanceof Error && error.message) || 'أعد المحاولة.' })
    })
    return () => controller.abort()
  }, [authenticated, revision])

  async function toggleOpen(branch: Branch) {
    setBusy(true)
    try {
      const response = await BranchService.update(branch.id, { isOpen: !branch.isOpen })
      if (!response.success || response.data?.isOpen !== !branch.isOpen) throw new Error(response.message)
      reload()
    } catch {
      toast.error('تعذّر تحديث حالة الفرع')
    } finally {
      setBusy(false)
    }
  }

  async function confirmDelete() {
    if (!deleting) return
    setBusy(true)
    try {
      const response = await BranchService.remove(deleting.id)
      if (!response.success) throw new Error(response.message)
      toast.success('تم حذف الفرع')
      setDeleting(undefined)
      reload()
    } catch {
      toast.error('تعذّر حذف الفرع')
    } finally {
      setBusy(false)
    }
  }

  return (
    <DashboardShell>
      <div className="space-y-5">
        <PageHeader
          title="الفروع"
          description="الفروع الظاهرة في خريطة المتجر وخيارات الاستلام من الفرع"
          action={<Button onClick={() => setEditing('new')}>+ إضافة فرع</Button>}
        />
        {!current ? (
          <div role="status" aria-label="جارٍ تحميل الفروع" className="flex h-40 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-[#1B2A8C]" />
          </div>
        ) : current.error ? (
          <div role="alert" className="space-y-2 rounded-xl border bg-white p-4">
            <p>تعذّر تحميل الفروع. {current.error}</p>
            <Button variant="outline" onClick={reload}>إعادة المحاولة</Button>
          </div>
        ) : !current.branches?.length ? (
          <p className="rounded-xl border bg-white p-4 text-sm">لا توجد فروع. قسم «زورو فروعنا» مخفي في المتجر حتى تضيف فرعًا.</p>
        ) : (
          <ul className="space-y-3">
            {current.branches.map((branch) => (
              <li key={branch.id} className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[#E2E4E9] bg-white p-3">
                <div className="flex items-start gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F4F5F7]"><MapPin className="h-4 w-4" /></div>
                  <div className="space-y-0.5 text-xs">
                    <p className="text-sm font-medium">{branch.nameAr}</p>
                    <p className="text-muted-foreground">{branch.addressAr}</p>
                    <p className="text-muted-foreground">
                      {branch.latitude !== null && branch.longitude !== null
                        ? <bdi dir="ltr">{branch.latitude}, {branch.longitude}</bdi>
                        : 'بدون إحداثيات — تُعرض الخريطة حسب العنوان'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Switch checked={branch.isOpen} disabled={busy} aria-label={`${branch.nameAr} مفتوح`} onCheckedChange={() => void toggleOpen(branch)} />
                  <span className="text-xs text-muted-foreground">{branch.isOpen ? 'مفتوح' : 'مغلق'}</span>
                  <Button size="sm" variant="outline" onClick={() => setEditing(branch)}>تعديل</Button>
                  <Button size="sm" variant="outline" className="border-destructive text-destructive" onClick={() => setDeleting(branch)}>حذف</Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {editing && (
        <BranchDialog
          key={editing === 'new' ? 'new' : editing.id}
          branch={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(undefined)}
          onSaved={() => { setEditing(undefined); reload() }}
        />
      )}
      <DeleteConfirmModal
        open={!!deleting}
        onOpenChange={(open) => { if (!open) setDeleting(undefined) }}
        title="حذف الفرع"
        itemName={deleting?.nameAr ?? ''}
        isLoading={busy}
        onConfirm={confirmDelete}
      />
    </DashboardShell>
  )
}
