'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { Loader2, Save, SmartphoneNfc } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { ApiError, apiRequest } from '@/lib/api-client'
import { CarrierService, type Carrier } from '@/lib/storefront-service'
import { BranchService, type Branch } from '@/lib/content-service'

// apiRequest converts keys: the API's snake_case arrives and leaves as camelCase.
interface SimSettingsData {
  isEnabled: boolean
  policyTextAr: string | null
  policyTextEn: string | null
  policyVersion: number
  requiresConsent: boolean
  questionEnabled: boolean
  questionTextAr: string | null
  questionTextEn: string | null
  methods: {
    localDelivery: { enabled: boolean; fee: number; cities: string[] }
    nationwideShipping: { enabled: boolean; fee: number; cities: string[] }
    branchPickup: { enabled: boolean; fee: number; branchIds: number[] }
    esim: { enabled: boolean; fee: number; carrierFees?: { carrierId: number; fee: number }[] }
  }
}

type MethodKey = keyof SimSettingsData['methods']

interface Draft {
  isEnabled: boolean
  policyTextAr: string
  policyTextEn: string
  requiresConsent: boolean
  questionEnabled: boolean
  questionTextAr: string
  questionTextEn: string
  policyVersion: number
  fees: Record<number, string>
  methods: Record<MethodKey, { enabled: boolean; fee: string; cities: string; branchIds: number[] }>
}

const METHODS: Array<{ key: MethodKey; label: string; hint: string }> = [
  { key: 'localDelivery', label: 'توصيل محلي', hint: 'مدن التوصيل المحلي (مدينة في كل سطر). القائمة الفارغة تعني عدم السماح بأي مدينة.' },
  { key: 'nationwideShipping', label: 'شحن لباقي المدن', hint: 'المدن المشمولة بالشحن (مدينة في كل سطر). القائمة الفارغة تعني عدم السماح بأي مدينة.' },
  { key: 'branchPickup', label: 'استلام من الفرع', hint: 'الفروع المسموح بها لاستلام الشرائح. لا فرع محدد يعني عدم السماح بأي فرع.' },
  { key: 'esim', label: 'شريحة إلكترونية', hint: 'تُتاح فقط لسلة لا تحتوي منتجات تحتاج توصيلًا مادّيًا.' },
]

function toDraft(data: SimSettingsData): Draft {
  const method = <K extends MethodKey>(key: K) => {
    const value = data.methods[key] as { enabled: boolean; fee: number; cities?: string[]; branchIds?: number[] }
    return { enabled: value.enabled, fee: String(value.fee), cities: (value.cities ?? []).join('\n'), branchIds: value.branchIds ?? [] }
  }
  return {
    isEnabled: data.isEnabled,
    policyTextAr: data.policyTextAr ?? '',
    policyTextEn: data.policyTextEn ?? '',
    requiresConsent: data.requiresConsent,
    fees: Object.fromEntries((data.methods.esim.carrierFees ?? []).map(row => [row.carrierId, String(row.fee)])),
    questionEnabled: data.questionEnabled,
    questionTextAr: data.questionTextAr ?? '',
    questionTextEn: data.questionTextEn ?? '',
    policyVersion: data.policyVersion,
    methods: {
      localDelivery: method('localDelivery'),
      nationwideShipping: method('nationwideShipping'),
      branchPickup: method('branchPickup'),
      esim: method('esim'),
    },
  }
}

function lines(value: string): string[] {
  return value.split('\n').map((line) => line.trim()).filter(Boolean)
}

function toPayload(draft: Draft) {
  const m = draft.methods
  return {
    isEnabled: draft.isEnabled,
    policyTextAr: draft.policyTextAr.trim() || null,
    policyTextEn: draft.policyTextEn.trim() || null,
    requiresConsent: draft.requiresConsent,
    questionEnabled: draft.questionEnabled,
    questionTextAr: draft.questionTextAr.trim() || null,
    questionTextEn: draft.questionTextEn.trim() || null,
    methods: {
      localDelivery: { enabled: m.localDelivery.enabled, fee: Number(m.localDelivery.fee), cities: lines(m.localDelivery.cities) },
      nationwideShipping: { enabled: m.nationwideShipping.enabled, fee: Number(m.nationwideShipping.fee), cities: lines(m.nationwideShipping.cities) },
      branchPickup: { enabled: m.branchPickup.enabled, fee: Number(m.branchPickup.fee), branchIds: m.branchPickup.branchIds },
      esim: {
        enabled: m.esim.enabled, fee: Number(m.esim.fee),
        carrierFees: Object.entries(draft.fees).filter(([, fee]) => fee !== '').map(([id, fee]) => ({ carrierId: Number(id), fee: Number(fee) })),
      },
    },
  }
}

export function SimSettings() {
  const [draft, setDraft] = useState<Draft | 'failed' | null>(null)
  const [carriers, setCarriers] = useState<Carrier[]>([])
  const [branches, setBranches] = useState<Branch[]>([])
  const [attempt, setAttempt] = useState(0)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    void Promise.all([
      apiRequest<SimSettingsData>('/settings/sim', { signal: controller.signal }),
      CarrierService.list(controller.signal).catch(() => null),
      BranchService.list(controller.signal).catch(() => null),
    ])
      .then(([{ success, data }, carrierList, branchList]) => {
        if (!success || !data) throw new Error('Missing SIM settings')
        if (controller.signal.aborted) return
        setCarriers(carrierList?.data ?? [])
        setBranches(branchList?.data ?? [])
        setDraft(toDraft(data))
      })
      .catch(() => {
        if (!controller.signal.aborted) setDraft('failed')
      })
    return () => controller.abort()
  }, [attempt])

  function change(next: Draft) {
    setDraft(next)
    setError(null)
    setSaved(false)
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!draft || draft === 'failed' || saving) return

    setSaving(true)
    setError(null)
    setSaved(false)
    try {
      const { success, data } = await apiRequest<SimSettingsData>('/settings/sim', {
        method: 'PUT', body: JSON.stringify(toPayload(draft)),
      })
      if (!success || !data) throw new Error('SIM settings were not saved')
      setDraft(toDraft(data))
      setSaved(true)
    } catch (err) {
      const validation = err instanceof ApiError ? Object.values(err.errors ?? {}).flat()[0] : undefined
      setError(validation ?? 'تعذّر حفظ إعدادات الشرائح. حاول مرة أخرى.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section id="sim-settings" aria-labelledby="sim-settings-title" className="space-y-4 rounded-xl bg-white p-4 shadow-sm sm:p-6">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <SmartphoneNfc aria-hidden className="size-5 text-[#1B2A8C]" />
          <h2 id="sim-settings-title" className="text-base font-semibold text-slate-900">إعدادات الشرائح</h2>
        </div>
        <p className="text-sm text-slate-500">
          طرق تسليم الشرائح وسياستها. تبقى معطّلة حتى تفعّلها، وعندها تطبّق على السلة التي فيها شريحة فقط. لا تُفترض أي رسوم أو مدن أو فروع.
        </p>
      </div>
      {draft === null ? (
        <p role="status" className="flex items-center gap-2 text-sm text-slate-500"><Loader2 aria-hidden className="size-4 animate-spin" />جارٍ تحميل إعدادات الشرائح…</p>
      ) : draft === 'failed' ? (
        <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-slate-700">
          تعذّر تحميل إعدادات الشرائح.
          <Button variant="outline" onClick={() => { setDraft(null); setAttempt((current) => current + 1) }}>إعادة المحاولة</Button>
        </div>
      ) : (
        <form onSubmit={save} className="space-y-4">
          <fieldset disabled={saving} className="space-y-4">
            <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/60 p-3">
              <span id="sim-enabled-label" className="text-sm font-semibold text-slate-900">تفعيل تسليم الشرائح</span>
              <Switch aria-labelledby="sim-enabled-label" checked={draft.isEnabled} onChange={(isEnabled) => change({ ...draft, isEnabled })} />
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-slate-900">طرق التسليم</h3>
              {METHODS.map(({ key, label, hint }) => {
                const method = draft.methods[key]
                const update = (values: Partial<typeof method>) => change({ ...draft, methods: { ...draft.methods, [key]: { ...method, ...values } } })
                return (
                  <fieldset key={key} className="min-w-0 space-y-3 rounded-lg border border-slate-200 p-3">
                    <legend className="sr-only">{label}</legend>
                    <div className="flex items-center justify-between gap-3">
                      <span id={`sim-${key}-label`} className="text-sm font-semibold text-slate-900">{label}</span>
                      <Switch aria-labelledby={`sim-${key}-label`} checked={method.enabled} onChange={(enabled) => update({ enabled })} />
                    </div>
                    <p className="text-xs text-slate-500">{hint}</p>
                    {key === 'esim' ? (
                      <div className="grid gap-3 sm:grid-cols-2">
                        {carriers.length === 0 && <p role="alert">تعذّر عرض المشغّلين. راجع صلاحيات الكتالوج وقائمة الشركات.</p>}
                        {carriers.map(carrier => (
                          <label key={carrier.id} className="grid gap-1.5 text-sm text-slate-700">
                            {carrier.nameAr || carrier.nameEn} (ر.س)
                            <Input type="number" dir="ltr" step="0.01" min="0" max="99999.99"
                              placeholder="غير محدد" value={draft.fees[carrier.id] ?? ''}
                              onChange={event => change({ ...draft, fees: { ...draft.fees, [carrier.id]: event.target.value } })} />
                          </label>
                        ))}
                        <p className="text-xs text-slate-600 sm:col-span-2">عند ضبط الرسوم، لا يُتاح التسليم الإلكتروني لمشغّل بلا رسم. الصفر يعني مجانًا. عند ترك جميع الحقول فارغة يبقى الرسم السابق ({method.fee} ر.س).</p>
                      </div>
                    ) : <label className="grid gap-1.5 text-sm text-slate-700 sm:max-w-xs">
                      الرسوم (ر.س)
                      <Input type="number" dir="ltr" value={method.fee} step="0.01" min="0" max="99999.99" required
                        onChange={(event) => update({ fee: event.target.value })} />
                    </label>}
                    {(key === 'localDelivery' || key === 'nationwideShipping') && (
                      <label className="grid gap-1.5 text-sm text-slate-700">
                        المدن المسموحة
                        <Textarea dir="auto" rows={3} value={method.cities} onChange={(event) => update({ cities: event.target.value })} />
                      </label>
                    )}
                    {key === 'branchPickup' && (
                      <div className="grid gap-2 text-sm text-slate-700">
                        الفروع المسموحة
                        {branches.length === 0 && <p className="text-xs text-slate-500">لا توجد فروع.</p>}
                        {branches.map((branch) => (
                          <label key={branch.id} className="flex items-center gap-2">
                            <input type="checkbox" checked={method.branchIds.includes(branch.id)}
                              onChange={(event) => update({
                                branchIds: event.target.checked ? [...method.branchIds, branch.id] : method.branchIds.filter((id) => id !== branch.id),
                              })} />
                            {branch.nameAr}{!branch.isOpen && <span className="text-xs text-slate-500">(مغلق)</span>}
                          </label>
                        ))}
                      </div>
                    )}
                  </fieldset>
                )
              })}
            </div>

            <div className="space-y-3 rounded-lg border border-slate-200 p-3">
              <div className="flex items-center justify-between gap-3">
                <span id="sim-question-label" className="text-sm font-semibold text-slate-900">سؤال العميل (نعم / لا)</span>
                <Switch aria-labelledby="sim-question-label" checked={draft.questionEnabled} onChange={(questionEnabled) => change({ ...draft, questionEnabled })} />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1.5 text-sm text-slate-700">
                  نص السؤال (عربي)
                  <Input dir="auto" value={draft.questionTextAr} maxLength={255} onChange={(event) => change({ ...draft, questionTextAr: event.target.value })} />
                </label>
                <label className="grid gap-1.5 text-sm text-slate-700">
                  نص السؤال (إنجليزي)
                  <Input dir="auto" value={draft.questionTextEn} maxLength={255} onChange={(event) => change({ ...draft, questionTextEn: event.target.value })} />
                </label>
              </div>
            </div>

            <div className="space-y-3 rounded-lg border border-slate-200 p-3">
              <div className="flex items-center justify-between gap-3">
                <span id="sim-consent-label" className="text-sm font-semibold text-slate-900">اشتراط موافقة العميل على السياسة</span>
                <Switch aria-labelledby="sim-consent-label" checked={draft.requiresConsent} onChange={(requiresConsent) => change({ ...draft, requiresConsent })} />
              </div>
              <label className="grid gap-1.5 text-sm text-slate-700">
                نص السياسة (عربي)
                <Textarea dir="auto" rows={5} value={draft.policyTextAr} onChange={(event) => change({ ...draft, policyTextAr: event.target.value })} />
              </label>
              <label className="grid gap-1.5 text-sm text-slate-700">
                نص السياسة (إنجليزي)
                <Textarea dir="auto" rows={5} value={draft.policyTextEn} onChange={(event) => change({ ...draft, policyTextEn: event.target.value })} />
              </label>
              <p className="text-xs text-slate-500">
                النسخة الحالية للسياسة: {draft.policyVersion}. تتغير تلقائيًا عند تعديل النص، ويُطلب من العملاء الموافقة عليها مجددًا. الطلبات السابقة تحتفظ بالنص الذي وافقوا عليه.
              </p>
            </div>
          </fieldset>
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" disabled={saving}>
              {saving ? <Loader2 aria-hidden className="animate-spin" /> : <Save aria-hidden />}
              حفظ إعدادات الشرائح
            </Button>
            {saved && <p role="status" className="text-sm text-emerald-700">تم حفظ إعدادات الشرائح.</p>}
            {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          </div>
        </form>
      )}
    </section>
  )
}
