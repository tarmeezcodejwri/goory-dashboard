'use client'

import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { useAdminResource } from '@/hooks/use-admin-resource'
import { CarrierService } from '@/lib/storefront-service'
import type { SimPlan } from '@/types'

const PLAN_TYPES: Record<SimPlan['planType'], string> = {
  data: 'بيانات فقط',
  data_voice: 'بيانات ومكالمات',
}

const ALLOWANCES = [
  { amount: 'dataGb', unlimited: 'unlimitedData', label: 'البيانات (جيجابايت)', step: 'any' },
  { amount: 'socialDataGb', unlimited: 'unlimitedSocial', label: 'بيانات التواصل الاجتماعي (جيجابايت)', step: 'any' },
  { amount: 'minutes', unlimited: 'unlimitedMinutes', label: 'دقائق المكالمات', step: 1 },
] as const

/** The plan as typed; `enabled` is off for a SIM product without a plan. */
export interface SimPlanForm {
  enabled: boolean
  carrierId: string
  planType: SimPlan['planType']
  isPrepaid: boolean
  validityDays: string
  dataGb: string
  socialDataGb: string
  minutes: string
  unlimitedData: boolean
  unlimitedSocial: boolean
  unlimitedMinutes: boolean
}

export function simPlanForm(plan?: SimPlan): SimPlanForm {
  return {
    enabled: !!plan,
    carrierId: String(plan?.carrierId ?? ''),
    planType: plan?.planType ?? 'data',
    isPrepaid: plan?.isPrepaid ?? true,
    validityDays: String(plan?.validityDays ?? ''),
    dataGb: String(plan?.dataGb ?? ''),
    socialDataGb: String(plan?.socialDataGb ?? ''),
    minutes: String(plan?.minutes ?? ''),
    unlimitedData: plan?.unlimitedData ?? false,
    unlimitedSocial: plan?.unlimitedSocial ?? false,
    unlimitedMinutes: plan?.unlimitedMinutes ?? false,
  }
}

function amount(text: string, label: string, { min = 0, max = Infinity, integer = false } = {}): number | null {
  if (!text.trim()) return null
  const value = Number(text)
  if (!(value >= min && value <= max) || (integer && !Number.isInteger(value))) throw new Error(`راجع قيمة ${label}`)
  return value
}

/** The plan to send, or null without one. Throws a message for the user when a value is wrong. */
export function simPlanPayload(form: SimPlanForm): SimPlan | null {
  if (!form.enabled) return null
  if (!form.carrierId) throw new Error('اختر شركة الاتصالات لباقة الشريحة')
  return {
    carrierId: Number(form.carrierId),
    planType: form.planType,
    isPrepaid: form.isPrepaid,
    validityDays: amount(form.validityDays, 'مدة الصلاحية', { min: 1, max: 3650, integer: true }),
    // An unlimited allowance has no number.
    dataGb: form.unlimitedData ? null : amount(form.dataGb, 'البيانات', { max: 99999 }),
    socialDataGb: form.unlimitedSocial ? null : amount(form.socialDataGb, 'بيانات التواصل الاجتماعي', { max: 99999 }),
    minutes: form.unlimitedMinutes ? null : amount(form.minutes, 'دقائق المكالمات', { integer: true }),
    unlimitedData: form.unlimitedData,
    unlimitedSocial: form.unlimitedSocial,
    unlimitedMinutes: form.unlimitedMinutes,
  }
}

export function SimPlanFields({ value, onChange }: { value: SimPlanForm; onChange: (value: SimPlanForm) => void }) {
  const carriers = useAdminResource(CarrierService.list)
  const carrierNames = Object.fromEntries((carriers.data ?? []).map(({ id, nameAr, isActive }) =>
    [String(id), isActive ? nameAr : `${nameAr} (غير مفعّلة)`]))
  const set = (changes: Partial<SimPlanForm>) => onChange({ ...value, ...changes })
  const inputClass = 'h-10 border-[#E2E4E9] text-[13px]'
  const labelClass = 'text-[11px] font-normal text-[#6A7282]'

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2.5">
        <Label htmlFor="sim-enabled" className="text-[12px] font-normal text-[#374151]">إظهار تفاصيل الباقة في التطبيق</Label>
        <Switch id="sim-enabled" checked={value.enabled} onCheckedChange={(enabled) => set({ enabled })} />
      </div>
      {value.enabled && (
        <>
          {carriers.error && (
            <p role="alert" className="text-xs text-destructive">
              تعذّر تحميل شركات الاتصالات. <button type="button" className="underline" onClick={carriers.reload}>إعادة المحاولة</button>
            </p>
          )}
          <div className="grid grid-cols-2 gap-2">
            <div className="min-w-0 space-y-1.5">
              <Label id="sim-carrier-label" htmlFor="sim-carrier" className={labelClass}>شركة الاتصالات <span className="text-destructive">*</span></Label>
              <Select items={carrierNames} value={value.carrierId || null} onValueChange={(carrierId) => { if (carrierId) set({ carrierId }) }}>
                <SelectTrigger id="sim-carrier" aria-labelledby="sim-carrier-label" className="w-full min-w-0 border-[#E2E4E9] text-[13px] data-[size=default]:h-10">
                  <SelectValue placeholder="اختر الشركة" />
                </SelectTrigger>
                <SelectContent dir="rtl">
                  {(carriers.data ?? []).map(({ id }) => <SelectItem key={id} value={String(id)}>{carrierNames[id]}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="min-w-0 space-y-1.5">
              <Label id="sim-type-label" htmlFor="sim-type" className={labelClass}>نوع الباقة</Label>
              <Select items={PLAN_TYPES} value={value.planType} onValueChange={(planType) => { if (planType) set({ planType }) }}>
                <SelectTrigger id="sim-type" aria-labelledby="sim-type-label" className="w-full min-w-0 border-[#E2E4E9] text-[13px] data-[size=default]:h-10">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent dir="rtl">
                  {(Object.keys(PLAN_TYPES) as SimPlan['planType'][]).map((type) => <SelectItem key={type} value={type}>{PLAN_TYPES[type]}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 items-end gap-2">
            <div className="space-y-1.5">
              <Label htmlFor="sim-validity" className={labelClass}>مدة الصلاحية (يوم)</Label>
              <Input id="sim-validity" type="number" min={1} max={3650} step={1} placeholder="غير محددة" className={inputClass}
                value={value.validityDays} onChange={(event) => set({ validityDays: event.target.value })} />
            </div>
            <div className="flex h-10 items-center justify-between gap-2">
              <Label htmlFor="sim-prepaid" className="text-[12px] font-normal text-[#374151]">مسبقة الدفع</Label>
              <Switch id="sim-prepaid" checked={value.isPrepaid} onCheckedChange={(isPrepaid) => set({ isPrepaid })} />
            </div>
          </div>
          {ALLOWANCES.map(({ amount: key, unlimited, label, step }) => (
            <div key={key} className="space-y-1.5">
              <Label htmlFor={`sim-${key}`} className={labelClass}>{label}</Label>
              <div className="grid grid-cols-2 items-center gap-2">
                <Input id={`sim-${key}`} type="number" min={0} step={step} className={inputClass} disabled={value[unlimited]}
                  placeholder={value[unlimited] ? 'غير محدود' : 'غير مذكور'}
                  value={value[unlimited] ? '' : value[key]} onChange={(event) => set({ [key]: event.target.value })} />
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor={`sim-${unlimited}`} className="text-[12px] font-normal text-[#374151]">غير محدود</Label>
                  <Switch id={`sim-${unlimited}`} checked={value[unlimited]} onCheckedChange={(checked) => set({ [unlimited]: checked })} />
                </div>
              </div>
            </div>
          ))}
        </>
      )}
    </div>
  )
}
