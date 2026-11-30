'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Loader2, Plus, Save, Trash2, Truck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ApiError, apiRequest } from '@/lib/api-client'

interface ShippingRates {
  defaultFee: number
  freeShippingThreshold: number | null
  cityRates: Array<{ city: string; fee: number; freeShippingThreshold: number | null }>
}

type CityDraft = { id: number; city: string; fee: string; threshold: string }
type Draft = { defaultFee: string; threshold: string; cities: CityDraft[] }

function toDraft(rates: ShippingRates): Draft {
  return {
    defaultFee: String(rates.defaultFee),
    threshold: String(rates.freeShippingThreshold ?? ''),
    cities: rates.cityRates.map((rate, id) => ({
      id, city: rate.city, fee: String(rate.fee), threshold: String(rate.freeShippingThreshold ?? ''),
    })),
  }
}

function MoneyField({ label, value, onChange, optional = false }: {
  label: string
  value: string
  onChange: (value: string) => void
  optional?: boolean
}) {
  return (
    <label className="grid gap-1.5 text-sm text-slate-700">
      {label}
      <Input type="number" dir="ltr" value={value} onChange={(event) => onChange(event.target.value)}
        step="0.01" min={optional ? '0.01' : '0'} max={optional ? '99999999.99' : '99999.99'}
        required={!optional} placeholder={optional ? 'اختياري' : undefined} />
    </label>
  )
}

export function ShippingSettings() {
  const [draft, setDraft] = useState<Draft | 'failed' | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const nextCityId = useRef(0)

  useEffect(() => {
    const controller = new AbortController()
    void apiRequest<ShippingRates>('/settings/shipping', { signal: controller.signal })
      .then(({ success, data }) => {
        if (!success || !data) throw new Error('Missing shipping rates')
        if (controller.signal.aborted) return
        nextCityId.current = data.cityRates.length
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
      const payload: ShippingRates = {
        defaultFee: Number(draft.defaultFee),
        freeShippingThreshold: draft.threshold === '' ? null : Number(draft.threshold),
        cityRates: draft.cities.map(({ city, fee, threshold }) => ({
          city: city.trim(), fee: Number(fee), freeShippingThreshold: threshold === '' ? null : Number(threshold),
        })),
      }
      const { success, data } = await apiRequest<ShippingRates>('/settings/shipping', {
        method: 'PUT', body: JSON.stringify(payload),
      })
      if (!success || !data) throw new Error('Shipping rates were not saved')
      nextCityId.current = data.cityRates.length
      setDraft(toDraft(data))
      setSaved(true)
    } catch (err) {
      const validation = err instanceof ApiError ? Object.values(err.errors ?? {}).flat()[0] : undefined
      setError(validation ?? 'تعذّر حفظ رسوم الشحن. حاول مرة أخرى.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section id="shipping-rates" aria-labelledby="shipping-settings-title" className="space-y-4 rounded-xl bg-white p-4 shadow-sm sm:p-6">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <Truck aria-hidden className="size-5 text-[#1B2A8C]" />
          <h2 id="shipping-settings-title" className="text-base font-semibold text-slate-900">رسوم الشحن</h2>
        </div>
        <p className="text-sm text-slate-500">تُطبّق التعرفة حسب مدينة عنوان التوصيل. حد الشحن المجاني يُحسب على قيمة المنتجات بعد الخصم وقبل الضريبة المضافة.</p>
      </div>
      {draft === null ? (
        <p role="status" className="flex items-center gap-2 text-sm text-slate-500"><Loader2 aria-hidden className="size-4 animate-spin" />جارٍ تحميل تعرفات الشحن…</p>
      ) : draft === 'failed' ? (
        <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-slate-700">
          تعذّر تحميل رسوم الشحن.
          <Button variant="outline" onClick={() => { setDraft(null); setAttempt((current) => current + 1) }}>إعادة المحاولة</Button>
        </div>
      ) : (
        <form onSubmit={save} className="space-y-4">
          <fieldset disabled={saving} className="space-y-4">
            <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/60 p-3 sm:p-4">
              <h3 className="text-sm font-semibold text-slate-900">التعرفة الافتراضية</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <MoneyField label="الرسوم الافتراضية (ر.س)" value={draft.defaultFee} onChange={(defaultFee) => change({ ...draft, defaultFee })} />
                <MoneyField label="الحد الافتراضي للشحن المجاني (ر.س)" value={draft.threshold} optional onChange={(threshold) => change({ ...draft, threshold })} />
              </div>
            </div>
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900">تعرفات المدن</h3>
                <Button type="button" variant="outline" size="sm" disabled={draft.cities.length >= 100} onClick={() => change({
                  ...draft, cities: [...draft.cities, { id: nextCityId.current++, city: '', fee: '', threshold: '' }],
                })}>
                  <Plus aria-hidden /> إضافة مدينة
                </Button>
              </div>
              {draft.cities.length > 0 && <p className="text-sm text-slate-500">تعرفة المدينة تستبدل التعرفة الافتراضية. الحد الفارغ يعني تطبيق رسوم المدينة مهما بلغت قيمة الطلب.</p>}
              {draft.cities.length === 0 && <p className="text-sm text-slate-500">تُطبّق التعرفة الافتراضية على جميع المدن.</p>}
              {draft.cities.map((rate, index) => {
                const update = (values: Partial<CityDraft>) => change({
                  ...draft, cities: draft.cities.map((entry) => entry.id === rate.id ? { ...entry, ...values } : entry),
                })
                return (
                  <fieldset key={rate.id} className="min-w-0 rounded-lg border border-slate-200 p-3">
                    <legend className="sr-only">تعرفة المدينة {index + 1}</legend>
                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.3fr)_auto] xl:items-end">
                      <label className="grid gap-1.5 text-sm text-slate-700">
                        المدينة في عنوان العميل
                        <Input dir="auto" value={rate.city} required maxLength={100} onChange={(event) => update({ city: event.target.value })} />
                      </label>
                      <MoneyField label="رسوم المدينة (ر.س)" value={rate.fee} onChange={(fee) => update({ fee })} />
                      <MoneyField label="حد الشحن المجاني للمدينة (ر.س)" value={rate.threshold} optional onChange={(threshold) => update({ threshold })} />
                      <Button type="button" variant="ghost" size="sm" className="justify-self-start text-red-700"
                        aria-label={rate.city ? `حذف تعرفة ${rate.city}` : `حذف تعرفة المدينة ${index + 1}`}
                        onClick={() => change({ ...draft, cities: draft.cities.filter(({ id }) => id !== rate.id) })}>
                        <Trash2 aria-hidden /> حذف
                      </Button>
                    </div>
                  </fieldset>
                )
              })}
            </div>
          </fieldset>
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" disabled={saving}>
              {saving ? <Loader2 aria-hidden className="animate-spin" /> : <Save aria-hidden />}
              حفظ رسوم الشحن
            </Button>
            {saved && <p role="status" className="text-sm text-emerald-700">تم حفظ رسوم الشحن.</p>}
            {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          </div>
        </form>
      )}
    </section>
  )
}
