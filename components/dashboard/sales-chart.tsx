'use client'

import { useMemo, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { formatCurrency } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import type { ChartData } from '@/types'

const PERIODS = ['اليوم', 'أسبوع', 'شهر', 'سنة']

function createSalesData(period: string): ChartData[] {
  const labels =
    period === 'اليوم'
      ? ['2ص', '6ص', '10ص', '2م', '6م', '10م']
      : period === 'أسبوع'
      ? ['الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت', 'الأحد']
      : ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر']

  return labels.map((name) => ({
    name,
    value: Math.floor(Math.random() * 5500 + 1800),
  }))
}

export function SalesChart() {
  const [selectedPeriod, setSelectedPeriod] = useState(PERIODS[2])
  const salesData = useMemo(() => createSalesData(selectedPeriod), [selectedPeriod])

  return (
    <div className="bg-white rounded-xl shadow-sm p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">الإيرادات</h3>
          <p className="text-sm text-slate-500">عرض سريع للمبيعات بحسب الفترة</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {PERIODS.map((period) => (
            <Button
              key={period}
              variant={period === selectedPeriod ? 'secondary' : 'outline'}
              size="sm"
              onClick={() => setSelectedPeriod(period)}
            >
              {period}
            </Button>
          ))}
        </div>
      </div>

      <div className="mt-6 h-80">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={salesData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={{ stroke: '#e2e8f0' }} />
            <YAxis dataKey="value" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={{ stroke: '#e2e8f0' }} />
            <Tooltip
              formatter={(value) => [formatCurrency(Number(value)), 'المبيعات']}
              contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', direction: 'rtl' }}
            />
            <Bar dataKey="value" fill="#1e40af" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
