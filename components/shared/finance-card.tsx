import { cn } from '@/lib/utils'
import { DollarSign, TrendingUp, TrendingDown } from 'lucide-react'
import { CurrencyAmount } from '@/components/shared/currency-amount'

interface FinanceCardProps {
  title: string
  value: number | null
  type: 'revenue' | 'expenses' | 'profit'
  subtitle?: string
  loading?: boolean
}

const typeConfig = {
  revenue: { bg: 'bg-primary-900', icon: TrendingUp },
  expenses: { bg: 'bg-red-600', icon: TrendingDown },
  profit: { bg: 'bg-emerald-600', icon: DollarSign },
}

export function FinanceCard({ title, value, type, subtitle, loading = false }: FinanceCardProps) {
  const config = typeConfig[type]
  const Icon = config.icon

  return (
    <div className={cn("rounded-xl p-8 text-white", config.bg)}>
      <div className="flex justify-between items-start">
        <div>
          <p className="text-white/70 text-sm mb-1">{title}</p>
          {loading ? (
            <p role="status" className="text-sm">جارٍ تحميل المبلغ…</p>
          ) : (
            <p className="text-3xl font-bold tabular-nums">{value === null ? 'غير متاح' : <CurrencyAmount value={value} />}</p>
          )}
        </div>
        <Icon className="w-10 h-10 text-white/50" />
      </div>
      {subtitle && (
        <p className="mt-4 text-white/60 text-xs">{subtitle}</p>
      )}
    </div>
  )
}
