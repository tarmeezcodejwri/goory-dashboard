'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { cn, formatCurrencyNumber } from '@/lib/utils'
import type { RevenueHistory } from '@/lib/api-mappers'

const periods = [
  { key: 'day', label: 'اليوم' },
  { key: 'week', label: 'أسبوع' },
  { key: 'month', label: 'شهر' },
  { key: 'year', label: 'سنة' },
] as const

type Period = typeof periods[number]['key']

const dateLabel = new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const monthLabel = new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { month: 'short', timeZone: 'UTC' })

function chartPoints(history: RevenueHistory, period: Period) {
  if (period === 'day') {
    return Array.from({ length: 12 }, (_, index) => ({
      label: `${String(index * 2).padStart(2, '0')}:00`,
      value: (history.hours[index * 2] ?? 0) + (history.hours[index * 2 + 1] ?? 0),
    }))
  }

  const now = new Date(`${history.asOf}T00:00:00Z`)
  if (period === 'year') {
    const monthTotals: Record<string, number> = {}
    for (const [day, value] of Object.entries(history.days)) {
      const key = day.slice(0, 7)
      monthTotals[key] = (monthTotals[key] ?? 0) + value
    }
    return Array.from({ length: 12 }, (_, index) => {
      const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11 + index, 1))
      return { label: monthLabel.format(date), value: monthTotals[date.toISOString().slice(0, 7)] ?? 0 }
    })
  }

  const daysPerBar = period === 'month' ? 2 : 1
  const count = period === 'month' ? 15 : 7
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(now)
    date.setUTCDate(now.getUTCDate() - (count - index) * daysPerBar + 1)
    const label = dateLabel.format(date)
    let value = 0
    for (let day = 0; day < daysPerBar; day++) {
      value += history.days[date.toISOString().slice(0, 10)] ?? 0
      date.setUTCDate(date.getUTCDate() + 1)
    }
    return { label, value }
  })
}

export function SalesChart({ history }: { history?: RevenueHistory }) {
  const [selectedPeriod, setSelectedPeriod] = useState<Period>('month')
  const points = history ? chartPoints(history, selectedPeriod) : []
  const maxValue = Math.max(1, ...points.map(({ value }) => value))

  return (
    <section aria-labelledby="revenue-heading" className="min-w-0 rounded-2xl border border-goory-border bg-white p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="revenue-heading" className="text-sm font-medium text-black">الإيرادات</h2>
        <div className="flex flex-wrap items-center gap-1" role="group" aria-label="فترة الإيرادات">
          {periods.map(({ key, label }) => (
            <Button
              key={key}
              variant="outline"
              size="sm"
              className={cn(
                "min-h-9 rounded-md border-goory-border px-2.5 text-xs sm:min-h-7",
                key === selectedPeriod && "border-goory-blue bg-goory-blue text-white hover:bg-goory-blue/90 hover:text-white",
              )}
              disabled={!history}
              aria-pressed={key === selectedPeriod}
              onClick={() => setSelectedPeriod(key)}
            >
              {label}
            </Button>
          ))}
        </div>
      </div>
      {points.length ? (
        <>
        <ol className="mt-5 grid h-[132px] items-end gap-1 sm:mt-6 sm:h-[169px] sm:gap-2" style={{ gridTemplateColumns: `repeat(${points.length}, minmax(0, 1fr))` }}>
          {points.map(({ label, value }, index) => {
            const title = `${label}، ${formatCurrencyNumber(value)} ر.س`
            const isEdge = index === 0 || index === points.length - 1
            const showLabel = isEdge || index % (selectedPeriod === 'week' ? 1 : 3) === 0
            return (
              <li key={label} className="flex h-full min-w-0 flex-col justify-end gap-1">
                <span className="sr-only">{title}</span>
                <div title={title} aria-hidden="true" className="flex h-full min-h-0 items-end">
                  <span className="w-full rounded-t-md bg-goory-blue-soft hover:bg-[#dbe2ff]" style={{ height: `max(2px, ${value * 100 / maxValue}%)` }} />
                </div>
                <span aria-hidden="true" className={cn("hidden h-4 shrink-0 truncate text-[10px] text-goory-muted sm:block", !showLabel && "invisible")}>
                  {label}
                </span>
              </li>
            )
          })}
        </ol>
        <div aria-hidden="true" className="mt-1 flex justify-between text-[10px] text-goory-muted sm:hidden">
          <span>{points[0].label}</span>
          <span>{points[points.length - 1].label}</span>
        </div>
        </>
      ) : (
        <p className="flex min-h-[169px] items-center justify-center text-sm text-goory-muted">بيانات الإيرادات حسب الفترة غير متاحة حاليًا.</p>
      )}
    </section>
  )
}
