'use client'

import { useState } from 'react'
import { DashboardShell } from '@/components/layout/dashboard-shell'
import { PageHeader } from '@/components/layout/page-header'
import { Button } from '@/components/ui/button'
import { useToast } from '@/hooks/use-toast'
import { Save } from 'lucide-react'

interface ProgressBarConfig {
  id: string
  label: string
  value: number
  color: string
}

const initialBars: ProgressBarConfig[] = [
  { id: '1', label: 'المبيعات الشهرية', value: 75, color: 'bg-blue-600' },
  { id: '2', label: 'أهداف الربع', value: 60, color: 'bg-emerald-600' },
  { id: '3', label: 'معدل التحويل', value: 45, color: 'bg-amber-500' },
  { id: '4', label: 'رضا العملاء', value: 88, color: 'bg-purple-600' },
  { id: '5', label: 'مخزون المنتجات', value: 32, color: 'bg-red-500' },
]

export default function ProgressPage() {
  const { toast } = useToast()
  const [bars, setBars] = useState(initialBars)

  const updateBar = (id: string, value: number) => {
    setBars((prev) =>
      prev.map((bar) => (bar.id === id ? { ...bar, value } : bar))
    )
  }

  const handleSave = () => {
    toast.success('تم حفظ قيم أشرطة التقدم')
  }

  return (
    <DashboardShell>
      <div className="space-y-6">
        <PageHeader
          title="شريط التقدم"
          description="متابعة مؤشرات الأداء الرئيسية"
          action={
            <Button onClick={handleSave}>
              <Save className="w-4 h-4 ms-2" />
              حفظ
            </Button>
          }
        />

        <div className="space-y-6">
          {bars.map((bar) => (
            <div key={bar.id} className="bg-white rounded-xl shadow-sm p-4 sm:p-6 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-medium text-slate-800">{bar.label}</h3>
                <span className="text-sm font-semibold tabular-nums">{bar.value}%</span>
              </div>
              {/* Progress Bar */}
              <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${bar.color}`}
                  style={{ width: `${bar.value}%` }}
                />
              </div>
              {/* Slider */}
              <input
                type="range"
                min={0}
                max={100}
                value={bar.value}
                onChange={(e) => updateBar(bar.id, Number(e.target.value))}
                className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-primary-800"
              />
            </div>
          ))}
        </div>
      </div>
    </DashboardShell>
  )
}
