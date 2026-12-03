'use client'

import { useState } from 'react'
import Link from 'next/link'
import { DashboardShell } from '@/components/layout/dashboard-shell'
import { PageHeader } from '@/components/layout/page-header'
import { DeleteConfirmModal } from '@/components/modals/delete-confirm-modal'
import { FormDialog, ScheduleFields, SwitchField, TextField, scheduleErrors, type FieldErrors } from '@/components/shared/form-dialog'
import { LiveBadge, ResourceState } from '@/components/shared/resource-state'
import { Button, buttonVariants } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { useAdminResource } from '@/hooks/use-admin-resource'
import { useToast } from '@/hooks/use-toast'
import { ApiError } from '@/lib/api-client'
import { fromStoreInput, scheduleStatus, scheduleText, toStoreInput } from '@/lib/schedule'
import { CollectionService, withoutFallback, type Collection } from '@/lib/storefront-service'
import { useAuthStore } from '@/store/auth-store'

function CollectionDialog({ collection, takenSlugs, onClose, onSaved }: {
  collection?: Collection
  takenSlugs: string[]
  onClose: () => void
  onSaved: () => void
}) {
  const [fields, setFields] = useState({
    slug: collection?.slug ?? '',
    titleAr: collection?.titleAr ?? '',
    titleEn: withoutFallback(collection?.titleEn, collection?.titleAr),
    startsAt: toStoreInput(collection?.startsAt),
    endsAt: toStoreInput(collection?.endsAt),
    isActive: collection?.isActive ?? true,
  })
  const set = (changes: Partial<typeof fields>) => setFields((current) => ({ ...current, ...changes }))

  function validate() {
    const errors: FieldErrors = {}
    if (!fields.titleAr.trim()) errors.titleAr = 'العنوان بالعربي مطلوب'
    if (!collection && !/^[a-z][a-z0-9-]*$/.test(fields.slug.trim())) errors.slug = 'حروف إنجليزية صغيرة وأرقام وشرطات، ويبدأ بحرف'
    else if (!collection && takenSlugs.includes(fields.slug.trim())) errors.slug = 'المعرّف مستخدم في مجموعة أخرى'
    return { ...errors, ...scheduleErrors(fields) }
  }

  function save() {
    const payload = {
      titleAr: fields.titleAr.trim(),
      titleEn: fields.titleEn.trim() || null,
      startsAt: fromStoreInput(fields.startsAt),
      endsAt: fromStoreInput(fields.endsAt),
      isActive: fields.isActive,
    }
    return collection
      ? CollectionService.update(collection.id, payload)
      : CollectionService.create({ ...payload, slug: fields.slug.trim() })
  }

  return (
    <FormDialog
      title={collection ? 'تعديل المجموعة' : 'إضافة مجموعة'}
      description="قائمة منتجات تسويقية، مثل أفضل العروض أو التخفيضات السريعة."
      successMessage={collection ? 'تم تحديث المجموعة' : 'تمت إضافة المجموعة'}
      validate={validate}
      save={save}
      onClose={onClose}
      onSaved={onSaved}
    >
      {(errors, saving) => (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField name="titleAr" label="العنوان بالعربي" required maxLength={255} value={fields.titleAr} error={errors.titleAr} disabled={saving}
              onValueChange={(titleAr) => set({ titleAr })} />
            <TextField name="titleEn" label="العنوان بالإنجليزي" dir="ltr" maxLength={255} hint="إذا تُرك فارغاً يظهر العنوان العربي" value={fields.titleEn} error={errors.titleEn} disabled={saving}
              onValueChange={(titleEn) => set({ titleEn })} />
            <ScheduleFields startsAt={fields.startsAt} endsAt={fields.endsAt} errors={errors} disabled={saving} onChange={set} />
          </div>
          <TextField name="slug" label="المعرّف" dir="ltr" required={!collection} maxLength={100} placeholder="summer-offers"
            hint={collection ? 'لا يمكن تغيير المعرّف لأن التطبيق يعتمد عليه' : 'يستخدمه التطبيق للوصول إلى المجموعة، ولا يمكن تغييره لاحقاً'}
            value={fields.slug} error={errors.slug} disabled={saving || !!collection} onValueChange={(slug) => set({ slug })} />
          <SwitchField name="isActive" label="مفعّلة" checked={fields.isActive} disabled={saving} onCheckedChange={(isActive) => set({ isActive })} />
        </>
      )}
    </FormDialog>
  )
}

export default function CollectionsPage() {
  const { toast } = useToast()
  const canEdit = useAuthStore((state) => state.admin?.permissions.includes('catalog.write') ?? false)
  const collections = useAdminResource(CollectionService.list)
  const [editing, setEditing] = useState<Collection | 'new'>()
  const [deleting, setDeleting] = useState<Collection>()
  const [busy, setBusy] = useState(false)

  async function toggle(collection: Collection) {
    setBusy(true)
    try {
      const response = await CollectionService.update(collection.id, { isActive: !collection.isActive })
      if (!response.success) throw new Error(response.message)
      collections.reload()
    } catch {
      toast.error('تعذّر تحديث حالة المجموعة')
    } finally {
      setBusy(false)
    }
  }

  async function confirmDelete() {
    if (!deleting) return
    setBusy(true)
    try {
      await CollectionService.remove(deleting.id)
      toast.success('تم حذف المجموعة')
      setDeleting(undefined)
      collections.reload()
    } catch (error) {
      toast.error('تعذّر حذف المجموعة', error instanceof ApiError && error.status === 422
        ? 'يعرضها أحد أقسام الصفحة الرئيسية. يمكنك إيقافها بدلاً من حذفها.'
        : undefined)
    } finally {
      setBusy(false)
    }
  }

  return (
    <DashboardShell>
      <div className="space-y-5">
        <PageHeader
          title="المجموعات"
          breadcrumb="الرئيسية / المجموعات"
          description="قوائم منتجات تسويقية منفصلة عن الفئات. المجموعة المتوقفة أو خارج فترتها لا تظهر."
          action={canEdit && <Button onClick={() => setEditing('new')}>+ إضافة مجموعة</Button>}
        />
        <ResourceState label="المجموعات" resource={collections}>
          {(items) => items.length === 0 ? (
            <p className="rounded-xl border bg-white p-4 text-sm">لا توجد مجموعات</p>
          ) : (
            <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {items.map((collection) => (
                <li key={collection.id} className="flex gap-3 rounded-[10px] border border-[#E2E4E9] bg-white p-3">
                  <div className="min-w-0 flex-1 space-y-1 text-xs">
                    <p className="truncate text-sm font-medium">{collection.titleAr}</p>
                    <p className="truncate text-muted-foreground"><bdi>{collection.slug}</bdi> · عدد المنتجات: {collection.productsCount ?? 0}</p>
                    <p className="text-muted-foreground">{scheduleText(collection)}</p>
                    <LiveBadge {...scheduleStatus(collection)} />
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    {canEdit && <Switch checked={collection.isActive} disabled={busy} aria-label={`تفعيل ${collection.titleAr}`} onCheckedChange={() => void toggle(collection)} />}
                    <Link href={`/collections/${collection.id}`} className={buttonVariants({ size: 'sm', variant: 'outline' })}>المنتجات</Link>
                    {canEdit && <Button size="sm" variant="outline" onClick={() => setEditing(collection)}>تعديل</Button>}
                    {canEdit && <Button size="sm" variant="outline" className="border-destructive text-destructive" onClick={() => setDeleting(collection)}>حذف</Button>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </ResourceState>
      </div>
      {editing && (
        <CollectionDialog
          key={editing === 'new' ? 'new' : editing.id}
          collection={editing === 'new' ? undefined : editing}
          takenSlugs={(collections.data ?? []).map(({ slug }) => slug)}
          onClose={() => setEditing(undefined)}
          onSaved={() => { setEditing(undefined); collections.reload() }}
        />
      )}
      <DeleteConfirmModal
        open={!!deleting}
        onOpenChange={(open) => { if (!open) setDeleting(undefined) }}
        title="حذف المجموعة"
        itemName={deleting?.titleAr ?? ''}
        isLoading={busy}
        onConfirm={confirmDelete}
      />
    </DashboardShell>
  )
}
