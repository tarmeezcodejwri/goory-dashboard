'use client'

import { useState } from 'react'
import { DashboardShell } from '@/components/layout/dashboard-shell'
import { PageHeader } from '@/components/layout/page-header'
import { DeleteConfirmModal } from '@/components/modals/delete-confirm-modal'
import { FormDialog, ImageField, SwitchField, TextField, Thumbnail, type FieldErrors } from '@/components/shared/form-dialog'
import { LiveBadge, ResourceState } from '@/components/shared/resource-state'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { useAdminResource } from '@/hooks/use-admin-resource'
import { useToast } from '@/hooks/use-toast'
import { ApiError } from '@/lib/api-client'
import { CarrierService, withoutFallback, type Carrier } from '@/lib/storefront-service'
import { useAuthStore } from '@/store/auth-store'

function CarrierDialog({ carrier, nextOrder, onClose, onSaved }: { carrier?: Carrier; nextOrder: number; onClose: () => void; onSaved: () => void }) {
  const [fields, setFields] = useState({
    nameAr: carrier?.nameAr ?? '',
    nameEn: withoutFallback(carrier?.nameEn, carrier?.nameAr),
    taglineAr: carrier?.taglineAr ?? '',
    taglineEn: withoutFallback(carrier?.taglineEn, carrier?.taglineAr),
    displayOrder: String(carrier?.displayOrder ?? nextOrder),
    isActive: carrier?.isActive ?? true,
    logo: undefined as File | undefined,
  })
  const set = (changes: Partial<typeof fields>) => setFields((current) => ({ ...current, ...changes }))

  function validate() {
    const errors: FieldErrors = {}
    if (!fields.nameAr.trim()) errors.nameAr = 'الاسم بالعربي مطلوب'
    if (!/^\d+$/.test(fields.displayOrder)) errors.displayOrder = 'أدخل رقماً صحيحاً، 0 أو أكثر'
    return errors
  }

  function save() {
    const payload = {
      ...fields,
      nameAr: fields.nameAr.trim(),
      nameEn: fields.nameEn.trim(),
      taglineAr: fields.taglineAr.trim(),
      taglineEn: fields.taglineEn.trim(),
      displayOrder: Number(fields.displayOrder),
    }
    return carrier ? CarrierService.update(carrier.id, payload) : CarrierService.create(payload)
  }

  return (
    <FormDialog
      title={carrier ? 'تعديل الشركة' : 'إضافة شركة اتصالات'}
      description="تظهر الشركة في التطبيق مع باقات الشرائح التابعة لها."
      successMessage={carrier ? 'تم تحديث الشركة' : 'تمت إضافة الشركة'}
      validate={validate}
      save={save}
      onClose={onClose}
      onSaved={onSaved}
    >
      {(errors, saving) => (
        <>
          <ImageField name="logo" label="الشعار" currentUrl={carrier?.logoUrl} maxMegabytes={2} error={errors.logo} disabled={saving}
            onPick={(logo) => set({ logo })} />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField name="nameAr" label="الاسم بالعربي" required maxLength={255} value={fields.nameAr} error={errors.nameAr} disabled={saving}
              onValueChange={(nameAr) => set({ nameAr })} />
            <TextField name="nameEn" label="الاسم بالإنجليزي" dir="ltr" maxLength={255} value={fields.nameEn} error={errors.nameEn} disabled={saving}
              onValueChange={(nameEn) => set({ nameEn })} />
            <TextField name="taglineAr" label="العبارة الترويجية بالعربي" maxLength={255} value={fields.taglineAr} error={errors.taglineAr} disabled={saving}
              onValueChange={(taglineAr) => set({ taglineAr })} />
            <TextField name="taglineEn" label="العبارة الترويجية بالإنجليزي" dir="ltr" maxLength={255} value={fields.taglineEn} error={errors.taglineEn} disabled={saving}
              onValueChange={(taglineEn) => set({ taglineEn })} />
            <TextField name="displayOrder" type="number" min={0} label="ترتيب العرض" hint="الأصغر يظهر أولاً" value={fields.displayOrder} error={errors.displayOrder} disabled={saving}
              onValueChange={(displayOrder) => set({ displayOrder })} />
          </div>
          <p className="text-xs text-goory-muted">إذا تُركت الحقول الإنجليزية فارغة يظهر النص العربي.</p>
          <SwitchField name="isActive" label="مفعّلة" checked={fields.isActive} disabled={saving} onCheckedChange={(isActive) => set({ isActive })} />
        </>
      )}
    </FormDialog>
  )
}

export default function CarriersPage() {
  const { toast } = useToast()
  const canEdit = useAuthStore((state) => state.admin?.permissions.includes('catalog.write') ?? false)
  const carriers = useAdminResource(CarrierService.list)
  const [editing, setEditing] = useState<Carrier | 'new'>()
  const [deleting, setDeleting] = useState<Carrier>()
  const [busy, setBusy] = useState(false)

  async function toggle(carrier: Carrier) {
    setBusy(true)
    try {
      const response = await CarrierService.setActive(carrier.id, !carrier.isActive)
      if (!response.success) throw new Error(response.message)
      carriers.reload()
    } catch {
      toast.error('تعذّر تحديث حالة الشركة')
    } finally {
      setBusy(false)
    }
  }

  async function confirmDelete() {
    if (!deleting) return
    setBusy(true)
    try {
      await CarrierService.remove(deleting.id)
      toast.success('تم حذف الشركة')
      setDeleting(undefined)
      carriers.reload()
    } catch (error) {
      toast.error('تعذّر حذف الشركة', error instanceof ApiError && error.status === 422
        ? 'ما زالت مرتبطة بباقات شرائح. انقل الباقات إلى شركة أخرى أو أوقف الشركة بدلاً من حذفها.'
        : undefined)
    } finally {
      setBusy(false)
    }
  }

  return (
    <DashboardShell>
      <div className="space-y-5">
        <PageHeader
          title="شركات الاتصالات"
          breadcrumb="الرئيسية / شركات الاتصالات"
          description="الشركات المفعّلة تظهر في التطبيق. تُضاف باقة كل شريحة من نافذة تعديل المنتج."
          action={canEdit && <Button onClick={() => setEditing('new')}>+ إضافة شركة</Button>}
        />
        <ResourceState label="شركات الاتصالات" resource={carriers}>
          {(items) => items.length === 0 ? (
            <p className="rounded-xl border bg-white p-4 text-sm">لا توجد شركات اتصالات</p>
          ) : (
            <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {items.map((carrier) => (
                <li key={carrier.id} className="flex gap-3 rounded-[10px] border border-[#E2E4E9] bg-white p-3">
                  <Thumbnail src={carrier.logoUrl} />
                  <div className="min-w-0 flex-1 space-y-1 text-xs">
                    <p className="truncate text-sm font-medium">{carrier.nameAr}</p>
                    <p className="truncate text-muted-foreground"><bdi>{carrier.nameEn}</bdi> · الترتيب: {carrier.displayOrder}</p>
                    {carrier.taglineAr && <p className="text-muted-foreground">{carrier.taglineAr}</p>}
                    <LiveBadge live={carrier.isActive} label={carrier.isActive ? 'مفعّلة' : 'غير مفعّلة'} />
                  </div>
                  {canEdit && (
                    <div className="flex flex-col items-end gap-2">
                      <Switch checked={carrier.isActive} disabled={busy} aria-label={`تفعيل ${carrier.nameAr}`} onCheckedChange={() => void toggle(carrier)} />
                      <Button size="sm" variant="outline" onClick={() => setEditing(carrier)}>تعديل</Button>
                      <Button size="sm" variant="outline" className="border-destructive text-destructive" onClick={() => setDeleting(carrier)}>حذف</Button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </ResourceState>
      </div>
      {editing && (
        <CarrierDialog
          key={editing === 'new' ? 'new' : editing.id}
          carrier={editing === 'new' ? undefined : editing}
          nextOrder={Math.max(0, ...(carriers.data ?? []).map(({ displayOrder }) => displayOrder)) + 1}
          onClose={() => setEditing(undefined)}
          onSaved={() => { setEditing(undefined); carriers.reload() }}
        />
      )}
      <DeleteConfirmModal
        open={!!deleting}
        onOpenChange={(open) => { if (!open) setDeleting(undefined) }}
        title="حذف شركة الاتصالات"
        itemName={deleting?.nameAr ?? ''}
        isLoading={busy}
        onConfirm={confirmDelete}
      />
    </DashboardShell>
  )
}
