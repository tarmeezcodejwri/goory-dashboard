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
    types: method.productTypes?.length ? method.productTypes : ['mobile', 'sim', 'other'],
    installments: String(method.installmentCount ?? ''),
    icon: undefined as File | undefined,
  })
  const set = (changes: Partial<typeof fields>) => setFields((current) => ({ ...current, ...changes }))

  return (
    <FormDialog
      title="تعديل طريقة الدفع"
      description="الاسم والأيقونة كما يراهما العميل عند إتمام الطلب."
      successMessage="تم تحديث طريقة الدفع"
      validate={(): Record<string, string> => {
        if (!fields.name.trim()) return { name: 'الاسم بالعربي مطلوب' }
        if (!fields.types.length) return { productTypes: 'اختر نوعًا واحدًا على الأقل أو أوقف طريقة الدفع.' }
        if (fields.installments && !/^(?:[2-9]|[12]\d|3[0-6])$/.test(fields.installments)) return { installmentCount: 'أدخل عددًا صحيحًا بين 2 و36.' }
        return {}
      }}
      save={() => PaymentMethodService.update(method.id, {
        name: fields.name.trim(), nameEn: fields.nameEn.trim(), icon: fields.icon, isActive: fields.isActive,
        productTypes: JSON.stringify(fields.types.length === 3 ? [] : fields.types),
        installmentCount: method.code === 'tabby' ? fields.installments : undefined,
      })}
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
          <fieldset disabled={saving} className="space-y-2 text-sm">
            <legend className="font-medium">أنواع المنتجات المسموح بها</legend>
            <div className="flex flex-wrap gap-4">
              {Object.entries({ mobile: 'جوالات', sim: 'شرائح', other: 'أخرى' }).map(([type, name]) => (
                <label key={type} className="flex items-center gap-2">
                  <input type="checkbox" checked={fields.types.includes(type)} onChange={e =>
                    set({ types: e.target.checked ? [...fields.types, type] : fields.types.filter(t => t !== type) })} />
                  {name}
                </label>
              ))}
            </div>
            <p className="text-xs text-slate-500">يشترط أن تكون كل منتجات السلة ضمن الأنواع المحددة.</p>
            {errors.productTypes && <p role="alert" className="text-red-700">{errors.productTypes}</p>}
          </fieldset>
          {method.code === 'tabby' && (
            <TextField name="installmentCount" label="عدد دفعات تابي المعتمد للعرض" dir="ltr" maxLength={2}
              hint="للتقدير فقط. اتركه فارغًا إذا كانت الخطة تختلف حسب العميل أو المبلغ."
              value={fields.installments} error={errors.installmentCount} disabled={saving}
              onValueChange={value => set({ installments: value.replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))) })} />
          )}
          {['apple_pay', 'samsung_pay'].includes(method.code) && (
            <p className="text-xs leading-6 text-amber-800">تأكد من تفعيل المحفظة للدفع عبر الويب لدى EdfaPay قبل إتاحتها. ظهورها في صفحة البوابة يعتمد على حساب التاجر والجهاز.</p>
          )}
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
                    {['apple_pay', 'samsung_pay'].includes(method.code) && (
                      <p className="mb-1 text-amber-800">تتطلب تفعيل الدفع عبر الويب لدى EdfaPay</p>
                    )}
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
