'use client'

import { useState } from 'react'
import { DashboardShell } from '@/components/layout/dashboard-shell'
import { PageHeader } from '@/components/layout/page-header'
import { FormDialog, ImageField, SwitchField, TextField, Thumbnail } from '@/components/shared/form-dialog'
import { LiveBadge, ResourceState } from '@/components/shared/resource-state'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { useAdminResource } from '@/hooks/use-admin-resource'
import { useToast } from '@/hooks/use-toast'
import { PaymentMethodService, withoutFallback, type PaymentMethodSetting } from '@/lib/storefront-service'

function PaymentMethodDialog({ method, onClose, onSaved }: { method: PaymentMethodSetting; onClose: () => void; onSaved: () => void }) {
  const [fields, setFields] = useState({
    name: method.name,
    nameEn: withoutFallback(method.nameEn, method.name),
    isActive: method.isActive,
    icon: undefined as File | undefined,
  })
  const set = (changes: Partial<typeof fields>) => setFields((current) => ({ ...current, ...changes }))

  return (
    <FormDialog
      title="تعديل طريقة الدفع"
      description="الاسم والأيقونة كما يراهما العميل عند إتمام الطلب."
      successMessage="تم تحديث طريقة الدفع"
      validate={(): Record<string, string> => fields.name.trim() ? {} : { name: 'الاسم بالعربي مطلوب' }}
      save={() => PaymentMethodService.update(method.id, { ...fields, name: fields.name.trim(), nameEn: fields.nameEn.trim() })}
      onClose={onClose}
      onSaved={onSaved}
    >
      {(errors, saving) => (
        <>
          <ImageField name="icon" label="الأيقونة" currentUrl={method.iconUrl} maxMegabytes={1} error={errors.icon} disabled={saving}
            onPick={(icon) => set({ icon })} />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField name="name" label="الاسم بالعربي" required maxLength={255} value={fields.name} error={errors.name} disabled={saving}
              onValueChange={(name) => set({ name })} />
            <TextField name="nameEn" label="الاسم بالإنجليزي" dir="ltr" maxLength={255} hint="إذا تُرك فارغاً يظهر الاسم العربي" value={fields.nameEn} error={errors.nameEn} disabled={saving}
              onValueChange={(nameEn) => set({ nameEn })} />
          </div>
          <SwitchField name="isActive" label="متاحة للعملاء" checked={fields.isActive} disabled={saving} onCheckedChange={(isActive) => set({ isActive })} />
        </>
      )}
    </FormDialog>
  )
}

export default function PaymentMethodsPage() {
  const { toast } = useToast()
  const methods = useAdminResource(PaymentMethodService.list)
  const [editing, setEditing] = useState<PaymentMethodSetting>()
  const [busy, setBusy] = useState(false)

  async function toggle(method: PaymentMethodSetting) {
    setBusy(true)
    try {
      const response = await PaymentMethodService.setActive(method.id, !method.isActive)
      if (!response.success) throw new Error(response.message)
      toast.success(method.isActive ? `تم إيقاف ${method.name}` : `تم تفعيل ${method.name}`)
      methods.reload()
    } catch {
      toast.error('تعذّر تحديث حالة طريقة الدفع')
    } finally {
      setBusy(false)
    }
  }

  return (
    <DashboardShell>
      <div className="space-y-5">
        <PageHeader
          title="طرق الدفع"
          breadcrumb="الرئيسية / طرق الدفع"
          description="الطريقة المتوقفة لا تظهر للعميل في الموقع ولا في التطبيق."
        />
        <ResourceState label="طرق الدفع" resource={methods}>
          {(items) => items.length === 0 ? (
            <p className="rounded-xl border bg-white p-4 text-sm">لا توجد طرق دفع</p>
          ) : (
            <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {items.map((method) => (
                <li key={method.id} className="flex items-center gap-3 rounded-[10px] border border-[#E2E4E9] bg-white p-3">
                  <Thumbnail src={method.iconUrl} />
                  <div className="min-w-0 flex-1 space-y-1 text-xs">
                    <p className="truncate text-sm font-medium">{method.name}</p>
                    <p className="truncate text-muted-foreground"><bdi>{method.nameEn}</bdi> · <bdi>{method.code}</bdi></p>
                    <LiveBadge live={method.isActive} label={method.isActive ? 'مفعّلة' : 'غير مفعّلة'} />
                  </div>
                  <Switch checked={method.isActive} disabled={busy} aria-label={`تفعيل ${method.name}`} onCheckedChange={() => void toggle(method)} />
                  <Button size="sm" variant="outline" onClick={() => setEditing(method)}>تعديل</Button>
                </li>
              ))}
            </ul>
          )}
        </ResourceState>
      </div>
      {editing && (
        <PaymentMethodDialog
          key={editing.id}
          method={editing}
          onClose={() => setEditing(undefined)}
          onSaved={() => { setEditing(undefined); methods.reload() }}
        />
      )}
    </DashboardShell>
  )
}
